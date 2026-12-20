'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { Vault, normalizeData, defaultData } = require('./vault');
const { normalizeUrl } = require('./detector');
const { runScan } = require('./scanner');
const { buildCcSwitchUrl } = require('./ccswitch');
const { isWorkingStatus } = require('./errors');
const { normalizeProfiles, defaultProfiles } = require('./profiles');

const REPO_URL = 'https://github.com/Sidodz/ModelScout';
const AUTO_LOCK_CHECK_MS = 5000;

let mainWindow = null;
let vault = null;
let activeScan = null; // { session, state }
let unlockFailures = 0;
let unlockBusy = false;
let lastActivity = Date.now();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 740,
    minWidth: 800,
    minHeight: 600,
    title: 'ModelScout',
    backgroundColor: '#0c0d0f',
    frame: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false
    }
  });

  const sendWindowState = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:state', { maximized: mainWindow.isMaximized() });
    }
  };
  mainWindow.on('maximize', sendWindowState);
  mainWindow.on('unmaximize', sendWindowState);
  mainWindow.webContents.on('did-finish-load', sendWindowState);

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) mainWindow.show();
  });

  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault());

  mainWindow.on('minimize', () => {
    if (vault && vault.isUnlocked && vault.data.settings.lockOnMinimize) {
      lockWithNotify('minimize');
    }
  });

  mainWindow.on('closed', () => {
    if (activeScan) abortScan(activeScan.session);
    mainWindow = null;
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
}

function sendToRenderer(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function lockWithNotify(reason) {
  if (activeScan) {
    abortScan(activeScan.session);
    activeScan = null;
  }
  if (vault) vault.lock();
  unlockFailures = 0;
  sendToRenderer('vault:locked', { reason: reason || 'manual' });
}

function abortScan(session) {
  if (!session) return;
  session.aborted = true;
  for (const controller of Array.from(session.controllers)) {
    try {
      controller.abort();
    } catch (_) {
      // Ignore abort errors.
    }
  }
  for (const fn of Array.from(session.cancelListeners)) {
    try {
      fn();
    } catch (_) {
      // Ignore listener errors.
    }
  }
  session.controllers.clear();
  session.cancelListeners.clear();
}

function isUnlocked() {
  return Boolean(vault && vault.isUnlocked);
}

function sanitizeFileName(name) {
  const base = String(name || 'modelscout').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 120);
  return base || 'modelscout';
}

function buildHistoryEntry(payload, scan, startedAt, cancelled) {
  const results = (scan.results || []).slice();
  const counts = { total: results.length, working: 0, failed: 0 };
  const statusCounts = {};
  for (const r of results) {
    if (isWorkingStatus(r.status)) counts.working += 1;
    else counts.failed += 1;
    statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
  }
  return {
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    startedAt,
    durationMs: Date.now() - startedAt,
    baseUrl: payload.enteredUrl,
    normalizedRoot: payload.siteRoot,
    apiKey: payload.key,
    detection: scan.detection || null,
    activeStyles: scan.activeStyles || [],
    formatOverride: payload.formatOverride,
    models: scan.models || [],
    results,
    counts,
    statusCounts,
    cancelled: Boolean(cancelled),
    settings: {
      timeout: payload.timeoutMs,
      delayMs: payload.delayMs,
      wait429Sec: Math.round(payload.wait429Ms / 1000),
      maxRetries429: payload.maxRetries429,
      prompt: payload.prompt,
      testAllProfiles: Boolean(payload.testAllProfiles)
    }
  };
}

function createSession() {
  return { aborted: false, controllers: new Set(), cancelListeners: new Set() };
}

const HEADER_NAME_RE = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]{1,64}$/;

function validateCustomHeaders(raw) {
  const out = [];
  if (!Array.isArray(raw)) return out;
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const name = String(item.name || '').trim();
    if (!HEADER_NAME_RE.test(name)) continue;
    const value = String(item.value === null || item.value === undefined ? '' : item.value)
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 1000);
    out.push({ name, value });
  }
  return out;
}

