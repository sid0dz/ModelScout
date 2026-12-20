'use strict';

(() => {
  const api = window.modelscout;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const PAGE_SIZE = 100;

  /* ---------------- Icons ---------------- */

  const ICONS = {
    scan: '<circle cx="10.5" cy="10.5" r="6.5"></circle><path d="m15.5 15.5 4.5 4.5"></path><path d="M10.5 7.8v5.4M7.8 10.5h5.4"></path>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"></path><path d="M3.5 4.5V9h4.5"></path><path d="M12 7.5V12l3 1.8"></path>',
    settings: '<path d="M4 7h8M16 7h4M4 17h3M11 17h9"></path><circle cx="14" cy="7" r="2"></circle><circle cx="9" cy="17" r="2"></circle>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"></path><circle cx="12" cy="12" r="2.6"></circle>',
    eyeOff: '<path d="M4 4l16 16"></path><path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3.1 3.9M6.2 7.3A15.5 15.5 0 0 0 2.5 12S6 18.5 12 18.5c1.2 0 2.3-.2 3.3-.6"></path><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"></path>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15V6a2 2 0 0 1 2-2h9"></path>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"></path>',
    x: '<path d="M6 6l12 12M18 6 6 18"></path>',
    minus: '<path d="M5 12h14"></path>',
    search: '<circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4.5 4.5"></path>',
    chevronLeft: '<path d="m14 6-6 6 6 6"></path>',
    chevronRight: '<path d="m10 6 6 6-6 6"></path>',
    chevronDown: '<path d="m6 9 6 6 6-6"></path>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"></path>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.4"></path><path d="M20 5v6h-6"></path>',
    trash: '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M10 11v6M14 11v6"></path>',
    compare: '<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"></path>',
    external: '<path d="M14 4h6v6"></path><path d="M20 4l-9 9"></path><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"></path>',
    plug: '<path d="M9 3v5M15 3v5"></path><path d="M6 8h12v3a6 6 0 0 1-12 0V8Z"></path><path d="M12 17v4"></path>',
    info: '<circle cx="12" cy="12" r="9"></circle><path d="M12 11v5"></path><path d="M12 8h.01"></path>',
    alert: '<path d="M10.3 4.6 2.7 17.8A2 2 0 0 0 4.4 20.8h15.2a2 2 0 0 0 1.7-3L13.7 4.6a2 2 0 0 0-3.4 0Z"></path><path d="M12 9v4.5"></path><path d="M12 17h.01"></path>',
    checkCircle: '<circle cx="12" cy="12" r="9"></circle><path d="m8.2 12.3 2.7 2.7 4.9-5.4"></path>',
    help: '<circle cx="12" cy="12" r="9"></circle><path d="M9.5 9.3a2.6 2.6 0 1 1 3.5 2.4c-.6.3-.9.8-.9 1.4v.3"></path><path d="M12 16.8h.01"></path>',
    hourglass: '<path d="M7 4h10M7 20h10M8 4c0 4 2.8 5 4 6 1.2-1 4-2 4-6M8 20c0-4 2.8-5 4-6 1.2 1 4 2 4 6"></path>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M3 10h18"></path><path d="M7 15h4"></path>',
    cube: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"></path><path d="M4 7.5 12 12l8-4.5M12 12v9"></path>',
    clock: '<circle cx="12" cy="12" r="9"></circle><path d="M12 7.5V12l3 1.8"></path>',
    globe: '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18"></path><path d="M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"></path>',
    sort: '<path d="m8 9 4-4 4 4M8 15l4 4 4-4"></path>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"></path><path d="m9 12 2 2 4-4"></path>',
    maximize: '<rect x="5" y="5" width="14" height="14" rx="2"></rect>',
    restore: '<rect x="5" y="8" width="11" height="11" rx="2"></rect><path d="M8 8V6.5A1.5 1.5 0 0 1 9.5 5h8A1.5 1.5 0 0 1 19 6.5v8a1.5 1.5 0 0 1-1.5 1.5H16"></path>'
  };

  function svgEl(name, size = 16) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  const STATUS_META = {
    working: { label: 'Working', icon: 'checkCircle' },
    responses_only: { label: 'Working (Responses only)', icon: 'checkCircle' },
    profile_only: { label: 'Works only with client profile', icon: 'checkCircle' },
    no_access: { label: 'No access', icon: 'lock' },
    no_access_group: { label: 'No access (endpoint not allowed for this key group)', icon: 'lock' },
    not_found: { label: 'Not found', icon: 'help' },
    rate_limited: { label: 'Rate limited', icon: 'hourglass' },
    quota: { label: 'Quota/billing', icon: 'card' },
    not_chat: { label: 'Not a chat model', icon: 'cube' },
    error: { label: 'Error', icon: 'alert' },
    timeout: { label: 'Timeout', icon: 'clock' },
    network: { label: 'Network', icon: 'globe' }
  };

  const DETECT_META = {
    compatible: { label: 'Compatible', icon: 'checkCircle' },
    rejected: { label: 'Key rejected', icon: 'lock' },
    not_supported: { label: 'Not supported', icon: 'minus' },
    unreachable: { label: 'Unreachable', icon: 'globe' },
    skipped: { label: 'Skipped', icon: 'minus' }
  };

  const VIEW_COPY = {
    scan: ['Scan', 'Test which models an endpoint really serves.'],
    history: ['History', 'Every scan is saved in your encrypted vault.'],
    settings: ['Settings', 'Defaults, security and app information.']
  };

  const BULK_HINT_DEFAULT =
    'One endpoint per line: the base URL, then the API key. Separate them with a space, comma, tab or |. Lines that start with # are ignored.';

  /* ---------------- State ---------------- */

  function freshResultsUI() {
    return { filter: 'all', search: '', sort: { key: 'model', dir: 'asc' }, page: 1 };
  }

  function freshScanState() {
    return {
      running: false,
      cancelling: false,
      detection: null,
      activeStyles: [],
      formatOverride: 'auto',
      models: [],
      modelsCount: 0,
      totalTasks: 0,
      done: 0,
      results: [],
      working: 0,
      failed: 0,
      progressLabel: 'Detecting model list',
      wait: null,
      currentModel: '',
      error: null,
      cancelled: false,
      saved: false,
      savedId: null,
      baseUrl: '',
      apiKey: ''
    };
  }

  function freshBulkState() {
    return {
      running: false,
      cancelling: false,
      items: [],
      total: 0,
      activeIndex: -1,
      selectedIndex: -1,
      cancelled: false,
      error: null
    };
  }

  function makeBulkItem(index, entry) {
    return {
      index,
      baseUrl: entry.baseUrl,
      apiKey: entry.apiKey,
      status: 'pending',
      detection: null,
      activeStyles: [],
      models: [],
      results: [],
      counts: { total: 0, working: 0, failed: 0 },
      totalTasks: 0,
      done: 0,
      working: 0,
      failed: 0,
      error: null,
      cancelled: false,
      saved: false,
      scanId: null
    };
  }

  const state = {
    screen: 'auth',
    authScreen: 'create',
    settings: null,
    view: 'scan',
    mode: 'single',
    history: [],
    openHistoryId: null,
    openScan: null,
    compare: null,
    revealed: new Set(),
    scan: freshScanState(),
    liveUI: freshResultsUI(),
    histUI: freshResultsUI(),
    bulk: freshBulkState(),
    bulkUI: freshResultsUI(),
    historySearch: '',
    exporting: false,
    savedTimer: null,
    liveRenderTimer: null,
    bulkRenderTimer: null,
    waitTimer: null
  };

  /* ---------------- Utilities ---------------- */

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function maskKey(key) {
    if (!key) return '—';
    if (key.length <= 8) return key.slice(0, 2) + '••••';
    return key.slice(0, 5) + '••••••••' + key.slice(-4);
  }

  function fmtDate(ts) {
    try {
      return new Date(ts).toLocaleString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return String(ts);
    }
  }

  function statusLabel(status) {
    return (STATUS_META[status] && STATUS_META[status].label) || status || 'Unknown';
  }

  function computeCounts(results) {
    let working = 0;
    let failed = 0;
    for (const r of results || []) {
      if (isWorkingStatus(r.status)) working += 1;
      else failed += 1;
    }
    return { total: (results || []).length, working, failed };
  }

  function fileBaseName(path) {
    const parts = String(path || '').split(/[\\/]/);
    return parts[parts.length - 1] || path;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // Fall through to the legacy path.
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  function toast(message, type = 'ok') {
    const root = $('#toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = svgEl(type === 'error' ? 'alert' : 'check', 15);
    const span = document.createElement('span');
    span.textContent = message;
    el.appendChild(span);
    root.appendChild(el);
    while (root.children.length > 3) root.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  function applyTheme(theme) {
    let resolved = theme;
    if (theme !== 'light' && theme !== 'dark') {
      resolved = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.documentElement.dataset.theme = resolved;
  }

  function setMaximized(maximized) {
    const btn = $('#win-max');
    if (!btn) return;
    btn.innerHTML = svgEl(maximized ? 'restore' : 'maximize', 13);
    btn.setAttribute('aria-label', maximized ? 'Restore window' : 'Maximize window');
    btn.title = maximized ? 'Restore' : 'Maximize';
  }

  /* ---------------- Modal ---------------- */

  function openModal({ title, bodyHtml, requireText, confirmLabel, danger, cancelLabel = 'Cancel', onConfirm }) {
    const root = $('#modal-root');
    const prevFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const dialog = document.createElement('div');
    dialog.className = 'modal';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.innerHTML = `
      <h2></h2>
      ${bodyHtml || ''}
      ${requireText ? `<div class="field"><label for="modal-confirm-input">Type ${esc(requireText)} to confirm</label><input id="modal-confirm-input" type="text" autocomplete="off" spellcheck="false" /></div>` : ''}
      <div class="modal-actions">
        <button type="button" class="btn ghost" data-modal="cancel">${esc(cancelLabel)}</button>
        <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-modal="confirm">${esc(confirmLabel || 'Confirm')}</button>
      </div>`;
    dialog.querySelector('h2').textContent = title;
    backdrop.appendChild(dialog);
    root.appendChild(backdrop);

    const input = dialog.querySelector('#modal-confirm-input');
    const confirmBtn = dialog.querySelector('[data-modal="confirm"]');
    const cancelBtn = dialog.querySelector('[data-modal="cancel"]');
    let busy = false;

    const close = () => {
      document.removeEventListener('keydown', onKey, true);
      backdrop.remove();
      if (prevFocus && typeof prevFocus.focus === 'function') {
        try {
          prevFocus.focus();
        } catch (_) {
          // Ignore focus restore errors.
        }
      }
    };

    const syncEnabled = () => {
      if (busy) return;
      confirmBtn.disabled = requireText ? input.value !== requireText : false;
    };

    const doConfirm = async () => {
      if (busy || confirmBtn.disabled) return;
      busy = true;
      confirmBtn.disabled = true;
      cancelBtn.disabled = true;
      const original = confirmBtn.textContent;
      confirmBtn.textContent = 'Working…';
      let ok = false;
      try {
        ok = await onConfirm();
      } catch (_) {
        ok = false;
      }
      busy = false;
      cancelBtn.disabled = false;
      if (ok) {
        close();
        return;
      }
      confirmBtn.textContent = original;
      syncEnabled();
    };

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (!busy) close();
        return;
      }
      if (e.key === 'Enter' && input && document.activeElement === input) {
        e.preventDefault();
        doConfirm();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = [input, cancelBtn, confirmBtn].filter(Boolean).filter((el) => !el.disabled);
        if (!focusables.length) return;
        const idx = focusables.indexOf(document.activeElement);
        let next;
        if (e.shiftKey) next = focusables[(idx - 1 + focusables.length) % focusables.length];
        else next = focusables[(idx + 1) % focusables.length];
        e.preventDefault();
        next.focus();
      }
    };

    if (input) input.addEventListener('input', syncEnabled);
    confirmBtn.addEventListener('click', doConfirm);
    cancelBtn.addEventListener('click', () => {
      if (!busy) close();
    });
    backdrop.addEventListener('mousedown', (e) => {
      if (e.target === backdrop && !busy) close();
    });
    document.addEventListener('keydown', onKey, true);
    syncEnabled();
    (input || confirmBtn).focus();
    return close;
  }

  function openResetModal() {
    openModal({
      title: 'Reset the app?',
      bodyHtml:
        '<p>This permanently deletes all saved endpoints, keys and history. This cannot be undone.</p><p>The app returns to the "Create your password" screen and forgets everything.</p>',
      requireText: 'RESET',
      confirmLabel: 'Reset app',
      danger: true,
      onConfirm: async () => {
        const res = await api.resetVault('RESET');
        if (!res.ok) {
          toast(res.error || 'Could not reset the app.', 'error');
          return false;
        }
        state.history = [];
        state.settings = null;
        state.openHistoryId = null;
        state.openScan = null;
        state.compare = null;
        state.revealed.clear();
        resetScanState();
        resetBulkState();
        state.mode = 'single';
        clearSensitiveForm();
        applyTheme('system');
        showAuth('create');
        toast('App reset. All saved data was deleted.');
        return true;
      }
    });
  }

  /* ---------------- Auth ---------------- */

  function showAuth(screen, opts = {}) {
    state.screen = 'auth';
    state.authScreen = screen;
    $('#shell').classList.add('hidden');
    $('#auth-view').classList.remove('hidden');
    $('#auth-create').classList.toggle('hidden', screen !== 'create');
    $('#auth-unlock').classList.toggle('hidden', screen !== 'unlock');
    hideError('#create-error');
    hideError('#unlock-error');
    $('#unlock-corrupt').classList.toggle('hidden', !opts.corrupt);
    $('#unlock-btn').disabled = false;
    $('#unlock-btn').textContent = 'Unlock';
    $('#create-btn').disabled = false;
    $('#create-btn').textContent = 'Create vault';
    if (screen === 'create') {
      $('#auth-unlock').classList.add('hidden');
      $('#create-password').focus();
    } else {
      $('#auth-unlock').classList.remove('hidden');
      $('#unlock-password').focus();
    }
  }

  function showError(sel, message) {
    const el = $(sel);
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
  }

  function hideError(sel) {
    const el = $(sel);
    if (!el) return;
    el.textContent = '';
    el.classList.add('hidden');
  }

  function clearSensitiveForm() {
    ['#base-url', '#api-key', '#opt-manual'].forEach((sel) => {
      const el = $(sel);
      if (el) el.value = '';
    });
    const key = $('#api-key');
    if (key) key.type = 'password';
    updateKeyToggle();
    const bulkInput = $('#bulk-input');
    if (bulkInput) bulkInput.value = '';
    const bulkHint = $('#bulk-hint');
    if (bulkHint) {
      bulkHint.textContent = BULK_HINT_DEFAULT;
      bulkHint.classList.remove('error');
    }
    hideError('#bulk-error');
    clearScanErrors();
    $('#detection-row').innerHTML = '';
    $('#results-area').innerHTML = '';
    $('#recent-list').innerHTML = '';
    $('#history-content').innerHTML = '';
    $('#scan-banner').classList.add('hidden');
  }

  function updateStrength() {
    const pw = $('#create-password').value;
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (pw.length >= 12) score += 1;
    if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) score += 1;
    if (pw.length > 0 && pw.length < 8) score = 0;
    const labels = ['Use at least 8 characters', 'Weak', 'Fair', 'Good', 'Strong'];
    const strength = $('#strength');
    strength.dataset.score = String(score);
    $('#strength-label').textContent = pw.length === 0 ? labels[0] : labels[score] || labels[0];
  }

  async function handleCreate(e) {
    e.preventDefault();
    hideError('#create-error');
    const pw = $('#create-password').value;
    const confirm = $('#create-confirm').value;
    if (pw.length < 8) {
      showError('#create-error', 'Use at least 8 characters.');
      $('#create-password').focus();
      return;
    }
    if (pw !== confirm) {
      showError('#create-error', 'The passwords do not match. Type the same password again.');
      $('#create-confirm').focus();
      return;
    }
    const btn = $('#create-btn');
    btn.disabled = true;
    btn.textContent = 'Creating vault…';
    const res = await api.createVault(pw);
    btn.disabled = false;
    btn.textContent = 'Create vault';
    if (!res.ok) {
      showError('#create-error', res.error || 'Could not create the vault.');
      return;
    }
    $('#create-password').value = '';
    $('#create-confirm').value = '';
    updateStrength();
    await enterApp();
  }

  async function handleUnlock(e) {
    e.preventDefault();
    hideError('#unlock-error');
    const input = $('#unlock-password');
    const pw = input.value;
    if (!pw) {
      showError('#unlock-error', 'Enter your password.');
      input.focus();
      return;
    }
    const btn = $('#unlock-btn');
    btn.disabled = true;
    btn.textContent = 'Unlocking…';
    const res = await api.unlockVault(pw);
    btn.disabled = false;
    btn.textContent = 'Unlock';
    if (res.ok) {
      input.value = '';
      $('#unlock-corrupt').classList.add('hidden');
      await enterApp();
      return;
    }
    input.value = '';
    input.focus();
    if (res.corrupt) {
      $('#unlock-corrupt').classList.remove('hidden');
      showError('#unlock-error', 'The vault file cannot be read.');
    } else {
      showError('#unlock-error', res.error || 'Wrong password');
    }
  }

  /* ---------------- App shell ---------------- */

  async function enterApp() {
    const [settingsRes, historyRes] = await Promise.all([api.getSettings(), api.listHistory()]);
    if (!settingsRes.ok) {
      showAuth('unlock');
      return;
    }
    state.settings = settingsRes.settings;
    state.history = historyRes.ok ? historyRes.entries || [] : [];
    state.screen = 'app';
    state.openHistoryId = null;
    state.openScan = null;
    state.compare = null;
    state.revealed.clear();
    state.historySearch = '';
    $('#history-search').value = '';
    resetScanState();
    resetBulkState();
    state.mode = 'single';
    applyTheme(state.settings.theme);
    $('#auth-view').classList.add('hidden');
    $('#shell').classList.remove('hidden');
    applyScanDefaults(true);
    syncSettingsForm();
    syncThemeRadios();
    renderHistoryCount();
    renderRecent();
    setView('scan');
    hideBanner();
    applyScanMode();
    loadAppInfo();
  }

  function handleLocked(payload) {
    resetScanState();
    resetBulkState();
    state.mode = 'single';
    if (state.liveRenderTimer) {
      clearTimeout(state.liveRenderTimer);
      state.liveRenderTimer = null;
    }
    if (state.bulkRenderTimer) {
      clearTimeout(state.bulkRenderTimer);
      state.bulkRenderTimer = null;
    }
    state.history = [];
    state.openHistoryId = null;
    state.openScan = null;
    state.compare = null;
    state.revealed.clear();
    state.settings = null;
    clearSensitiveForm();
    applyTheme('system');
    showAuth('unlock');
    if (payload && payload.reason === 'idle') {
      toast('Vault locked after inactivity.');
    } else if (payload && payload.reason === 'minimize') {
      toast('Vault locked because the window was minimized.');
    }
  }

  function setView(view) {
    if (!VIEW_COPY[view]) return;
    state.view = view;
    $$('.view').forEach((section) => section.classList.add('hidden'));
    const target = $('#view-' + view);
    if (target) target.classList.remove('hidden');
    $$('.nav-item[data-nav]').forEach((btn) => btn.classList.toggle('active', btn.dataset.nav === view));
    $('#topbar-title').textContent = VIEW_COPY[view][0];
    $('#topbar-subtitle').textContent = VIEW_COPY[view][1];
    if (view === 'history') {
      if (state.openHistoryId && state.openScan) renderHistoryDetail();
      else renderHistory();
    } else if (view === 'settings') {
      syncSettingsForm();
      syncThemeRadios();
      loadAppInfo();
    }
    const content = $('.content');
    if (content) content.scrollTop = 0;
  }

  function updateHistoryBadge() {
    const badge = $('#history-count');
    const n = state.history.length;
    badge.textContent = n > 0 ? String(n) : '';
    badge.classList.toggle('hidden', n === 0);
  }

  function renderHistoryCount() {
    updateHistoryBadge();
  }

  /* ---------------- Scan form ---------------- */

  function applyScanDefaults(force) {
    if (!state.settings) return;
    const set = (sel, value) => {
      const el = $(sel);
      if (el && (force || el.value === '')) el.value = value;
    };
    set('#opt-timeout', state.settings.timeout);
    set('#opt-delay', state.settings.delayMs);
    set('#opt-wait429', state.settings.wait429Sec);
    set('#opt-retries', state.settings.maxRetries429);
    set('#opt-prompt', state.settings.prompt);
    const format = $('#opt-format');
    if (format && force) format.value = 'auto';
    $('#opt-insecure').checked = false;
    const allProfiles = $('#opt-all-profiles');
    if (allProfiles) allProfiles.checked = false;
  }

  function parseCustomHeaders(text) {
    const out = [];
    const lines = String(text || '').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf(':');
      if (idx <= 0) return { ok: false, error: 'Each custom header line must be in Name: value form.' };
      const name = trimmed.slice(0, idx).trim();
      const value = trimmed.slice(idx + 1).trim();
      if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]{1,64}$/.test(name)) {
        return { ok: false, error: 'A custom header name is not valid. Use letters, digits and dashes.' };
      }
      out.push({ name, value });
      if (out.length > 20) return { ok: false, error: 'Use at most 20 custom headers.' };
    }
    return { ok: true, headers: out };
  }

  function scanOptionsFromForm() {
    const num = (sel, fallback) => {
      const el = $(sel);
      const v = el ? Number(el.value) : NaN;
      return el && el.value !== '' && Number.isFinite(v) ? v : fallback;
    };
    return {
      timeout: Math.min(300, Math.max(3, num('#opt-timeout', 30))),
      delayMs: Math.min(60000, Math.max(0, Math.round(num('#opt-delay', 1000)))),
      wait429Sec: Math.min(600, Math.max(0, Math.round(num('#opt-wait429', 60)))),
      maxRetries429: Math.min(10, Math.max(0, Math.round(num('#opt-retries', 2)))),
      prompt: $('#opt-prompt').value,
      formatOverride: $('#opt-format').value,
      manualModels: $('#opt-manual').value,
      allowInsecure: $('#opt-insecure').checked,
      testAllProfiles: Boolean($('#opt-all-profiles') && $('#opt-all-profiles').checked)
    };
  }

  function updateKeyToggle() {
    const input = $('#api-key');
    const btn = $('#toggle-key');
    if (!input || !btn) return;
    const shown = input.type === 'text';
    btn.innerHTML = svgEl(shown ? 'eyeOff' : 'eye', 16);
    btn.setAttribute('aria-label', shown ? 'Hide API key' : 'Reveal API key');
    btn.title = shown ? 'Hide API key' : 'Reveal API key';
  }

  function fillForm(baseUrl, apiKey) {
    $('#base-url').value = baseUrl || '';
    $('#api-key').value = apiKey || '';
    clearScanErrors();
  }

  function clearScanErrors() {
    hideError('#base-url-error');
    hideError('#api-key-error');
    $('#base-url').classList.remove('invalid');
    $('#api-key').classList.remove('invalid');
  }

  function showFieldError(fieldId, message) {
    const errId = '#' + fieldId + '-error';
    const input = $('#' + fieldId);
    showError(errId, message);
    if (input) {
      input.classList.add('invalid');
      input.focus();
    }
  }

  function validateUrlInput(raw) {
    let s = (raw || '').trim();
    if (!s) return { ok: false, error: 'Enter a base URL.' };
    if (s.length > 2048) return { ok: false, error: 'The URL is too long.' };
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
    let u;
    try {
      u = new URL(s);
    } catch (_) {
      return { ok: false, error: 'This is not a valid URL. Example: https://api.example.com/v1' };
    }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      return { ok: false, error: 'Only http:// and https:// URLs are supported.' };
    }
    if (!u.hostname) return { ok: false, error: 'This is not a valid URL. Example: https://api.example.com/v1' };
    if (u.username || u.password) {
      return { ok: false, error: 'Remove the user name and password from the URL and put the key in the API key field.' };
    }
    return { ok: true };
  }

  function resetScanState() {
    state.scan = freshScanState();
    state.liveUI = freshResultsUI();
  }

  function resetBulkState() {
    state.bulk = freshBulkState();
    state.bulkUI = freshResultsUI();
  }

  function applyScanMode() {
    const bulkMode = state.mode === 'bulk';
    const grid = $('#form-grid');
    const bulkField = $('#bulk-field');
    if (grid) grid.classList.toggle('hidden', bulkMode);
    if (bulkField) bulkField.classList.toggle('hidden', !bulkMode);
    $$('input[name="scan-mode"]').forEach((r) => {
      r.checked = r.value === state.mode;
    });
    const btn = $('#scan-btn');
    if (btn) btn.innerHTML = `${svgEl('scan', 16)}${bulkMode ? 'Scan all endpoints' : 'Scan endpoint'}`;
    const note = $('#scan-note');
    if (note) {
      note.textContent = bulkMode
        ? 'Endpoints run one after another. Every model gets one tiny test message, which can use a small amount of API credit.'
        : 'Each model gets one tiny test message. This can use a small amount of API credit.';
    }
    renderDetection();
    renderProgress();
    if (state.view === 'scan') {
      if (bulkMode) renderBulkResults();
      else renderResultsLive();
    }
    updateScanButtons();
  }

  function updateScanButtons() {
    const running = state.mode === 'bulk' ? state.bulk.running : state.scan.running;
    const cancelling = state.mode === 'bulk' ? state.bulk.cancelling : state.scan.cancelling;
    const scanBtn = $('#scan-btn');
    const cancelBtn = $('#cancel-btn');
    scanBtn.classList.toggle('hidden', running);
    cancelBtn.classList.toggle('hidden', !running);
    cancelBtn.disabled = cancelling;
    cancelBtn.textContent = cancelling ? 'Cancelling…' : 'Cancel scan';
    $$('input[name="scan-mode"]').forEach((r) => {
      r.disabled = state.scan.running || state.bulk.running;
    });
  }

  async function handleScanSubmit(e) {
    e.preventDefault();
    if (state.mode === 'bulk') {
      await handleBulkSubmit();
      return;
    }
    if (state.scan.running) return;
    clearScanErrors();
    const baseUrl = $('#base-url').value;
    const apiKey = $('#api-key').value.trim();
    const urlCheck = validateUrlInput(baseUrl);
    if (!urlCheck.ok) {
      showFieldError('base-url', urlCheck.error);
      return;
    }
    if (!apiKey) {
      showFieldError('api-key', 'Enter an API key.');
      return;
    }

    const headerCheck = parseCustomHeaders($('#opt-headers') ? $('#opt-headers').value : '');
    if (!headerCheck.ok) {
      showBanner('error', headerCheck.error);
      return;
    }
    const payload = {
      baseUrl,
      apiKey,
      ...scanOptionsFromForm(),
      customHeaders: headerCheck.headers
    };

    resetScanState();
    state.scan.running = true;
    state.scan.baseUrl = payload.baseUrl.trim();
    state.scan.apiKey = payload.apiKey;
    state.scan.formatOverride = payload.formatOverride;
    state.scan.progressLabel = 'Detecting model list';

    hideBanner();
    renderDetection();
    updateScanButtons();
    renderProgress();
    renderResultsLive();

    const res = await api.startScan(payload);
    if (!res || !res.ok) {
      state.scan.running = false;
      if (res && res.error && typeof res.error === 'object' && res.error.field) {
        showFieldError(res.error.field === 'apiKey' ? 'api-key' : 'base-url', res.error.message);
      } else {
        showBanner('error', (res && res.error) || 'Could not start the scan.');
      }
      updateScanButtons();
      renderProgress();
      renderResultsLive();
    }
  }

  async function cancelScan() {
    if (state.mode === 'bulk') {
      if (!state.bulk.running || state.bulk.cancelling) return;
      state.bulk.cancelling = true;
      updateScanButtons();
      renderProgress();
      await api.cancelScan();
      return;
    }
    if (!state.scan.running || state.scan.cancelling) return;
    state.scan.cancelling = true;
    state.scan.progressLabel = 'Cancelling scan';
    updateScanButtons();
    renderProgress();
    await api.cancelScan();
  }

  /* ---------------- Scan events ---------------- */

  function handleScanEvent(ev) {
    if (!ev || typeof ev !== 'object' || state.screen !== 'app') return;
    if (ev.bulk) {
      handleBulkEvent(ev);
      return;
    }
    const scan = state.scan;
    if (ev.type === 'detect') {
      scan.detection = ev.detection;
      scan.activeStyles = Array.isArray(ev.activeStyles) ? ev.activeStyles : [];
      scan.formatOverride = ev.formatOverride || scan.formatOverride;
      if (scan.running && !scan.totalTasks) {
        scan.progressLabel = scan.activeStyles.length ? 'Listing models' : 'Checking endpoint';
      }
      renderDetection();
      renderProgress();
    } else if (ev.type === 'models') {
      scan.models = Array.isArray(ev.models) ? ev.models : [];
      scan.modelsCount = ev.count || scan.models.length;
      scan.totalTasks = ev.totalTasks || 0;
      if (Array.isArray(ev.activeStyles)) scan.activeStyles = ev.activeStyles;
      scan.progressLabel = 'Testing models';
      renderDetection();
      renderProgress();
      renderResultsLive();
    } else if (ev.type === 'testing') {
      scan.currentModel = ev.model || '';
      scan.progressLabel = 'Testing models';
      renderProgress();
    } else if (ev.type === 'wait') {
      scan.wait = {
        kind: ev.kind === 'rate_limit' ? 'rate_limit' : 'delay',
        endsAt: ev.endsAt || Date.now() + (ev.ms || 0),
        ms: ev.ms || 0,
        model: ev.model || '',
        endpoint: ev.endpoint || '',
        attempt: ev.attempt || 0,
        maxRetries: ev.maxRetries || 0,
        detail: ev.detail || ''
      };
      startWaitTicker();
      renderProgress();
    } else if (ev.type === 'result') {
      if (!ev.result) return;
      scan.wait = null;
      scan.results.push(ev.result);
      scan.done = ev.done || scan.results.length;
      scan.totalTasks = ev.total || scan.totalTasks;
      if (isWorkingStatus(ev.result.status)) scan.working += 1;
      else scan.failed += 1;
      scheduleLiveRender();
    } else if (ev.type === 'done') {
      finishScan(ev);
    }
  }

  function waitText(wait) {
    if (!wait) return '';
    const remaining = Math.max(0, Math.ceil(((wait.endsAt || 0) - Date.now()) / 1000));
    if (wait.kind === 'rate_limit') {
      return remaining > 0 ? `Rate limited, resuming in ${remaining}s` : 'Rate limited, resuming…';
    }
    return remaining > 0 ? `Next model in ${remaining}s` : 'Starting next model…';
  }

  function startWaitTicker() {
    if (state.waitTimer) return;
    state.waitTimer = setInterval(() => {
      const bulkItem = state.bulk.activeIndex >= 0 ? state.bulk.items[state.bulk.activeIndex] : null;
      const active = Boolean((state.scan.running && state.scan.wait) || (state.bulk.running && bulkItem && bulkItem.wait));
      if (!active) {
        clearInterval(state.waitTimer);
        state.waitTimer = null;
      }
      renderProgress();
    }, 250);
  }

  function scheduleLiveRender() {
    if (state.liveRenderTimer) return;
    state.liveRenderTimer = setTimeout(() => {
      state.liveRenderTimer = null;
      renderProgress();
      renderResultsLive();
    }, 70);
  }

  function finishScan(ev) {
    if (state.liveRenderTimer) {
      clearTimeout(state.liveRenderTimer);
      state.liveRenderTimer = null;
    }
    const scan = state.scan;
    scan.running = false;
    scan.cancelling = false;
    scan.wait = null;
    if (ev.detection) scan.detection = ev.detection;
    if (Array.isArray(ev.activeStyles)) scan.activeStyles = ev.activeStyles;
    if (Array.isArray(ev.results)) scan.results = ev.results;
    if (Array.isArray(ev.models)) scan.models = ev.models;
    scan.modelsCount = scan.models.length || scan.modelsCount;
    scan.totalTasks = scan.results.length;
    scan.done = scan.results.length;
    const counts = ev.counts || computeCounts(scan.results);
    scan.working = counts.working;
    scan.failed = counts.failed;
    scan.cancelled = Boolean(ev.cancelled);
    scan.saved = Boolean(ev.saved);
    scan.savedId = ev.scanId || null;
    scan.error = ev.error || null;

    if (state.liveUI.page > 1) state.liveUI.page = 1;

    hideBanner();
    if (scan.error) {
      showBanner('error', scan.error.message || 'The scan failed.', scan.error.detail || '');
      if (/manually|model list/i.test(scan.error.message || '')) {
        $('#advanced').open = true;
      }
    } else if (scan.cancelled) {
      showBanner(
        'info',
        `Scan cancelled. Showing the ${scan.results.length} result${scan.results.length === 1 ? '' : 's'} collected so far.`,
        scan.saved ? 'The partial results were saved to History.' : ''
      );
    } else if (scan.saved) {
      toast(`Scan saved to History. ${scan.working} working, ${scan.failed} failed.`);
    }

    updateScanButtons();
    renderProgress();
    renderDetection();
    renderResultsLive();
    refreshHistory();
  }

  /* ---------------- Scan UI rendering ---------------- */

  function renderDetection() {
    const row = $('#detection-row');
    if (!row) return;
    if (state.mode === 'bulk') {
      row.innerHTML = '';
      return;
    }
    const scan = state.scan;
    const det = scan.detection;
    if (!det) {
      row.innerHTML = '';
      return;
    }
    const chips = [];
    for (const style of ['openai', 'anthropic']) {
      const r = det[style];
      if (!r) continue;
      const isManualStyle = scan.formatOverride === style || scan.formatOverride === 'auto';
      if (r.state === 'skipped') {
        if (scan.formatOverride === style) {
          chips.push(
            `<span class="detect-chip skipped" title="Format set manually in Advanced options">${svgEl('settings', 14)}<span class="detect-name">${style === 'openai' ? 'OpenAI' : 'Anthropic'}</span><span class="detect-state">Manual override</span></span>`
          );
        }
        continue;
      }
      const meta = DETECT_META[r.state] || { label: r.state, icon: 'info' };
      chips.push(
        `<span class="detect-chip ${esc(r.state)}" title="${esc(r.detail || '')}">${svgEl(meta.icon, 14)}<span class="detect-name">${style === 'openai' ? 'OpenAI' : 'Anthropic'}</span><span class="detect-state">${esc(meta.label)}${r.overridden && r.state === 'compatible' ? ' · manual' : ''}</span></span>`
      );
    }
    if (scan.activeStyles.length > 0) {
      chips.push(`<span class="detect-both">${svgEl('check', 14)}Chat → Messages → Responses</span>`);
    }
    row.innerHTML = chips.join('');
  }

  function showBanner(type, message, detail) {
    const el = $('#scan-banner');
    if (!el) return;
    const iconName = type === 'error' ? 'alert' : type === 'ok' ? 'checkCircle' : 'info';
    el.className = 'banner ' + type;
    el.innerHTML = `${svgEl(iconName, 16)}<div class="banner-body"><strong></strong>${detail ? '<span class="banner-detail"></span>' : ''}</div>`;
    el.querySelector('strong').textContent = message;
    const detailEl = el.querySelector('.banner-detail');
    if (detailEl) detailEl.textContent = detail;
    el.classList.remove('hidden');
  }

  function hideBanner() {
    const el = $('#scan-banner');
    if (!el) return;
    el.classList.add('hidden');
    el.innerHTML = '';
  }

  function renderProgress() {
    const block = $('#progress-block');
    const scan = state.scan;
    if (!block) return;
    const labelEl = $('#progress-label');
    const countEl = $('#progress-count');
    const bar = $('#progress-bar');
    const track = $('#progress-track');
    const dot = $('#progress-dot');
    const stats = $('#progress-stats');
    if (state.mode === 'bulk') {
      const bulk = state.bulk;
      if (!bulk.running) {
        block.classList.add('hidden');
        return;
      }
      block.classList.remove('hidden');
      const item = bulk.activeIndex >= 0 ? bulk.items[bulk.activeIndex] : null;
      labelEl.textContent = bulk.cancelling
        ? 'Cancelling bulk scan'
        : item && item.wait
          ? waitText(item.wait)
          : bulk.activeIndex >= 0
            ? `Endpoint ${bulk.activeIndex + 1} of ${bulk.total}`
            : 'Starting bulk scan';
      dot.classList.toggle('hidden', bulk.cancelling);
      dot.classList.toggle('live', !bulk.cancelling);
      if (item && item.totalTasks > 0) {
        const done = Math.min(item.done, item.totalTasks);
        const ratio = item.totalTasks > 0 ? done / item.totalTasks : 0;
        countEl.textContent = `${done} of ${item.totalTasks}`;
        bar.classList.remove('indeterminate');
        bar.style.transform = `scaleX(${ratio})`;
        track.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      } else {
        countEl.textContent = item ? 'Checking endpoint' : `${bulk.total} endpoint${bulk.total === 1 ? '' : 's'}`;
        bar.classList.add('indeterminate');
        track.setAttribute('aria-valuenow', '0');
      }
      const completed = bulk.items.filter((it) => it.status === 'done' || it.status === 'cancelled').length;
      const parts = [];
      if (item) {
        parts.push(`<span class="stat"><span class="stat-url" title="${esc(item.baseUrl)}">${esc(item.baseUrl)}</span></span>`);
      }
      parts.push(`<span class="stat working">Working <b>${item ? item.working : 0}</b></span>`);
      parts.push(`<span class="stat failed">Failed <b>${item ? item.failed : 0}</b></span>`);
      parts.push(`<span class="stat">Finished <b>${completed}</b> of <b>${bulk.total}</b></span>`);
      stats.innerHTML = parts.join('');
      return;
    }

    if (!scan.running) {
      block.classList.add('hidden');
      return;
    }
    block.classList.remove('hidden');

    labelEl.textContent = scan.cancelling ? 'Cancelling scan' : scan.wait ? waitText(scan.wait) : scan.progressLabel || 'Scanning';
    dot.classList.toggle('hidden', scan.cancelling);
    dot.classList.toggle('live', !scan.cancelling);

    if (scan.totalTasks > 0) {
      const done = Math.min(scan.done, scan.totalTasks);
      const ratio = scan.totalTasks > 0 ? done / scan.totalTasks : 0;
      countEl.textContent = `${done} of ${scan.totalTasks}`;
      bar.classList.remove('indeterminate');
      bar.style.transform = `scaleX(${ratio})`;
      track.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    } else {
      countEl.textContent = scan.modelsCount > 0 ? `${scan.modelsCount} models` : 'Contacting endpoint';
      bar.classList.add('indeterminate');
      track.setAttribute('aria-valuenow', '0');
    }

    const parts = [];
    if (scan.modelsCount > 0) parts.push(`<span class="stat">Models <b>${scan.modelsCount}</b></span>`);
    parts.push(`<span class="stat working">Working <b>${scan.working}</b></span>`);
    parts.push(`<span class="stat failed">Failed <b>${scan.failed}</b></span>`);
    if (scan.totalTasks > 0) {
      parts.push(`<span class="stat">${svgEl('info', 13)} Chat → Messages → Responses</span>`);
    }
    stats.innerHTML = parts.join('');
  }

  /* ---------------- Results table ---------------- */

  function statusBadge(result) {
    const meta = STATUS_META[result.status] || { label: result.label || result.status || 'Error', icon: 'alert' };
    return `<span class="status-badge st-${esc(result.status)}" title="${esc(meta.label)}">${svgEl(meta.icon, 13)}<span>${esc(meta.label)}</span></span>`;
  }

  const ENDPOINTS = ['chat', 'messages', 'responses'];
  const ENDPOINT_LABELS = { chat: 'Chat', messages: 'Messages', responses: 'Responses' };
  const WORKING_STATUSES = new Set(['working', 'responses_only', 'profile_only']);

  function isWorkingStatus(status) {
    return WORKING_STATUSES.has(status);
  }

  function endpointLabel(endpoint) {
    return ENDPOINT_LABELS[endpoint] || '';
  }

  function resultLabel(r) {
    if (!r) return '';
    return r.label || statusLabel(r.status);
  }

  function displayRowFromLegacy(parts) {
    const endpoints = { chat: null, messages: null, responses: null };
    let workingPart = null;
    for (const r of parts) {
      const ep = r.format === 'anthropic' ? 'messages' : 'chat';
      endpoints[ep] = { status: r.status, label: r.label || statusLabel(r.status), detail: r.detail || '', ttfb: r.ttfb, ms: r.ms, profile: null };
      if (isWorkingStatus(r.status) && !workingPart) workingPart = r;
    }
    const prio = ['rate_limited', 'no_access_group', 'quota', 'no_access', 'not_chat', 'not_found', 'timeout', 'network', 'error'];
    let pick = workingPart;
    if (!pick) {
      for (const st of prio) {
        pick = parts.find((r) => r.status === st) || null;
        if (pick) break;
      }
    }
    if (!pick) pick = parts[0];
    return {
      model: pick.model,
      displayName: (parts.find((r) => r.displayName) || {}).displayName || '',
      status: pick.status,
      label: pick.label || statusLabel(pick.status),
      endpoint: workingPart ? (workingPart.format === 'anthropic' ? 'messages' : 'chat') : null,
      profile: null,
      ttfb: pick.ttfb,
      ms: pick.ms,
      detail: pick.detail || '',
      endpoints
    };
  }

  // New results hold one row per model. Older saved results hold one row per model and format.
  function toDisplayRows(rawResults) {
    const rows = [];
    const legacy = new Map();
    for (const r of rawResults || []) {
      if (r && r.endpoints && typeof r.endpoints === 'object') {
        rows.push(r);
        continue;
      }
      let entry = legacy.get(r.model);
      if (!entry) {
        entry = { parts: [], index: rows.length };
        legacy.set(r.model, entry);
        rows.push(null);
      }
      entry.parts.push(r);
    }
    for (const entry of legacy.values()) rows[entry.index] = displayRowFromLegacy(entry.parts);
    return rows.filter(Boolean);
  }

  function sortComparator(sort) {
    const dir = sort.dir === 'desc' ? -1 : 1;
    return (a, b) => {
      let cmp = 0;
      if (sort.key === 'status') {
        cmp = String(resultLabel(a)).localeCompare(String(resultLabel(b)), 'en', { sensitivity: 'base' });
      } else if (sort.key === 'time' || sort.key === 'ttfb') {
        const av = Number.isFinite(a[sort.key]) ? a[sort.key] : -1;
        const bv = Number.isFinite(b[sort.key]) ? b[sort.key] : -1;
        cmp = av - bv;
      } else {
        cmp = String(a.model || '').localeCompare(String(b.model || ''), 'en', { sensitivity: 'base', numeric: true });
      }
      if (cmp === 0) cmp = String(a.model || '').localeCompare(String(b.model || ''), 'en', { sensitivity: 'base', numeric: true });
      return cmp * dir;
    };
  }

  function sortHeader(key, label, ui, extraClass = '') {
    const active = ui.sort.key === key;
    const icon = active ? `<span class="sort-icon">${svgEl(ui.sort.dir === 'asc' ? 'chevronDown' : 'chevronRight', 12)}</span>` : '';
    const arrow = active ? (ui.sort.dir === 'asc' ? 'ascending' : 'descending') : '';
    return `<th class="${extraClass}" aria-sort="${active ? (ui.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><button type="button" class="sort-btn ${active ? 'sorted' : ''}" data-sort="${key}" title="Sort by ${esc(label)}${arrow ? ' (' + arrow + ')' : ''}"><span>${esc(label)}</span>${icon || `<span class="sort-icon muted">${svgEl('sort', 12)}</span>`}</button></th>`;
  }

  function renderEmptyResults(container, data, opts) {
    const scan = data.scan;
    if (opts.context === 'live') {
      if (data.running) {
        container.innerHTML = `<div class="empty-state">
          <div class="empty-icon">${svgEl('scan', 18)}</div>
          <div>
            <p class="empty-title">Scanning the endpoint</p>
            <p class="empty-desc">The model list and test results appear here as they arrive. You can cancel at any time.</p>
          </div>
        </div>`;
        return;
      }
      if (scan && scan.cancelled) {
        container.innerHTML = `<div class="empty-state">
          <div class="empty-icon">${svgEl('x', 18)}</div>
          <div>
            <p class="empty-title">Scan cancelled</p>
            <p class="empty-desc">No model was tested before the scan stopped. Press Scan endpoint to try again.</p>
          </div>
        </div>`;
        return;
      }
      if (scan && scan.error) {
        container.innerHTML = `<div class="empty-state">
          <div class="empty-icon">${svgEl('alert', 18)}</div>
          <div>
            <p class="empty-title">No results for this scan</p>
            <p class="empty-desc">Read the message above, fix the URL, key or model list, then scan again.</p>
          </div>
        </div>`;
        return;
      }
      if (scan && (scan.detection || scan.totalTasks > 0 || scan.results.length > 0)) {
        container.innerHTML = `<div class="empty-state">
          <div class="empty-icon">${svgEl('search', 18)}</div>
          <div>
            <p class="empty-title">No models tested</p>
            <p class="empty-desc">The endpoint did not return any models to test. Paste model names in Advanced options and scan again.</p>
          </div>
        </div>`;
        return;
      }
      container.innerHTML = `<div class="empty-state">
        <div class="empty-icon">${svgEl('scan', 18)}</div>
        <div>
          <p class="empty-title">No scan run yet</p>
          <p class="empty-desc">Paste an API base URL and key, then press Scan endpoint. ModelScout detects the API format, lists the models and sends one tiny message to each one.</p>
          <ol class="empty-steps">
            <li>Paste the base URL and API key above.</li>
            <li>Press Scan endpoint. Results fill in live.</li>
            <li>Every scan is saved to History in your encrypted vault.</li>
          </ol>
        </div>
      </div>`;
      return;
    }
    if (opts.context === 'bulk') {
      if (data.itemStatus === 'pending') {
        container.innerHTML = `<div class="empty-state empty-inline">
          <div class="empty-icon">${svgEl('clock', 18)}</div>
          <div>
            <p class="empty-title">Waiting in the queue</p>
            <p class="empty-desc">This endpoint has not started yet. Its model results appear here when it starts.</p>
          </div>
        </div>`;
        return;
      }
      if (data.running) {
        container.innerHTML = `<div class="empty-state empty-inline">
          <div class="empty-icon">${svgEl('scan', 18)}</div>
          <div>
            <p class="empty-title">Testing this endpoint</p>
            <p class="empty-desc">Model results for this endpoint appear here as they arrive.</p>
          </div>
        </div>`;
        return;
      }
      container.innerHTML = `<div class="empty-state empty-inline">
        <div class="empty-icon">${svgEl('scan', 18)}</div>
        <div>
          <p class="empty-title">No model results for this endpoint</p>
          <p class="empty-desc">Read the message above, or select another endpoint in the table.</p>
        </div>
      </div>`;
      return;
    }
    container.innerHTML = `<div class="empty-state">
      <div class="empty-icon">${svgEl('history', 18)}</div>
      <div>
        <p class="empty-title">No model results in this scan</p>
        <p class="empty-desc">The scan stopped before any model was tested. Use Re-scan to load this endpoint into the scanner and try again.</p>
      </div>
    </div>`;
  }

  function renderResultsInto(container, data, ui, opts) {
    if (!container) return;
    const active = document.activeElement;
    const searchHadFocus = Boolean(
      active && active.matches && active.matches('[data-results-search]') && container.contains(active)
    );
    const selStart = searchHadFocus ? active.selectionStart : null;

    const rawResults = Array.isArray(data.results) ? data.results : [];

    if (rawResults.length === 0) {
      renderEmptyResults(container, data, opts);
      return;
    }

    // One row per model. Older saved scans hold one result per model and format; merge those.
    const results = toDisplayRows(rawResults);
    const statusCounts = {};
    let workingCount = 0;
    for (const r of results) {
      statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
      if (isWorkingStatus(r.status)) workingCount += 1;
    }
    const counts = { total: results.length, working: workingCount, failed: results.length - workingCount };

    // Filter.
    const q = (ui.search || '').trim().toLowerCase();
    const matchSearch = (r) =>
      String(r.model || '').toLowerCase().includes(q) ||
      String(r.displayName || '').toLowerCase().includes(q) ||
      String(r.detail || '').toLowerCase().includes(q) ||
      String(endpointLabel(r.endpoint) || '').toLowerCase().includes(q) ||
      String(r.profile || '').toLowerCase().includes(q);
    const filtered = results.filter((r) => {
      if (ui.filter === 'working' && !isWorkingStatus(r.status)) return false;
      if (ui.filter === 'failed' && isWorkingStatus(r.status)) return false;
      if (ui.filter.indexOf('status:') === 0 && r.status !== ui.filter.slice(7)) return false;
      if (!q) return true;
      return matchSearch(r);
    });
    filtered.sort(sortComparator(ui.sort));

    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (ui.page > pageCount) ui.page = pageCount;
    if (ui.page < 1) ui.page = 1;
    const start = (ui.page - 1) * PAGE_SIZE;
    const pageRows = filtered.slice(start, start + PAGE_SIZE);
    const hasWorking = results.some((r) => isWorkingStatus(r.status) && r.endpoint);
    const changedSet = opts.changedSet || null;
    const changedModels = opts.changedModels || null;

    // Filter chips.
    const chips = [];
    const chip = (value, label, count) => {
      const isActive = ui.filter === value;
      return `<button type="button" class="chip ${isActive ? 'active' : ''}" data-filter="${esc(value)}" aria-pressed="${isActive}">${esc(label)} <span class="chip-count">${count}</span></button>`;
    };
    chips.push(chip('all', 'All', counts.total));
    chips.push(chip('working', 'Working', counts.working));
    chips.push(chip('failed', 'Failed', counts.failed));
    const others = Object.keys(statusCounts).filter((s) => s !== 'working');
    for (const s of others) chips.push(chip('status:' + s, statusLabel(s), statusCounts[s]));
    if (ui.filter.indexOf('status:') === 0 && !statusCounts[ui.filter.slice(7)]) {
      chips.push(chip(ui.filter, statusLabel(ui.filter.slice(7)), 0));
    }

    // Breakdown chips.
    const order = ['working', 'responses_only', 'profile_only', 'no_access_group', 'no_access', 'not_found', 'rate_limited', 'quota', 'not_chat', 'error', 'timeout', 'network'];
    const breakdown = order
      .filter((s) => statusCounts[s])
      .map(
        (s) =>
          `<span class="breakdown-chip st-${esc(s)}"><span class="status-dot"></span>${esc(statusLabel(s))} <b>${statusCounts[s]}</b></span>`
      )
      .join('');

    let tableHtml;
    if (pageRows.length === 0) {
      tableHtml = `<div class="empty-state empty-inline">
        <div class="empty-icon">${svgEl('search', 18)}</div>
        <div>
          <p class="empty-title">No models match these filters</p>
          <p class="empty-desc">Clear the search or pick another filter to see more of the ${results.length} models.</p>
          <div class="empty-action"><button type="button" class="btn secondary sm" data-results-action="clear-filters">Clear filters</button></div>
        </div>
      </div>`;
    } else {
      const rowsHtml = pageRows
        .map((r) => {
          const changed =
            Boolean(changedSet && changedSet.has(r.model + '|' + (r.format || ''))) ||
            Boolean(changedModels && changedModels.has(r.model));
          const meta = STATUS_META[r.status] || { label: r.label || r.status || 'Error', icon: 'alert' };
          const label = r.label || meta.label;
          const working = isWorkingStatus(r.status);
          const iconName = working ? 'checkCircle' : meta.icon || 'alert';
          const eps = r.endpoints || {};
          const badges = ENDPOINTS.map((ep) => {
            const e = eps[ep];
            if (!e) return `<span class="ep-badge ep-none" title="${ENDPOINT_LABELS[ep]}: not tested">${ENDPOINT_LABELS[ep]}</span>`;
            const ok = isWorkingStatus(e.status);
            const eLabel = e.label || statusLabel(e.status);
            const title = `${ENDPOINT_LABELS[ep]}: ${ok ? (e.profile ? `Working with ${e.profile} profile` : eLabel) : eLabel}${e.detail ? ' — ' + e.detail : ''}`;
            return `<span class="ep-badge ${ok ? 'ep-ok' : 'ep-fail'}" title="${esc(title)}">${ENDPOINT_LABELS[ep]}</span>`;
          }).join('');
          const ccApp = r.endpoint === 'messages' ? 'Claude' : 'Codex';
          const ccFull = r.endpoint === 'messages' ? 'Claude Code' : r.endpoint === 'responses' ? 'Codex (Responses)' : 'Codex';
          const ccBtn =
            working && r.endpoint
              ? `<button type="button" class="cc-btn" data-results-action="ccswitch" data-model="${esc(r.model)}" data-format="${esc(r.endpoint)}" title="Add ${esc(r.model)} to CC Switch (${ccFull})" aria-label="Add ${esc(r.model)} to CC Switch (${ccFull})">${svgEl('plug', 12)}<span>${ccApp}</span></button>`
              : '';
          const modelTitle = r.displayName ? r.model + ' — ' + r.displayName : r.model;
          const detail = r.detail ? esc(r.detail) : '<span class="detail-muted">—</span>';
          return `<tr class="${changed ? 'changed' : ''}">
            <td class="cell-model"><div class="model-cell">${changed ? '<span class="changed-mark" title="Status changed since the compared scan"></span>' : ''}<span class="model-id" title="${esc(modelTitle)}">${esc(r.model)}</span></div></td>
            <td class="cell-status"><span class="status-badge st-${esc(r.status)}" title="${esc(label)}">${svgEl(iconName, 13)}<span>${esc(label)}</span></span></td>
            <td class="cell-endpoints"><div class="ep-badges">${badges}</div></td>
            <td class="cell-time">${Number.isFinite(r.ttfb) ? esc(r.ttfb) : '—'}</td>
            <td class="cell-time">${Number.isFinite(r.ms) ? esc(r.ms) : '—'}</td>
            <td class="cell-detail" title="${esc(r.detail || '')}">${detail}</td>
            ${hasWorking ? `<td class="cell-cc">${ccBtn}</td>` : ''}
          </tr>`;
        })
        .join('');
      const modelWord = (n) => `${n} model${n === 1 ? '' : 's'}`;
      const footText = filtered.length === results.length ? modelWord(results.length) : `${filtered.length} of ${modelWord(results.length)}`;
      tableHtml = `<div class="table-shell">
        <div class="table-scroll">
          <table class="results-table">
            <colgroup>
              <col class="col-model" /><col class="col-status" /><col class="col-endpoints" /><col class="col-ttfb" /><col class="col-time" /><col class="col-detail" />${hasWorking ? '<col class="col-cc" />' : ''}
            </colgroup>
            <thead>
              <tr>
                ${sortHeader('model', 'Model', ui)}
                ${sortHeader('status', 'Status', ui)}
                <th class="cell-endpoints"><div class="th-inner">Endpoint</div></th>
                ${sortHeader('ttfb', 'TTFB (ms)', ui, 'cell-time')}
                ${sortHeader('time', 'Time (ms)', ui, 'cell-time')}
                <th class="cell-detail-head"><div class="th-inner">Detail</div></th>
                ${hasWorking ? '<th class="cell-cc"><div class="th-inner">CC Switch</div></th>' : ''}
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div class="table-foot">
          <span>${footText}</span>
          <span class="pager">
            ${pageCount > 1 ? `<button type="button" class="icon-btn" data-page="prev" aria-label="Previous page" title="Previous page" ${ui.page <= 1 ? 'disabled' : ''}>${svgEl('chevronLeft', 15)}</button>` : ''}
            <span class="mono">Page ${ui.page} of ${pageCount}</span>
            ${pageCount > 1 ? `<button type="button" class="icon-btn" data-page="next" aria-label="Next page" title="Next page" ${ui.page >= pageCount ? 'disabled' : ''}>${svgEl('chevronRight', 15)}</button>` : ''}
          </span>
        </div>
      </div>`;
    }

    container.innerHTML = `<div class="results">
      <div class="results-summary">
        <div class="summary-metrics">
          <div class="metric"><span class="metric-label">Total</span><span class="metric-value">${counts.total}</span></div>
          <div class="metric working"><span class="metric-label">Working</span><span class="metric-value">${counts.working}</span></div>
          <div class="metric failed"><span class="metric-label">Failed</span><span class="metric-value">${counts.failed}</span></div>
        </div>
        <div class="breakdown">${breakdown}</div>
      </div>
      <div class="results-toolbar">
        <div class="search-wrap">
          ${svgEl('search', 15)}
          <input type="search" data-results-search placeholder="Search models or details" aria-label="Search results" value="${esc(ui.search)}" autocomplete="off" spellcheck="false" />
        </div>
        <div class="filter-chips" role="group" aria-label="Filter results">${chips.join('')}</div>
        <div class="toolbar-actions">
          <button type="button" class="btn ghost sm" data-results-action="copy-working" title="Copy all working model names, one per line">${svgEl('copy', 14)} Copy working</button>
          <button type="button" class="btn ghost sm" data-results-action="copy-csv" title="Copy the full table as CSV">Copy CSV</button>
          <button type="button" class="btn ghost sm" data-results-action="copy-json" title="Copy the full table as JSON">Copy JSON</button>
          <span class="toolbar-divider" aria-hidden="true"></span>
          <button type="button" class="btn ghost sm" data-results-action="export-csv" title="Save the table as a CSV file">${svgEl('download', 14)} Export CSV</button>
          <button type="button" class="btn ghost sm" data-results-action="export-json" title="Save the table as a JSON file">Export JSON</button>
        </div>
      </div>
      ${tableHtml}
    </div>`;

    if (searchHadFocus) {
      const input = container.querySelector('[data-results-search]');
      if (input) {
        input.focus();
        try {
          const pos = Math.min(selStart == null ? input.value.length : selStart, input.value.length);
          input.setSelectionRange(pos, pos);
        } catch (_) {
          // Ignore caret restore errors.
        }
      }
    }
  }

  function renderResultsLive() {
    const data = {
      results: state.scan.results,
      counts: computeCounts(state.scan.results),
      activeStyles: state.scan.activeStyles,
      modelsCount: state.scan.modelsCount,
      running: state.scan.running,
      scan: state.scan
    };
    renderResultsInto($('#results-area'), data, state.liveUI, { context: 'live', key: 'live' });
  }

  function getResultsData(context) {
    if (context === 'bulk') {
      const item = state.bulk.items[state.bulk.selectedIndex];
      if (!item) return null;
      return {
        results: item.results || [],
        counts: item.counts || computeCounts(item.results || []),
        activeStyles: item.activeStyles || [],
        modelsCount: (item.models || []).length,
        running: item.status === 'running'
      };
    }
    if (context === 'history') {
      const e = state.openScan;
      if (!e) return null;
      return {
        results: e.results || [],
        counts: e.counts || computeCounts(e.results || []),
        activeStyles: e.activeStyles || [],
        modelsCount: Array.isArray(e.models) ? e.models.length : 0
      };
    }
    return {
      results: state.scan.results,
      counts: computeCounts(state.scan.results),
      activeStyles: state.scan.activeStyles,
      modelsCount: state.scan.modelsCount,
      running: state.scan.running,
      scan: state.scan
    };
  }

  function renderResultsForContext(context) {
    if (context === 'bulk') {
      renderBulkDetail();
    } else if (context === 'history') {
      renderResultsInto($('#history-results'), getResultsData('history'), state.histUI, {
        context: 'history',
        key: 'history',
        changedSet: state.compare ? state.compare.changedSet : null,
        changedModels: state.compare ? state.compare.changedModels : null
      });
    } else {
      renderResultsLive();
    }
  }

  function slugHost(url) {
    try {
      const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : 'https://' + url);
      return u.hostname.replace(/[^a-z0-9.-]/gi, '') || 'scan';
    } catch (_) {
      return 'scan';
    }
  }

  function stampNow(ts) {
    const d = new Date(ts || Date.now());
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  }

  function getExportContext(context) {
    if (context === 'bulk') {
      const item = state.bulk.items[state.bulk.selectedIndex];
      if (!item) return null;
      const results = item.results || [];
      return {
        results,
        meta: {
          baseUrl: item.baseUrl,
          formats: item.activeStyles || [],
          counts: item.counts || computeCounts(results),
          scanDate: new Date().toISOString()
        },
        fileBase: `modelscout-${slugHost(item.baseUrl)}-${stampNow()}`
      };
    }
    if (context === 'history') {
      const e = state.openScan;
      if (!e) return null;
      const results = e.results || [];
      return {
        results,
        meta: {
          baseUrl: e.baseUrl,
          normalizedRoot: e.normalizedRoot,
          formats: e.activeStyles || [],
          counts: e.counts || computeCounts(results),
          scanDate: new Date(e.timestamp).toISOString()
        },
        fileBase: `modelscout-${slugHost(e.normalizedRoot || e.baseUrl)}-${stampNow(e.timestamp)}`
      };
    }
    const url = $('#base-url').value.trim();
    const results = state.scan.results;
    return {
      results,
      meta: {
        baseUrl: url,
        formats: state.scan.activeStyles,
        counts: computeCounts(results),
        scanDate: new Date().toISOString()
      },
      fileBase: `modelscout-${slugHost(url || 'scan')}-${stampNow()}`
    };
  }

  function csvEscape(value) {
    const s = String(value == null ? '' : value);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportEndpoint(r) {
    return r.endpoint || (r.format === 'anthropic' ? 'messages' : r.format === 'openai' ? 'chat' : '');
  }

  function resultsToCsv(results) {
    const header = ['Model', 'Status', 'TTFB (ms)', 'Time (ms)', 'Endpoint', 'Profile', 'Detail'];
    const lines = [header.join(',')];
    for (const r of results) {
      lines.push(
        [
          csvEscape(r.model),
          csvEscape(resultLabel(r)),
          csvEscape(Number.isFinite(r.ttfb) ? r.ttfb : ''),
          csvEscape(Number.isFinite(r.ms) ? r.ms : ''),
          csvEscape(exportEndpoint(r)),
          csvEscape(r.profile || ''),
          csvEscape(r.detail || '')
        ].join(',')
      );
    }
    return lines.join('\r\n') + '\r\n';
  }

  function resultsToJson(meta, results) {
    const payload = {
      exportedAt: new Date().toISOString(),
      ...meta,
      results: results.map((r) => ({
        model: r.model,
        displayName: r.displayName || undefined,
        endpoint: exportEndpoint(r) || undefined,
        profile: r.profile || undefined,
        status: r.status,
        statusLabel: resultLabel(r),
        ttfbMs: Number.isFinite(r.ttfb) ? r.ttfb : null,
        timeMs: Number.isFinite(r.ms) ? r.ms : null,
        detail: r.detail || '',
        endpoints: r.endpoints || undefined
      }))
    };
    return JSON.stringify(payload, null, 2) + '\n';
  }

  async function exportResults(context, format) {
    if (state.exporting) return;
    const ctx = getExportContext(context);
    if (!ctx || !ctx.results.length) {
      toast('There are no results to export.', 'error');
      return;
    }
    state.exporting = true;
    try {
      const content = format === 'json' ? resultsToJson(ctx.meta, ctx.results) : resultsToCsv(ctx.results);
      const res = await api.exportFile({ format, content, defaultName: ctx.fileBase });
      if (res && res.ok) {
        toast(`Exported ${format.toUpperCase()} to ${fileBaseName(res.path)}.`);
      } else if (res && !res.cancelled) {
        toast(res.error || 'Could not export the file.', 'error');
      }
    } finally {
      state.exporting = false;
    }
  }

  function getRowEndpoint(context) {
    if (context === 'bulk') {
      const item = state.bulk.items[state.bulk.selectedIndex];
      return item ? { baseUrl: item.baseUrl, apiKey: item.apiKey } : null;
    }
    if (context === 'history') {
      const e = state.openScan;
      return e ? { baseUrl: e.normalizedRoot || e.baseUrl, apiKey: e.apiKey } : null;
    }
    return {
      baseUrl: state.scan.baseUrl || $('#base-url').value.trim(),
      apiKey: state.scan.apiKey || $('#api-key').value.trim()
    };
  }

  async function handleResultsClick(e, context, ui, container) {
    const sortBtn = e.target.closest('[data-sort]');
    if (sortBtn && container.contains(sortBtn)) {
      const key = sortBtn.dataset.sort;
      if (['model', 'status', 'ttfb', 'time'].includes(key)) {
        if (ui.sort.key === key) ui.sort.dir = ui.sort.dir === 'asc' ? 'desc' : 'asc';
        else {
          ui.sort.key = key;
          ui.sort.dir = 'asc';
        }
        ui.page = 1;
        renderResultsForContext(context);
      }
      return;
    }
    const filterBtn = e.target.closest('[data-filter]');
    if (filterBtn && container.contains(filterBtn)) {
      ui.filter = filterBtn.dataset.filter;
      ui.page = 1;
      renderResultsForContext(context);
      return;
    }
    const pageBtn = e.target.closest('[data-page]');
    if (pageBtn && container.contains(pageBtn) && !pageBtn.disabled) {
      ui.page += pageBtn.dataset.page === 'next' ? 1 : -1;
      if (ui.page < 1) ui.page = 1;
      renderResultsForContext(context);
      return;
    }
    const actionBtn = e.target.closest('[data-results-action]');
    if (!actionBtn || !container.contains(actionBtn)) return;
    const action = actionBtn.dataset.resultsAction;
    if (action === 'clear-filters') {
      ui.filter = 'all';
      ui.search = '';
      ui.page = 1;
      renderResultsForContext(context);
      return;
    }
    if (action === 'ccswitch') {
      const endpoint = getRowEndpoint(context);
      const model = actionBtn.dataset.model || '';
      if (!endpoint || !endpoint.baseUrl || !endpoint.apiKey) {
        toast('The API key for this scan is not available.', 'error');
        return;
      }
      const res = await api.addToCcSwitch({
        baseUrl: endpoint.baseUrl,
        apiKey: endpoint.apiKey,
        model,
        format: actionBtn.dataset.format || 'openai'
      });
      if (res && res.ok) toast(`Opening CC Switch for ${model}…`);
      else toast((res && res.error) || 'Could not open CC Switch.', 'error');
      return;
    }
    const ctx = getExportContext(context);
    if (!ctx || !ctx.results.length) return;
    if (action === 'copy-working') {
      const names = [];
      const seen = new Set();
      for (const r of ctx.results) {
        if (isWorkingStatus(r.status) && !seen.has(r.model)) {
          seen.add(r.model);
          names.push(r.model);
        }
      }
      if (!names.length) {
        toast('No working models to copy.', 'error');
        return;
      }
      const ok = await copyText(names.join('\n'));
      toast(ok ? `Copied ${names.length} working model name${names.length === 1 ? '' : 's'}.` : 'Could not access the clipboard.', ok ? 'ok' : 'error');
    } else if (action === 'copy-csv') {
      const ok = await copyText(resultsToCsv(ctx.results));
      toast(ok ? 'Copied the table as CSV.' : 'Could not access the clipboard.', ok ? 'ok' : 'error');
    } else if (action === 'copy-json') {
      const ok = await copyText(resultsToJson(ctx.meta, ctx.results));
      toast(ok ? 'Copied the table as JSON.' : 'Could not access the clipboard.', ok ? 'ok' : 'error');
    } else if (action === 'export-csv') {
      await exportResults(context, 'csv');
    } else if (action === 'export-json') {
      await exportResults(context, 'json');
    }
  }

  /* ---------------- Bulk mode ---------------- */

  function parseBulkInput(text) {
    const lines = String(text || '').split(/\r?\n/);
    const entries = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i].trim();
      if (!raw || raw.startsWith('#')) continue;
      const parts = raw.split(/[\s,|;]+/).filter(Boolean);
      if (parts.length < 2) {
        return {
          error: `Line ${i + 1}: enter the URL and the API key. Example: https://api.example.com/v1 | sk-...`
        };
      }
      if (parts.length > 2) {
        return { error: `Line ${i + 1}: expected two values: the URL and the API key.` };
      }
      const baseUrl = parts[0];
      const apiKey = parts[1];
      const check = validateUrlInput(baseUrl);
      if (!check.ok) return { error: `Line ${i + 1}: ${check.error}` };
      if (!apiKey) return { error: `Line ${i + 1}: enter an API key.` };
      entries.push({ baseUrl, apiKey });
    }
    return { entries };
  }

  function updateBulkHint() {
    const hint = $('#bulk-hint');
    if (!hint) return;
    const text = $('#bulk-input').value;
    if (!text.trim()) {
      hint.textContent = BULK_HINT_DEFAULT;
      hint.classList.remove('error');
      return;
    }
    const parsed = parseBulkInput(text);
    if (parsed.error) {
      hint.textContent = parsed.error;
      hint.classList.add('error');
    } else {
      const n = parsed.entries.length;
      hint.textContent = `${n} endpoint${n === 1 ? '' : 's'} ready to test.`;
      hint.classList.remove('error');
    }
  }

  function showBulkError(message) {
    showError('#bulk-error', message);
    const input = $('#bulk-input');
    if (input) {
      input.classList.add('invalid');
      input.focus();
    }
  }

  function hideBulkError() {
    hideError('#bulk-error');
    const input = $('#bulk-input');
    if (input) input.classList.remove('invalid');
  }

  async function handleBulkSubmit() {
    if (state.bulk.running) return;
    hideBulkError();
    hideBanner();
    const parsed = parseBulkInput($('#bulk-input').value);
    if (parsed.error) {
      showBulkError(parsed.error);
      return;
    }
    if (!parsed.entries.length) {
      showBulkError('Add at least one line with an endpoint URL and an API key.');
      return;
    }
    if (parsed.entries.length > 100) {
      showBulkError('Test at most 100 endpoints at a time.');
      return;
    }

    const headerCheck = parseCustomHeaders($('#opt-headers') ? $('#opt-headers').value : '');
    if (!headerCheck.ok) {
      showBulkError(headerCheck.error);
      return;
    }
    const payload = {
      entries: parsed.entries.map((entry) => ({ baseUrl: entry.baseUrl, apiKey: entry.apiKey })),
      ...scanOptionsFromForm(),
      customHeaders: headerCheck.headers
    };

    resetBulkState();
    state.bulk.items = parsed.entries.map((entry, index) => makeBulkItem(index, entry));
    state.bulk.total = parsed.entries.length;
    state.bulk.running = true;
    state.bulk.error = null;

    updateScanButtons();
    renderProgress();
    renderBulkResults();

    const res = await api.startBulk(payload);
    if (!res || !res.ok) {
      state.bulk.running = false;
      state.bulk.error = (res && res.error && typeof res.error === 'string' ? res.error : 'Could not start the bulk scan.');
      showBulkError(state.bulk.error);
      updateScanButtons();
      renderProgress();
      renderBulkResults();
    }
  }

  function scheduleBulkRender() {
    if (state.bulkRenderTimer) return;
    state.bulkRenderTimer = setTimeout(() => {
      state.bulkRenderTimer = null;
      renderProgress();
      renderBulkResults();
    }, 90);
  }

  function bulkItemState(item) {
    if (item.status === 'pending') return { key: 'pending', label: 'Waiting', icon: 'clock' };
    if (item.status === 'skipped') return { key: 'cancelled', label: 'Not run', icon: 'minus' };
    if (item.status === 'running') return { key: 'running', label: 'Testing', icon: 'scan' };
    if (item.cancelled) return { key: 'cancelled', label: 'Cancelled', icon: 'x' };
    if (item.error) {
      const message = item.error.message || '';
      if (/rejected/i.test(message)) return { key: 'failed', label: 'Key rejected', icon: 'lock', title: message };
      if (/reach/i.test(message)) return { key: 'failed', label: 'Unreachable', icon: 'globe', title: message };
      if (/web page/i.test(message)) return { key: 'failed', label: 'Web page, not API', icon: 'alert', title: message };
      return { key: 'failed', label: 'Failed', icon: 'alert', title: message };
    }
    const counts = item.counts || { total: 0, working: 0, failed: 0 };
    if (!counts.total) return { key: 'none', label: 'No results', icon: 'minus' };
    if (counts.working === 0) return { key: 'none', label: '0 working', icon: 'minus' };
    if (counts.failed === 0) return { key: 'working', label: 'All working', icon: 'checkCircle' };
    return { key: 'partial', label: 'Partial', icon: 'hourglass' };
  }

  function handleBulkEvent(ev) {
    const bulk = state.bulk;
    const type = ev.type;

    if (type === 'bulk:start') {
      bulk.total = ev.total || bulk.total;
      renderBulkResults();
      return;
    }
    if (type === 'bulk:item-start') {
      const item = bulk.items[ev.index];
      if (item) {
        item.status = 'running';
        item.wait = null;
      }
      bulk.activeIndex = ev.index;
      scheduleBulkRender();
      renderProgress();
      return;
    }
    if (type === 'bulk:item') {
      const item = bulk.items[ev.index];
      if (!item) return;
      item.status = ev.cancelled ? 'cancelled' : 'done';
      item.detection = ev.detection || item.detection;
      item.activeStyles = ev.activeStyles || item.activeStyles;
      item.models = ev.models || item.models;
      item.results = ev.results || item.results;
      item.counts = ev.counts || computeCounts(item.results);
      item.working = item.counts.working;
      item.failed = item.counts.failed;
      item.totalTasks = item.results.length;
      item.done = item.results.length;
      item.error = ev.error || null;
      item.cancelled = Boolean(ev.cancelled);
      item.saved = Boolean(ev.saved);
      item.scanId = ev.scanId || null;
      item.baseUrl = ev.baseUrl || item.baseUrl;
      item.apiKey = ev.apiKey || item.apiKey;
      item.wait = null;
      bulk.activeIndex = -1;
      refreshHistory();
      scheduleBulkRender();
      renderProgress();
      return;
    }
    if (type === 'bulk:done') {
      if (state.bulkRenderTimer) {
        clearTimeout(state.bulkRenderTimer);
        state.bulkRenderTimer = null;
      }
      bulk.running = false;
      bulk.cancelling = false;
      bulk.cancelled = Boolean(ev.cancelled);
      bulk.activeIndex = -1;
      if (bulk.cancelled) {
        for (const it of bulk.items) {
          if (it.status === 'pending') it.status = 'skipped';
        }
      }
      const total = bulk.items.length;
      const finished = bulk.items.filter((it) => it.status === 'done' || it.status === 'cancelled').length;
      const savedCount = bulk.items.filter((it) => it.saved).length;
      if (bulk.cancelled) {
        showBanner(
          'info',
          `Bulk scan cancelled after ${finished} of ${total} endpoint${total === 1 ? '' : 's'}.`,
          savedCount ? `${savedCount} endpoint result${savedCount === 1 ? '' : 's'} saved to History.` : 'No results were saved.'
        );
      } else {
        toast(`Bulk scan finished. ${savedCount} of ${total} endpoint${total === 1 ? '' : 's'} saved to History.`);
      }
      if (bulk.selectedIndex < 0 || !bulk.items[bulk.selectedIndex]) {
        const first = bulk.items.findIndex((it) => it.results && it.results.length > 0);
        if (first >= 0) {
          bulk.selectedIndex = first;
          state.bulkUI = freshResultsUI();
        }
      }
      updateScanButtons();
      renderProgress();
      renderBulkResults();
      refreshHistory();
      return;
    }

    // Per-endpoint stream events: detect, models, result.
    const item = bulk.items[ev.itemIndex];
    if (!item) return;
    if (type === 'detect') {
      item.detection = ev.detection;
      item.activeStyles = Array.isArray(ev.activeStyles) ? ev.activeStyles : [];
    } else if (type === 'models') {
      item.models = ev.models || [];
      item.totalTasks = ev.totalTasks || 0;
      item.activeStyles = Array.isArray(ev.activeStyles) ? ev.activeStyles : item.activeStyles;
      item.done = 0;
      item.working = 0;
      item.failed = 0;
      item.results = [];
      item.counts = { total: 0, working: 0, failed: 0 };
      scheduleBulkRender();
    } else if (type === 'wait') {
      item.wait = {
        kind: ev.kind === 'rate_limit' ? 'rate_limit' : 'delay',
        endsAt: ev.endsAt || Date.now() + (ev.ms || 0),
        ms: ev.ms || 0,
        model: ev.model || '',
        endpoint: ev.endpoint || '',
        attempt: ev.attempt || 0,
        maxRetries: ev.maxRetries || 0,
        detail: ev.detail || ''
      };
      startWaitTicker();
    } else if (type === 'result') {
      if (!ev.result) return;
      item.wait = null;
      item.results.push(ev.result);
      item.done = ev.done || item.results.length;
      item.totalTasks = ev.total || item.totalTasks;
      if (isWorkingStatus(ev.result.status)) item.working += 1;
      else item.failed += 1;
      item.counts = { total: item.results.length, working: item.working, failed: item.failed };
      scheduleBulkRender();
    }
    renderProgress();
  }

  function renderBulkResults() {
    const container = $('#results-area');
    if (!container) return;
    const bulk = state.bulk;

    if (!bulk.items.length) {
      container.innerHTML = `<div class="empty-state">
        <div class="empty-icon">${svgEl('scan', 18)}</div>
        <div>
          <p class="empty-title">Bulk test endpoints and keys</p>
          <p class="empty-desc">Paste one endpoint per line in the form above: first the base URL, then the API key. ModelScout tests each endpoint in turn and saves every result to History.</p>
          <ol class="empty-steps">
            <li>Switch to Bulk test and paste your endpoint lines.</li>
            <li>Press Scan all endpoints. Each endpoint is detected, listed and tested.</li>
            <li>Select an endpoint to see every model result for it.</li>
          </ol>
        </div>
      </div>`;
      return;
    }

    const activeEl = document.activeElement;
    const oldDetail = $('#bulk-detail');
    const hadSearchFocus = Boolean(
      activeEl &&
        activeEl.matches &&
        activeEl.matches('[data-results-search]') &&
        oldDetail &&
        oldDetail.contains(activeEl)
    );
    const selStart = hadSearchFocus ? activeEl.selectionStart : null;

    const completed = bulk.items.filter((it) => it.status === 'done' || it.status === 'cancelled').length;
    const totalWorking = bulk.items.reduce((sum, it) => sum + ((it.counts && it.counts.working) || 0), 0);
    const totalFailed = bulk.items.reduce((sum, it) => sum + ((it.counts && it.counts.failed) || 0), 0);

    const rows = bulk.items
      .map((it, index) => {
        const info = bulkItemState(it);
        const selected = bulk.selectedIndex === index;
        const counts = it.counts || { total: 0, working: 0, failed: 0 };
        const live = it.status === 'running';
        const totalText = live && it.totalTasks > 0 ? `${it.done}/${it.totalTasks}` : String(counts.total);
        return `<tr class="bulk-row ${selected ? 'selected' : ''}" data-bulk-index="${index}">
          <td class="bulk-cell-endpoint">
            <span class="model-id mono" title="${esc(it.baseUrl)}">${esc(it.baseUrl)}</span>
            <span class="bulk-key mono">${esc(maskKey(it.apiKey))}</span>
          </td>
          <td><span class="bulk-state bs-${esc(info.key)}" title="${esc(info.title || '')}">${svgEl(info.icon, 13)}<span>${esc(info.label)}</span></span></td>
          <td class="cell-time">${counts.working}</td>
          <td class="cell-time">${counts.failed}</td>
          <td class="cell-time">${esc(totalText)}</td>
          <td class="bulk-cell-action"><button type="button" class="btn ghost sm" data-bulk-view="${index}" aria-pressed="${selected}">${selected ? 'Viewing' : 'View'}</button></td>
        </tr>`;
      })
      .join('');

    const summaryLine = bulk.running
      ? `Testing endpoint ${Math.min(bulk.activeIndex + 1, bulk.total)} of ${bulk.total} · ${completed} finished`
      : `${bulk.total} endpoint${bulk.total === 1 ? '' : 's'}${bulk.cancelled ? ' · cancelled' : ''}`;

    container.innerHTML = `<div class="results">
      <div class="results-summary">
        <div class="summary-metrics">
          <div class="metric"><span class="metric-label">Endpoints</span><span class="metric-value">${bulk.total}</span></div>
          <div class="metric"><span class="metric-label">Finished</span><span class="metric-value">${completed}</span></div>
          <div class="metric working"><span class="metric-label">Working models</span><span class="metric-value">${totalWorking}</span></div>
          <div class="metric failed"><span class="metric-label">Failed models</span><span class="metric-value">${totalFailed}</span></div>
        </div>
        <span class="bulk-progress-note">${esc(summaryLine)}</span>
      </div>
      <div class="table-shell">
        <div class="table-scroll">
          <table class="results-table bulk-table">
            <colgroup><col class="bcol-endpoint" /><col class="bcol-state" /><col class="bcol-num" /><col class="bcol-num" /><col class="bcol-num" /><col class="bcol-action" /></colgroup>
            <thead>
              <tr>
                <th><div class="th-inner">Endpoint and key</div></th>
                <th><div class="th-inner">State</div></th>
                <th class="cell-time"><div class="th-inner">Working</div></th>
                <th class="cell-time"><div class="th-inner">Failed</div></th>
                <th class="cell-time"><div class="th-inner">Total</div></th>
                <th><div class="th-inner"></div></th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
      <div id="bulk-detail"></div>
    </div>`;

    renderBulkDetail();

    if (hadSearchFocus) {
      const input = container.querySelector('#bulk-detail [data-results-search]');
      if (input) {
        input.focus();
        try {
          input.setSelectionRange(selStart, selStart);
        } catch (_) {
          // Ignore caret restore errors.
        }
      }
    }
  }

  function renderBulkDetail() {
    const holder = $('#bulk-detail');
    if (!holder) return;
    const bulk = state.bulk;
    const index = bulk.selectedIndex;
    const item = index >= 0 ? bulk.items[index] : null;
    if (!item) {
      holder.innerHTML = bulk.items.length
        ? `<p class="bulk-detail-hint">${svgEl('info', 14)} Select an endpoint above to see its model results.</p>`
        : '';
      return;
    }
    const info = bulkItemState(item);
    const formats = (item.activeStyles || [])
      .map((s) => `<span class="tag">${s === 'openai' ? 'OpenAI' : 'Anthropic'}</span>`)
      .join('');
    const errorNote = item.error
      ? `<p class="bulk-detail-note">${esc(item.error.message || '')}${item.error.detail ? ' ' + esc(item.error.detail) : ''}</p>`
      : '';
    holder.innerHTML = `<div class="bulk-detail-head">
        <div class="bulk-detail-title">
          <span class="eyebrow">Results for</span>
          <span class="mono">${esc(item.baseUrl)}</span>
          ${formats}
          ${item.error ? `<span class="tag warn" title="${esc(info.title || '')}">${esc(info.label)}</span>` : ''}
          ${item.cancelled ? '<span class="tag warn">Cancelled</span>' : ''}
        </div>
        ${errorNote}
      </div>
      <div id="bulk-detail-results" class="results-area"></div>`;

    const results = item.results || [];
    renderResultsInto(
      $('#bulk-detail-results'),
      {
        results,
        counts: item.counts || computeCounts(results),
        activeStyles: item.activeStyles || [],
        modelsCount: (item.models || []).length,
        running: item.status === 'running',
        itemStatus: item.status,
        scan: {
          running: item.status === 'running',
          detection: item.detection,
          totalTasks: item.totalTasks,
          results,
          cancelled: false,
          error: item.error
        }
      },
      state.bulkUI,
      { context: 'bulk', key: 'bulk' }
    );
  }

  function handleBulkClick(e) {
    const viewBtn = e.target.closest('[data-bulk-view]');
    const row = e.target.closest('[data-bulk-index]');
    if (viewBtn || (row && !e.target.closest('button, a, input'))) {
      const index = Number(viewBtn ? viewBtn.dataset.bulkView : row.dataset.bulkIndex);
      if (Number.isInteger(index) && state.bulk.items[index]) {
        if (state.bulk.selectedIndex !== index) {
          state.bulk.selectedIndex = index;
          state.bulkUI = freshResultsUI();
        }
        renderBulkResults();
      }
      return;
    }
    const detailResults = $('#bulk-detail-results');
    if (detailResults && detailResults.contains(e.target)) {
      handleResultsClick(e, 'bulk', state.bulkUI, detailResults);
    }
  }

  /* ---------------- Recent endpoints ---------------- */

  function renderRecent() {
    const list = $('#recent-list');
    if (!list) return;
    const seen = new Set();
    const items = [];
    for (const h of state.history) {
      const dedupe = (h.normalizedRoot || h.baseUrl) + '|' + h.apiKey;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      items.push(h);
      if (items.length >= 20) break;
    }
    if (!items.length) {
      list.innerHTML = '<p class="recent-empty">No recent endpoints yet. Run a scan and it will show up here.</p>';
      return;
    }
    list.innerHTML = items
      .map(
        (h) => `<button type="button" class="recent-item" data-recent="${esc(h.id)}" title="Fill the scanner with this endpoint">
          <span class="recent-url">${esc(h.baseUrl)}</span>
          <span class="recent-key key-mono">${esc(maskKey(h.apiKey))}</span>
          <span class="recent-meta">
            <span>${esc(fmtDate(h.timestamp))}</span><span class="sep">·</span>
            <span class="recent-working">${h.counts.working} / ${h.counts.total} working</span>
            ${h.cancelled ? '<span class="sep">·</span><span>partial</span>' : ''}
          </span>
        </button>`
      )
      .join('');
  }

  /* ---------------- History ---------------- */

  async function refreshHistory() {
    const res = await api.listHistory();
    if (!res || !res.ok) return;
    state.history = res.entries || [];
    renderHistoryCount();
    renderRecent();
    if (state.view === 'history') {
      if (state.openHistoryId && state.openScan) renderHistoryDetail();
      else renderHistory();
    }
  }

  function historyItemHtml(h) {
    const revealed = state.revealed.has(h.id);
    const hasOther = state.history.some((x) => x.id !== h.id && x.normalizedRoot === h.normalizedRoot);
    const formats = (h.activeStyles || [])
      .map((s) => `<span class="tag">${s === 'openai' ? 'OpenAI' : 'Anthropic'}</span>`)
      .join('');
    const counts = h.counts || { total: 0, working: 0, failed: 0 };
    return `<article class="history-item" data-id="${esc(h.id)}">
      <div class="history-top">
        <div class="history-info">
          <div class="history-url mono" title="${esc(h.baseUrl)}">${esc(h.baseUrl)}</div>
          <div class="history-meta">
            <span class="key-mono">${esc(revealed ? h.apiKey : maskKey(h.apiKey))}</span>
            <button type="button" class="meta-icon-btn" data-history-action="reveal-key" data-id="${esc(h.id)}" aria-label="${revealed ? 'Hide key' : 'Reveal key'}" title="${revealed ? 'Hide key' : 'Reveal key'}">${svgEl(revealed ? 'eyeOff' : 'eye', 14)}</button>
            <button type="button" class="meta-icon-btn" data-history-action="copy-key" data-id="${esc(h.id)}" aria-label="Copy key" title="Copy key">${svgEl('copy', 14)}</button>
            <span class="sep">·</span><span>${esc(fmtDate(h.timestamp))}</span>
            <span class="sep">·</span><span>${h.modelsCount || 0} model${h.modelsCount === 1 ? '' : 's'} found</span>
          </div>
        </div>
        <div class="history-counts">
          <span class="count-pill working">${counts.working} working</span>
          <span class="count-pill">${counts.failed} failed</span>
        </div>
      </div>
      <div class="history-footer">
        <div class="history-chips">
          ${formats || '<span class="tag">No format detected</span>'}
          ${h.cancelled ? '<span class="tag warn">Partial scan</span>' : ''}
        </div>
        <div class="history-actions">
          <button type="button" class="btn secondary sm" data-history-action="open" data-id="${esc(h.id)}">Open</button>
          <button type="button" class="btn ghost sm" data-history-action="rescan" data-id="${esc(h.id)}">${svgEl('refresh', 13)} Re-scan</button>
          <button type="button" class="btn ghost sm" data-history-action="compare" data-id="${esc(h.id)}" ${hasOther ? '' : 'disabled title="No other scan of this endpoint"'} >${svgEl('compare', 13)} Compare with latest</button>
          <button type="button" class="btn ghost sm" data-history-action="export-csv" data-id="${esc(h.id)}">${svgEl('download', 13)} CSV</button>
          <button type="button" class="btn ghost sm" data-history-action="export-json" data-id="${esc(h.id)}">JSON</button>
          <button type="button" class="btn ghost danger sm" data-history-action="delete" data-id="${esc(h.id)}">${svgEl('trash', 13)} Delete</button>
        </div>
      </div>
    </article>`;
  }

  function renderHistory() {
    const content = $('#history-content');
    if (!content) return;
    const clearBtn = $('#clear-history-btn');
    clearBtn.disabled = state.history.length === 0;
    if (state.openHistoryId && state.openScan) {
      renderHistoryDetail();
      return;
    }
    if (state.history.length === 0) {
      content.innerHTML = `<div class="empty-state">
        <div class="empty-icon">${svgEl('history', 18)}</div>
        <div>
          <p class="empty-title">No scans yet</p>
          <p class="empty-desc">No scans yet. Run your first scan and it will appear here.</p>
          <div class="empty-action"><button type="button" class="btn primary sm" data-history-action="go-scan">Go to Scan</button></div>
        </div>
      </div>`;
      return;
    }
    const q = state.historySearch.trim().toLowerCase();
    const items = state.history.filter(
      (h) =>
        !q ||
        String(h.baseUrl || '').toLowerCase().includes(q) ||
        String(h.normalizedRoot || '').toLowerCase().includes(q)
    );
    if (items.length === 0) {
      content.innerHTML = `<div class="empty-state">
        <div class="empty-icon">${svgEl('search', 18)}</div>
        <div>
          <p class="empty-title">No scans match that URL</p>
          <p class="empty-desc">Try a different part of the URL, or clear the search box.</p>
        </div>
      </div>`;
      return;
    }
    content.innerHTML = items.map(historyItemHtml).join('');
  }

  function compareHtml(cmp) {
    const otherDate = fmtDate(cmp.other.timestamp);
    if (!cmp.changes.length) {
      return `<div class="compare-box">
        <h3>Compared with the ${esc(otherDate)} scan</h3>
        <p>No model changed status between these two scans.</p>
      </div>`;
    }
    const shown = cmp.changes.slice(0, 12);
    const items = shown
      .map(
        (c) =>
          `<li><span class="cmp-model">${esc(c.model)}${c.format ? ` (${esc(c.format)})` : ''}</span><span class="compare-arrow">${esc(statusLabel(c.from))} → ${esc(statusLabel(c.to))}</span></li>`
      )
      .join('');
    const more = cmp.changes.length > shown.length ? `<li>+ ${cmp.changes.length - shown.length} more changed models</li>` : '';
    return `<div class="compare-box">
      <h3>${cmp.changes.length} model${cmp.changes.length === 1 ? '' : 's'} changed status since the ${esc(otherDate)} scan</h3>
      <ul class="compare-list">${items}${more}</ul>
    </div>`;
  }

  function renderHistoryDetail() {
    const content = $('#history-content');
    const clearBtn = $('#clear-history-btn');
    if (clearBtn) clearBtn.disabled = state.history.length === 0;
    const entry = state.openScan;
    if (!entry) {
      state.openHistoryId = null;
      renderHistory();
      return;
    }
    const revealed = state.revealed.has(entry.id);
    const hasOther = state.history.some((h) => h.id !== entry.id && h.normalizedRoot === entry.normalizedRoot);
    const formats = (entry.activeStyles || [])
      .map((s) => `<span class="tag">${s === 'openai' ? 'OpenAI' : 'Anthropic'}</span>`)
      .join('');
    const counts = entry.counts || computeCounts(entry.results || []);
    content.innerHTML = `<div class="history-detail-head">
      <button type="button" class="btn ghost sm back-btn" data-history-action="back">${svgEl('chevronLeft', 14)} Back to history</button>
      <div class="detail-title-row">
        <div class="history-info">
          <div class="detail-title">${esc(entry.baseUrl)}</div>
          <div class="detail-meta">
            <span class="key-mono">${esc(revealed ? entry.apiKey : maskKey(entry.apiKey))}</span>
            <button type="button" class="meta-icon-btn" data-history-action="reveal-key" data-id="${esc(entry.id)}" aria-label="${revealed ? 'Hide key' : 'Reveal key'}" title="${revealed ? 'Hide key' : 'Reveal key'}">${svgEl(revealed ? 'eyeOff' : 'eye', 14)}</button>
            <button type="button" class="meta-icon-btn" data-history-action="copy-key" data-id="${esc(entry.id)}" aria-label="Copy key" title="Copy key">${svgEl('copy', 14)}</button>
            <span class="sep">·</span><span>${esc(fmtDate(entry.timestamp))}</span>
            <span class="sep">·</span>
            <span class="count-pill working">${counts.working} working</span>
            <span class="count-pill">${counts.failed} failed</span>
            ${formats}
            ${entry.cancelled ? '<span class="tag warn">Partial scan</span>' : ''}
          </div>
        </div>
        <div class="detail-actions">
          <button type="button" class="btn secondary sm" data-history-action="rescan" data-id="${esc(entry.id)}">${svgEl('refresh', 14)} Re-scan</button>
          <button type="button" class="btn secondary sm" data-history-action="compare" data-id="${esc(entry.id)}" ${hasOther ? '' : 'disabled title="No other scan of this endpoint"'}>${svgEl('compare', 14)} Compare with latest</button>
          <button type="button" class="btn ghost sm" data-history-action="export-csv" data-id="${esc(entry.id)}">${svgEl('download', 14)} CSV</button>
          <button type="button" class="btn ghost sm" data-history-action="export-json" data-id="${esc(entry.id)}">JSON</button>
          <button type="button" class="btn ghost danger sm" data-history-action="delete" data-id="${esc(entry.id)}">${svgEl('trash', 14)} Delete</button>
        </div>
      </div>
    </div>
    ${state.compare ? compareHtml(state.compare) : ''}
    <div id="history-results" class="results-area"></div>`;
    renderResultsForContext('history');
  }

  function computeCompare(current, other) {
    const otherMap = new Map();
    for (const r of other.results || []) otherMap.set(r.model + '|' + (r.format || ''), r);
    const changes = [];
    const changedSet = new Set();
    const changedModels = new Set();
    for (const r of current.results || []) {
      const key = r.model + '|' + (r.format || '');
      const prev = otherMap.get(key);
      if (prev && prev.status !== r.status) {
        changes.push({ model: r.model, format: r.endpoint || r.format, from: prev.status, to: r.status });
        changedSet.add(key);
        changedModels.add(r.model);
      }
    }
    return { other, changes, changedSet, changedModels };
  }

  async function handleHistoryAction(action, id) {
    if (!action) return;
    if (action === 'go-scan') {
      setView('scan');
      return;
    }
    if (action === 'back') {
      state.openHistoryId = null;
      state.openScan = null;
      state.compare = null;
      renderHistory();
      return;
    }
    if (action === 'copy-key') {
      let key = null;
      if (state.openScan && state.openScan.id === id) key = state.openScan.apiKey;
      else {
        const h = state.history.find((x) => x.id === id);
        if (h) key = h.apiKey;
      }
      if (!key) return;
      const ok = await copyText(key);
      toast(ok ? 'API key copied.' : 'Could not access the clipboard.', ok ? 'ok' : 'error');
      return;
    }
    if (action === 'reveal-key') {
      if (state.revealed.has(id)) state.revealed.delete(id);
      else state.revealed.add(id);
      if (state.openHistoryId && state.openScan && state.openScan.id === id) renderHistoryDetail();
      else renderHistory();
      return;
    }
    if (action === 'open') {
      const res = await api.getHistory(id);
      if (!res.ok) {
        toast(res.error || 'This scan is no longer in history.', 'error');
        refreshHistory();
        return;
      }
      state.openHistoryId = id;
      state.openScan = res.entry;
      state.compare = null;
      state.histUI = freshResultsUI();
      renderHistory();
      const content = $('.content');
      if (content) content.scrollTop = 0;
      return;
    }
    if (action === 'rescan') {
      let baseUrl = null;
      let apiKey = null;
      if (state.openScan && state.openScan.id === id) {
        baseUrl = state.openScan.baseUrl;
        apiKey = state.openScan.apiKey;
      } else {
        const h = state.history.find((x) => x.id === id);
        if (h) {
          baseUrl = h.baseUrl;
          apiKey = h.apiKey;
        }
      }
      if (!baseUrl) return;
      fillForm(baseUrl, apiKey);
      setView('scan');
      toast('Endpoint loaded into the scanner. Press Scan endpoint to run it.');
      return;
    }
    if (action === 'compare') {
      let current = state.openScan && state.openScan.id === id ? state.openScan : null;
      if (!current) {
        const res = await api.getHistory(id);
        if (!res.ok) {
          toast(res.error || 'This scan is no longer in history.', 'error');
          refreshHistory();
          return;
        }
        current = res.entry;
      }
      const otherSummary = state.history.find((h) => h.id !== id && h.normalizedRoot === current.normalizedRoot);
      if (!otherSummary) {
        toast('No other scan of this endpoint exists to compare with.', 'error');
        return;
      }
      const otherRes = await api.getHistory(otherSummary.id);
      if (!otherRes.ok) {
        toast('Could not load the other scan.', 'error');
        return;
      }
      state.openHistoryId = id;
      state.openScan = current;
      state.histUI = freshResultsUI();
      state.compare = computeCompare(current, otherRes.entry);
      renderHistory();
      return;
    }
    if (action === 'export-csv' || action === 'export-json') {
      const format = action === 'export-csv' ? 'csv' : 'json';
      let entry = state.openScan && state.openScan.id === id ? state.openScan : null;
      if (!entry) {
        const res = await api.getHistory(id);
        if (!res.ok) {
          toast(res.error || 'This scan is no longer in history.', 'error');
          refreshHistory();
          return;
        }
        entry = res.entry;
      }
      const results = entry.results || [];
      if (!results.length) {
        toast('This scan has no results to export.', 'error');
        return;
      }
      const meta = {
        baseUrl: entry.baseUrl,
        normalizedRoot: entry.normalizedRoot,
        formats: entry.activeStyles || [],
        counts: entry.counts || computeCounts(results),
        scanDate: new Date(entry.timestamp).toISOString()
      };
      const content = format === 'json' ? resultsToJson(meta, results) : resultsToCsv(results);
      const res = await api.exportFile({
        format,
        content,
        defaultName: `modelscout-${slugHost(entry.normalizedRoot || entry.baseUrl)}-${stampNow(entry.timestamp)}`
      });
      if (res && res.ok) toast(`Exported ${format.toUpperCase()} to ${fileBaseName(res.path)}.`);
      else if (res && !res.cancelled) toast(res.error || 'Could not export the file.', 'error');
      return;
    }
    if (action === 'delete') {
      const h = state.history.find((x) => x.id === id);
      const label = h ? h.baseUrl : 'this scan';
      openModal({
        title: 'Delete this scan?',
        bodyHtml: `<p>This removes the scan of <span class="mono">${esc(label)}</span> and all its model results from history. Your password and other scans stay.</p>`,
        confirmLabel: 'Delete scan',
        danger: true,
        onConfirm: async () => {
          const res = await api.deleteHistory(id);
          if (!res.ok) {
            toast(res.error || 'Could not delete the scan.', 'error');
            return false;
          }
          if (state.openHistoryId === id) {
            state.openHistoryId = null;
            state.openScan = null;
            state.compare = null;
          }
          await refreshHistory();
          if (state.view === 'history') renderHistory();
          toast('Scan deleted.');
          return true;
        }
      });
    }
  }

  /* ---------------- Settings ---------------- */

  function syncThemeRadios() {
    const theme = state.settings ? state.settings.theme : 'system';
    $$('input[name="theme"]').forEach((r) => {
      r.checked = r.value === theme;
    });
  }

  function syncSettingsForm() {
    if (!state.settings) return;
    const s = state.settings;
    syncThemeRadios();
    $('#set-autolock').value = String(s.autoLock);
    $('#set-lock-min').checked = Boolean(s.lockOnMinimize);
    $('#set-timeout').value = s.timeout;
    $('#set-delay').value = s.delayMs;
    $('#set-wait429').value = s.wait429Sec;
    $('#set-retries').value = s.maxRetries429;
    $('#set-prompt').value = s.prompt;
    $('#set-profiles').value = JSON.stringify(s.profiles || [], null, 2);
    hideError('#profiles-error');
    hideError('#settings-error');
    $('#settings-saved').classList.add('hidden');
    hideError('#pw-error');
    $('#pw-success').classList.add('hidden');
    ['#pw-current', '#pw-new', '#pw-confirm'].forEach((sel) => {
      $(sel).value = '';
    });
  }

  function showSaved() {
    const note = $('#settings-saved');
    note.textContent = 'Saved';
    note.classList.remove('hidden');
    if (state.savedTimer) clearTimeout(state.savedTimer);
    state.savedTimer = setTimeout(() => note.classList.add('hidden'), 2400);
  }

  async function saveSettings(patch) {
    if (!state.settings) return { ok: false, error: 'Settings are not loaded.' };
    const res = await api.saveSettings({ ...state.settings, ...patch });
    if (res && res.ok) {
      state.settings = res.settings;
      return { ok: true };
    }
    return { ok: false, error: (res && res.error) || 'Could not save settings.' };
  }

  async function handleThemeChange(e) {
    const value = e.target.value;
    if (!state.settings || !['system', 'light', 'dark'].includes(value)) return;
    const previous = state.settings.theme;
    applyTheme(value);
    const res = await saveSettings({ theme: value });
    if (res.ok) showSaved();
    else {
      toast(res.error || 'Could not save settings.', 'error');
      applyTheme(previous);
      syncThemeRadios();
    }
  }

  async function handleSaveSettings() {
    hideError('#settings-error');
    hideError('#profiles-error');
    const timeout = Number($('#set-timeout').value);
    const delayMs = Number($('#set-delay').value);
    const wait429Sec = Number($('#set-wait429').value);
    const maxRetries429 = Number($('#set-retries').value);
    const prompt = $('#set-prompt').value.trim();
    const autoLock = Number($('#set-autolock').value);
    if (!Number.isFinite(timeout) || timeout < 3 || timeout > 300 || !Number.isInteger(timeout)) {
      showError('#settings-error', 'Timeout must be a whole number from 3 to 300 seconds.');
      $('#set-timeout').focus();
      return;
    }
    if (!Number.isFinite(delayMs) || delayMs < 0 || delayMs > 60000 || !Number.isInteger(delayMs)) {
      showError('#settings-error', 'The delay between models must be a whole number from 0 to 60000 ms.');
      $('#set-delay').focus();
      return;
    }
    if (!Number.isFinite(wait429Sec) || wait429Sec < 0 || wait429Sec > 600 || !Number.isInteger(wait429Sec)) {
      showError('#settings-error', 'The wait after HTTP 429 must be a whole number from 0 to 600 seconds.');
      $('#set-wait429').focus();
      return;
    }
    if (!Number.isFinite(maxRetries429) || maxRetries429 < 0 || maxRetries429 > 10 || !Number.isInteger(maxRetries429)) {
      showError('#settings-error', 'Max retries after 429 must be a whole number from 0 to 10.');
      $('#set-retries').focus();
      return;
    }
    if (!prompt) {
      showError('#settings-error', 'Enter a test prompt. "hi" works well.');
      $('#set-prompt').focus();
      return;
    }
    let profiles;
    try {
      profiles = JSON.parse($('#set-profiles').value);
    } catch (_) {
      showError('#profiles-error', 'The profiles JSON is not valid. Check brackets, quotes and commas.');
      $('#set-profiles').focus();
      return;
    }
    const old = { ...state.settings };
    const checkedTheme = $$('input[name="theme"]').find((r) => r.checked);
    const res = await saveSettings({
      theme: checkedTheme ? checkedTheme.value : old.theme,
      autoLock: [0, 5, 10, 30, 60].includes(autoLock) ? autoLock : old.autoLock,
      lockOnMinimize: $('#set-lock-min').checked,
      timeout,
      delayMs,
      wait429Sec,
      maxRetries429,
      prompt,
      profiles
    });
    if (!res.ok) {
      showError('#profiles-error', res.error || 'Could not save settings.');
      return;
    }
    const now = state.settings;
    applyTheme(now.theme);
    $('#set-profiles').value = JSON.stringify(now.profiles || [], null, 2);
    // Keep the scan form in sync when it still uses the old defaults.
    if (String($('#opt-timeout').value) === String(old.timeout)) $('#opt-timeout').value = now.timeout;
    if (String($('#opt-delay').value) === String(old.delayMs)) $('#opt-delay').value = now.delayMs;
    if (String($('#opt-wait429').value) === String(old.wait429Sec)) $('#opt-wait429').value = now.wait429Sec;
    if (String($('#opt-retries').value) === String(old.maxRetries429)) $('#opt-retries').value = now.maxRetries429;
    if ($('#opt-prompt').value === old.prompt) $('#opt-prompt').value = now.prompt;
    showSaved();
    toast('Settings saved.');
  }

  async function handleResetProfiles() {
    const res = await api.resetProfiles();
    if (!res || !res.ok) {
      showError('#profiles-error', (res && res.error) || 'Could not reset the profiles.');
      return;
    }
    state.settings = res.settings;
    hideError('#profiles-error');
    $('#set-profiles').value = JSON.stringify(state.settings.profiles || [], null, 2);
    toast('Client profiles reset to defaults.');
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    hideError('#pw-error');
    $('#pw-success').classList.add('hidden');
    const current = $('#pw-current').value;
    const next = $('#pw-new').value;
    const confirm = $('#pw-confirm').value;
    if (!current) {
      showError('#pw-error', 'Enter your current password.');
      $('#pw-current').focus();
      return;
    }
    if (next.length < 8) {
      showError('#pw-error', 'The new password must have at least 8 characters.');
      $('#pw-new').focus();
      return;
    }
    if (next !== confirm) {
      showError('#pw-error', 'The new passwords do not match.');
      $('#pw-confirm').focus();
      return;
    }
    const btn = $('#pw-submit');
    btn.disabled = true;
    btn.textContent = 'Changing…';
    const res = await api.changePassword(current, next);
    btn.disabled = false;
    btn.textContent = 'Change password';
    if (!res.ok) {
      showError('#pw-error', res.error || 'Could not change the password.');
      return;
    }
    $('#pw-current').value = '';
    $('#pw-new').value = '';
    $('#pw-confirm').value = '';
    const ok = $('#pw-success');
    ok.textContent = 'Password changed. The vault was re-encrypted with the new password.';
    ok.classList.remove('hidden');
    toast('Password changed.');
  }

  async function loadAppInfo() {
    try {
      const info = await api.appInfo();
      if (!info) return;
      $('#about-version').textContent = info.version || '—';
      $('#about-repo-url').textContent = info.repo || '';
    } catch (_) {
      // Ignore; the About block falls back to static text.
    }
  }

  /* ---------------- Bindings ---------------- */

  function bindEvents() {
    // Custom window controls.
    $('#win-min').addEventListener('click', () => api.windowMinimize());
    $('#win-max').addEventListener('click', async () => {
      const res = await api.windowToggleMaximize();
      if (res && res.ok) setMaximized(Boolean(res.maximized));
    });
    $('#win-close').addEventListener('click', () => api.windowClose());
    api.onWindowState((winState) => {
      if (winState) setMaximized(Boolean(winState.maximized));
    });
    api.getWindowState()
      .then((winState) => {
        if (winState) setMaximized(Boolean(winState.maximized));
      })
      .catch(() => {});

    // Auth.
    $('#create-form').addEventListener('submit', handleCreate);
    $('#create-password').addEventListener('input', () => {
      updateStrength();
      hideError('#create-error');
    });
    $('#create-confirm').addEventListener('input', () => hideError('#create-error'));
    $('#unlock-form').addEventListener('submit', handleUnlock);
    $('#unlock-password').addEventListener('input', () => hideError('#unlock-error'));
    $('#forgot-btn').addEventListener('click', openResetModal);

    // Navigation.
    $$('.nav-item[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.nav));
    });
    $('#lock-btn').addEventListener('click', async () => {
      await api.lockVault();
    });

    // Scan form.
    $('#scan-form').addEventListener('submit', handleScanSubmit);
    $('#cancel-btn').addEventListener('click', cancelScan);
    $('#base-url').addEventListener('input', () => {
      hideError('#base-url-error');
      $('#base-url').classList.remove('invalid');
    });
    $('#api-key').addEventListener('input', () => {
      hideError('#api-key-error');
      $('#api-key').classList.remove('invalid');
    });
    $('#toggle-key').addEventListener('click', () => {
      const input = $('#api-key');
      input.type = input.type === 'password' ? 'text' : 'password';
      updateKeyToggle();
    });
    $('#paste-key').addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          $('#api-key').value = text.trim();
          hideError('#api-key-error');
          $('#api-key').classList.remove('invalid');
          toast('Key pasted from the clipboard.');
        } else {
          toast('The clipboard is empty.', 'error');
        }
      } catch (_) {
        toast('Could not read the clipboard. Paste with Ctrl+V in the field.', 'error');
        $('#api-key').focus();
      }
    });

    // Recent endpoints.
    $('#recent-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-recent]');
      if (!btn) return;
      const id = btn.dataset.recent;
      const h = state.history.find((x) => x.id === id);
      if (!h) return;
      fillForm(h.baseUrl, h.apiKey);
      const content = $('.content');
      if (content) content.scrollTop = 0;
      toast('Endpoint loaded into the scanner. Press Scan endpoint to run it.');
      $('#scan-btn').focus();
    });

    // Scan mode switch.
    $$('input[name="scan-mode"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        if (state.scan.running || state.bulk.running) {
          applyScanMode();
          return;
        }
        state.mode = radio.value === 'bulk' ? 'bulk' : 'single';
        hideBanner();
        clearScanErrors();
        hideBulkError();
        applyScanMode();
      });
    });
    $('#bulk-input').addEventListener('input', () => {
      hideBulkError();
      updateBulkHint();
    });

    // Live results interactions (single and bulk modes).
    const liveContainer = $('#results-area');
    liveContainer.addEventListener('click', (e) => {
      if (state.mode === 'bulk') {
        handleBulkClick(e);
        return;
      }
      handleResultsClick(e, 'live', state.liveUI, liveContainer);
    });
    liveContainer.addEventListener('input', (e) => {
      if (!(e.target && e.target.matches('[data-results-search]'))) return;
      if (state.mode === 'bulk') {
        state.bulkUI.search = e.target.value;
        state.bulkUI.page = 1;
        renderBulkResults();
      } else {
        state.liveUI.search = e.target.value;
        state.liveUI.page = 1;
        renderResultsLive();
      }
    });

    // History search.
    $('#history-search').addEventListener('input', (e) => {
      state.historySearch = e.target.value;
      if (!state.openHistoryId) renderHistory();
    });
    $('#clear-history-btn').addEventListener('click', () => {
      if (state.history.length === 0) return;
      openModal({
        title: 'Delete all history?',
        bodyHtml:
          '<p>This permanently deletes every saved scan, including all stored API keys and model results. Your password and settings stay.</p>',
        confirmLabel: 'Delete all history',
        danger: true,
        onConfirm: async () => {
          const res = await api.clearHistory();
          if (!res.ok) {
            toast(res.error || 'Could not clear history.', 'error');
            return false;
          }
          state.history = [];
          state.openHistoryId = null;
          state.openScan = null;
          state.compare = null;
          state.revealed.clear();
          renderHistoryCount();
          renderRecent();
          renderHistory();
          toast('History deleted.');
          return true;
        }
      });
    });

    // History content (list actions + detail results).
    const historyContent = $('#history-content');
    historyContent.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-history-action]');
      if (actionBtn) {
        handleHistoryAction(actionBtn.dataset.historyAction, actionBtn.dataset.id);
        return;
      }
      const historyResults = $('#history-results');
      if (historyResults && historyResults.contains(e.target)) {
        handleResultsClick(e, 'history', state.histUI, historyResults);
      }
    });
    historyContent.addEventListener('input', (e) => {
      if (e.target && e.target.matches('[data-results-search]')) {
        state.histUI.search = e.target.value;
        state.histUI.page = 1;
        if (state.openScan) renderResultsForContext('history');
      }
    });

    // Settings.
    $$('input[name="theme"]').forEach((r) => r.addEventListener('change', handleThemeChange));
    $('#save-settings-btn').addEventListener('click', handleSaveSettings);
    $('#reset-profiles-btn').addEventListener('click', handleResetProfiles);
    $('#pw-form').addEventListener('submit', handleChangePassword);
    $('#reset-app-btn').addEventListener('click', openResetModal);
    $('#about-repo-btn').addEventListener('click', async () => {
      const res = await api.openRepository();
      if (res && res.ok === false) toast('Could not open the repository link.', 'error');
    });

    // Keyboard: Escape cancels an active scan when no dialog is open.
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (state.scan.running || state.bulk.running) && !document.querySelector('.modal-backdrop')) {
        cancelScan();
      }
    });

    // Activity ping for auto-lock.
    let lastPing = 0;
    const ping = () => {
      const now = Date.now();
      if (now - lastPing > 20000) {
        lastPing = now;
        api.touchActivity();
      }
    };
    ['pointerdown', 'keydown', 'pointermove', 'wheel'].forEach((ev) => {
      window.addEventListener(ev, ping, { passive: true });
    });

    // IPC events from the main process.
    api.onScanEvent(handleScanEvent);
    api.onLocked(handleLocked);

    // System theme changes while the app follows the system.
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      const onChange = () => {
        const current = state.settings ? state.settings.theme : 'system';
        if (current === 'system' || state.screen === 'auth') applyTheme(current);
      };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
    }
  }

  /* ---------------- Init ---------------- */

  async function init() {
    applyTheme('system');
    bindEvents();
    updateKeyToggle();
    updateStrength();
    const status = await api.vaultStatus();
    if (status && status.exists) {
      showAuth('unlock', { corrupt: Boolean(status.corrupt) });
    } else {
      showAuth('create');
    }
  }

  init();
})();