function validateCommonSettings(payload) {
  const formatOverride = ['auto', 'openai', 'anthropic'].includes(payload.formatOverride) ? payload.formatOverride : 'auto';
  const timeoutNum = Number(payload.timeout);
  const timeoutMs = Math.round((Number.isFinite(timeoutNum) ? Math.min(300, Math.max(3, timeoutNum)) : 30) * 1000);
  const delayNum = Number(payload.delayMs);
  const delayMs = Math.round(Number.isFinite(delayNum) ? Math.min(60000, Math.max(0, delayNum)) : 1000);
  const waitNum = Number(payload.wait429Sec);
  const wait429Sec = Math.round(Number.isFinite(waitNum) ? Math.min(600, Math.max(0, waitNum)) : 60);
  const retriesNum = Number(payload.maxRetries429);
  const maxRetries429 = Math.round(Number.isFinite(retriesNum) ? Math.min(10, Math.max(0, retriesNum)) : 2);
  const promptRaw = typeof payload.prompt === 'string' ? payload.prompt.trim() : '';
  const prompt = (promptRaw || 'hi').slice(0, 500);
  const manualRaw = typeof payload.manualModels === 'string' ? payload.manualModels.slice(0, 200000) : '';
  const manualModels = manualRaw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 300)
    .slice(0, 2000);
  const allowInsecure = payload.allowInsecure === true;
  const testAllProfiles = payload.testAllProfiles === true;
  const customHeaders = validateCustomHeaders(payload.customHeaders);
  const stored = vault && vault.isUnlocked && vault.data && vault.data.settings ? vault.data.settings.profiles : null;
  const prof = normalizeProfiles(stored);
  const profiles = prof.ok ? prof.profiles : defaultProfiles();
  return {
    formatOverride,
    timeoutMs,
    delayMs,
    wait429Ms: wait429Sec * 1000,
    maxRetries429,
    prompt,
    manualModels,
    allowInsecure,
    testAllProfiles,
    customHeaders,
    profiles
  };
}

function validateOneEndpoint(payload) {
  const rawUrl = payload && typeof payload.baseUrl === 'string' ? payload.baseUrl : '';
  const apiKey = payload && typeof payload.apiKey === 'string' ? payload.apiKey.trim() : '';
  if (rawUrl.length > 2048) return { field: 'baseUrl', error: 'The URL is too long.' };
  if (apiKey.length > 4096) return { field: 'apiKey', error: 'The API key is too long.' };
  const norm = normalizeUrl(rawUrl);
  if (!norm.ok) return { field: 'baseUrl', error: norm.error };
  if (!apiKey) return { field: 'apiKey', error: 'Enter an API key.' };
  if (/[\r\n\t]/.test(apiKey)) return { field: 'apiKey', error: 'The API key contains invalid characters.' };
  return { ok: true, enteredUrl: norm.entered, siteRoot: norm.siteRoot, key: apiKey };
}

function validateScanPayload(payload) {
  if (!payload || typeof payload !== 'object') return { error: 'Invalid request.' };
  const one = validateOneEndpoint(payload);
  if (!one.ok) return one;
  return { ok: true, ...one, ...validateCommonSettings(payload) };
}

function validateBulkPayload(payload) {
  if (!payload || typeof payload !== 'object') return { ok: false, error: 'Invalid request.' };
  const rawEntries = Array.isArray(payload.entries) ? payload.entries : [];
  if (rawEntries.length === 0) return { ok: false, error: 'Add at least one endpoint line: URL and API key.' };
  if (rawEntries.length > 100) return { ok: false, error: 'Test at most 100 endpoints at a time.' };
  const common = validateCommonSettings(payload);
  const entries = [];
  for (let i = 0; i < rawEntries.length; i++) {
    const one = validateOneEndpoint(rawEntries[i]);
    if (!one.ok) return { ok: false, error: `Endpoint ${i + 1}: ${one.error}` };
    entries.push({ ...one, ...common });
  }
  return { ok: true, entries };
}

async function runValidatedScan(validated, session, state, startedAt, emit) {
  const previousTls = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  if (validated.allowInsecure) process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  let scan;
  try {
    scan = await runScan({
      siteRoot: validated.siteRoot,
      enteredUrl: validated.enteredUrl,
      key: validated.key,
      timeoutMs: validated.timeoutMs,
      delayMs: validated.delayMs,
      wait429Ms: validated.wait429Ms,
      maxRetries429: validated.maxRetries429,
      prompt: validated.prompt,
      formatOverride: validated.formatOverride,
      manualModels: validated.manualModels,
      customHeaders: validated.customHeaders,
      profiles: validated.profiles,
      testAllProfiles: validated.testAllProfiles,
      session,
      onEvent: (event) => {
        if (event.type === 'detect') {
          state.detection = event.detection;
          state.activeStyles = event.activeStyles;
        } else if (event.type === 'models') {
          state.models = event.models;
          state.activeStyles = event.activeStyles;
        } else if (event.type === 'result') {
          state.results.push(event.result);
        }
        emit(event);
      }
    });
  } catch (_) {
    scan = {
      cancelled: session.aborted,
      detection: state.detection,
      activeStyles: state.activeStyles,
      models: state.models,
      results: state.results,
      error: { code: 'internal', message: 'The scan stopped because of an unexpected error.', detail: '' }
    };
  } finally {
    if (validated.allowInsecure) {
      if (previousTls === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
      else process.env.NODE_TLS_REJECT_UNAUTHORIZED = previousTls;
    }
  }

  const entry = buildHistoryEntry(validated, scan, startedAt, scan.cancelled);
  let saved = false;
  if (isUnlocked() && (entry.results.length > 0 || entry.models.length > 0)) {
    vault.data.history.unshift(entry);
    try {
      vault.save();
      saved = true;
    } catch (_) {
      saved = false;
    }
  }
  return { scan, entry, saved };
}

function registerIpc() {
  ipcMain.handle('vault:status', async () => {
    const corrupt = vault.exists() && !isUnlocked() && vault.lastError === 'corrupt';
    return { exists: vault.exists(), corrupt: Boolean(corrupt) };
  });

  ipcMain.handle('vault:create', async (_event, payload) => {
    const password = payload && typeof payload.password === 'string' ? payload.password : '';
    if (vault.exists()) return { ok: false, error: 'A vault already exists. Unlock it instead.' };
    try {
      const res = await vault.create(password, defaultData());
      if (!res.ok) return res;
      lastActivity = Date.now();
      return { ok: true };
    } catch (_) {
      return { ok: false, error: 'Could not create the vault file.' };
    }
  });

  ipcMain.handle('vault:unlock', async (_event, payload) => {
    if (unlockBusy) return { ok: false, error: 'Please wait for the current attempt to finish.' };
    if (!vault.exists()) return { ok: false, error: 'No vault exists yet. Create a password first.' };
    const password = payload && typeof payload.password === 'string' ? payload.password : '';
    unlockBusy = true;
    try {
      const res = await vault.unlock(password);
      if (res.ok) {
        unlockFailures = 0;
        lastActivity = Date.now();
        return { ok: true, settings: vault.data.settings };
      }
      if (res.corrupt) {
        vault.lastError = 'corrupt';
        return { ok: false, corrupt: true, error: res.error };
      }
      const delaySeconds = Math.min(30, Math.pow(2, unlockFailures));
      unlockFailures += 1;
      await sleep(delaySeconds * 1000);
      return { ok: false, error: 'Wrong password', waited: delaySeconds };
    } finally {
      unlockBusy = false;
    }
  });

  ipcMain.handle('vault:lock', async () => {
    lockWithNotify('manual');
    return { ok: true };
  });

  ipcMain.handle('vault:reset', async (_event, payload) => {
    const confirm = payload && typeof payload.confirm === 'string' ? payload.confirm : '';
    if (confirm !== 'RESET') return { ok: false, error: 'Type RESET to confirm.' };
    if (activeScan) {
      abortScan(activeScan.session);
      activeScan = null;
    }
    vault.reset();
    vault.lastError = null;
    unlockFailures = 0;
    return { ok: true };
  });

  ipcMain.handle('vault:changePassword', async (_event, payload) => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    const current = payload && typeof payload.current === 'string' ? payload.current : '';
    const next = payload && typeof payload.next === 'string' ? payload.next : '';
    try {
      const res = await vault.changePassword(current, next);
      if (res.ok) lastActivity = Date.now();
      return res;
    } catch (_) {
      return { ok: false, error: 'Could not change the password.' };
    }
  });

  ipcMain.on('vault:activity', () => {
    if (isUnlocked()) lastActivity = Date.now();
  });

  ipcMain.handle('settings:get', async () => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    return { ok: true, settings: vault.data.settings };
  });

  ipcMain.handle('settings:save', async (_event, payload) => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    const incoming = payload && payload.settings && typeof payload.settings === 'object' ? payload.settings : {};
    const nextSettings = { ...incoming };
    if (Object.prototype.hasOwnProperty.call(incoming, 'profiles')) {
      const res = normalizeProfiles(incoming.profiles);
      if (!res.ok) return { ok: false, error: res.error };
      nextSettings.profiles = res.profiles;
    }
    const merged = normalizeData({ ...vault.data, settings: { ...vault.data.settings, ...nextSettings } });
    vault.data.settings = merged.settings;
    try {
      vault.save();
    } catch (_) {
      return { ok: false, error: 'Could not save settings.' };
    }
    return { ok: true, settings: vault.data.settings };
  });

  ipcMain.handle('settings:resetProfiles', async () => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    const res = normalizeProfiles(defaultProfiles());
    if (!res.ok) return { ok: false, error: res.error };
    vault.data.settings.profiles = res.profiles;
    try {
      vault.save();
    } catch (_) {
      return { ok: false, error: 'Could not save settings.' };
    }
    return { ok: true, settings: vault.data.settings };
  });

  ipcMain.handle('history:list', async () => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.', entries: [] };
    const entries = vault.data.history
      .slice()
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
      .map((h) => ({
        id: h.id,
        timestamp: h.timestamp,
        baseUrl: h.baseUrl,
        normalizedRoot: h.normalizedRoot,
        apiKey: h.apiKey,
        detection: h.detection,
        activeStyles: h.activeStyles || [],
        counts: h.counts || { total: 0, working: 0, failed: 0 },
        statusCounts: h.statusCounts || {},
        cancelled: Boolean(h.cancelled),
        modelsCount: Array.isArray(h.models) ? h.models.length : 0,
        settings: h.settings || null
      }));
    return { ok: true, entries };
  });

  ipcMain.handle('history:get', async (_event, payload) => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    const id = payload && typeof payload.id === 'string' ? payload.id : '';
    const entry = vault.data.history.find((h) => h.id === id);
    if (!entry) return { ok: false, error: 'This scan is no longer in history.' };
    return { ok: true, entry };
  });

  ipcMain.handle('history:delete', async (_event, payload) => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    const id = payload && typeof payload.id === 'string' ? payload.id : '';
    const before = vault.data.history.length;
    vault.data.history = vault.data.history.filter((h) => h.id !== id);
    if (vault.data.history.length !== before) {
      try {
        vault.save();
      } catch (_) {
        return { ok: false, error: 'Could not save history.' };
      }
    }
    return { ok: true };
  });

  ipcMain.handle('history:clear', async () => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    vault.data.history = [];
    try {
      vault.save();
    } catch (_) {
      return { ok: false, error: 'Could not save history.' };
    }
    return { ok: true };
  });

  ipcMain.handle('scan:start', async (_event, payload) => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    if (activeScan) return { ok: false, error: 'A scan is already running.' };
    const validated = validateScanPayload(payload);
    if (!validated.ok) return { ok: false, error: { field: validated.field, message: validated.error } };

    const session = createSession();
    const startedAt = Date.now();
    const state = { detection: null, activeStyles: [], models: [], results: [] };
    const current = { mode: 'single', session, state, payload: validated, startedAt };
    activeScan = current;

    runValidatedScan(validated, session, state, startedAt, (event) => sendToRenderer('scan:event', event)).then(
      ({ scan, entry, saved }) => {
        if (activeScan === current) activeScan = null;
        sendToRenderer('scan:event', {
          type: 'done',
          scanId: saved ? entry.id : null,
          cancelled: Boolean(scan.cancelled),
          error: scan.error || null,
          detection: scan.detection,
          activeStyles: scan.activeStyles,
          models: scan.models,
          results: entry.results,
          counts: entry.counts,
          statusCounts: entry.statusCounts,
          saved
        });
      }
    );
    return { ok: true };
  });

  ipcMain.handle('bulk:start', async (_event, payload) => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    if (activeScan) return { ok: false, error: 'A scan is already running.' };
    const validated = validateBulkPayload(payload);
    if (!validated.ok) return { ok: false, error: validated.error };
    const entries = validated.entries;
    const session = createSession();
    const current = { mode: 'bulk', session, entries, startedAt: Date.now(), currentItem: null };
    activeScan = current;
    const emit = (event) => sendToRenderer('scan:event', { ...event, bulk: true });

    (async () => {
      emit({ type: 'bulk:start', total: entries.length });
      for (let i = 0; i < entries.length; i++) {
        if (session.aborted) break;
        const item = entries[i];
        emit({ type: 'bulk:item-start', index: i, total: entries.length, baseUrl: item.enteredUrl });
        const state = { detection: null, activeStyles: [], models: [], results: [] };
        const itemStartedAt = Date.now();
        current.currentItem = { index: i, payload: item, state, startedAt: itemStartedAt };
        const { scan, entry, saved } = await runValidatedScan(item, session, state, itemStartedAt, (event) =>
          emit({ ...event, itemIndex: i })
        );
        current.currentItem = null;
        emit({
          type: 'bulk:item',
          index: i,
          total: entries.length,
          baseUrl: item.enteredUrl,
          apiKey: item.key,
          normalizedRoot: item.siteRoot,
          detection: scan.detection || state.detection,
          activeStyles: scan.activeStyles || state.activeStyles,
          models: scan.models || state.models,
          results: entry.results,
          counts: entry.counts,
          statusCounts: entry.statusCounts,
          error: scan.error || null,
          cancelled: Boolean(scan.cancelled),
          saved,
          scanId: saved ? entry.id : null,
          durationMs: entry.durationMs
        });
        if (session.aborted) break;
      }
      if (activeScan === current) activeScan = null;
      emit({ type: 'bulk:done', cancelled: session.aborted });
    })();
    return { ok: true };
  });

  ipcMain.handle('scan:cancel', async () => {
    if (!activeScan) return { ok: false, error: 'No scan is running.' };
    abortScan(activeScan.session);
    return { ok: true };
  });

  ipcMain.handle('export:save', async (_event, payload) => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    const format = payload && payload.format === 'json' ? 'json' : 'csv';
    const content = payload && typeof payload.content === 'string' ? payload.content : '';
    if (content.length > 30 * 1024 * 1024) return { ok: false, error: 'The file is too large to export.' };
    const defaultName = sanitizeFileName(payload && payload.defaultName ? payload.defaultName : 'modelscout') + '.' + format;
    try {
      const result = await dialog.showSaveDialog(mainWindow, {
        title: `Export ${format.toUpperCase()}`,
        defaultPath: defaultName,
        filters: [
          format === 'json' ? { name: 'JSON', extensions: ['json'] } : { name: 'CSV', extensions: ['csv'] }
        ]
      });
      if (result.canceled || !result.filePath) return { ok: false, cancelled: true };
      fs.writeFileSync(result.filePath, content, 'utf8');
      return { ok: true, path: result.filePath };
    } catch (_) {
      return { ok: false, error: 'Could not write the file. Check the folder permissions.' };
    }
  });

  ipcMain.on('window:minimize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
  });

  ipcMain.handle('window:toggleMaximize', async () => {
    if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
    return { ok: true, maximized: mainWindow.isMaximized() };
  });

  ipcMain.handle('window:close', async () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    return { ok: true };
  });

  ipcMain.handle('window:state', async () => ({
    maximized: Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isMaximized())
  }));

  ipcMain.handle('ccswitch:add', async (_event, payload) => {
    if (!isUnlocked()) return { ok: false, error: 'The vault is locked.' };
    if (!payload || typeof payload !== 'object') return { ok: false, error: 'Invalid request.' };
    const rawUrl = typeof payload.baseUrl === 'string' ? payload.baseUrl : '';
    const norm = normalizeUrl(rawUrl);
    if (!norm.ok) return { ok: false, error: norm.error };
    const apiKey = typeof payload.apiKey === 'string' ? payload.apiKey.trim() : '';
    if (!apiKey || apiKey.length > 4096 || /[\r\n\t]/.test(apiKey)) {
      return { ok: false, error: 'The API key for this scan is not available.' };
    }
    const model = typeof payload.model === 'string' ? payload.model.trim() : '';
    if (!model || model.length > 300 || /[\r\n\t]/.test(model)) {
      return { ok: false, error: 'The model name is not valid.' };
    }
    const allowedFormats = ['chat', 'messages', 'responses', 'openai', 'anthropic'];
    const format = allowedFormats.includes(payload.format) ? payload.format : 'chat';
    try {
      const url = buildCcSwitchUrl({ siteRoot: norm.siteRoot, apiKey, model, format });
      await shell.openExternal(url);
      return { ok: true };
    } catch (_) {
      return { ok: false, error: 'Could not open CC Switch. Make sure CC Switch is installed.' };
    }
  });

  ipcMain.handle('app:info', async () => ({
    version: app.getVersion(),
    license: 'MIT',
    repo: REPO_URL
  }));

  ipcMain.handle('app:openRepository', async () => {
    try {
      await shell.openExternal(REPO_URL);
      return { ok: true };
    } catch (_) {
      return { ok: false };
    }
  });
}

function startAutoLockTimer() {
  setInterval(() => {
    if (!isUnlocked()) return;
    const minutes = vault.data.settings.autoLock;
    if (!minutes || minutes <= 0) return;
    if (Date.now() - lastActivity >= minutes * 60 * 1000) {
      lockWithNotify('idle');
    }
  }, AUTO_LOCK_CHECK_MS);
}

app.whenReady().then(() => {
  vault = new Vault(path.join(app.getPath('userData'), 'modelscout.vault'));
  registerIpc();
  createWindow();
  startAutoLockTimer();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  if (activeScan) {
    const current = activeScan;
    abortScan(current.session);
    activeScan = null;
    if (isUnlocked()) {
      try {
        let payload = null;
        let state = null;
        let startedAt = Date.now();
        if (current.mode === 'bulk') {
          if (current.currentItem) {
            payload = current.currentItem.payload;
            state = current.currentItem.state;
            startedAt = current.currentItem.startedAt;
          }
        } else {
          payload = current.payload;
          state = current.state;
          startedAt = current.startedAt;
        }
        if (payload && state) {
          const entry = buildHistoryEntry(payload, state, startedAt, true);
          if (entry.results.length > 0 || entry.models.length > 0) {
            vault.data.history.unshift(entry);
            vault.save();
          }
        }
      } catch (_) {
        // Never block quit; vault writes are atomic.
      }
    }
  }
  if (vault) vault.lock();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
