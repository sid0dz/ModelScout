'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const { normalizeProfiles, defaultProfiles } = require('./profiles');

const scryptAsync = promisify(crypto.scrypt);

const SCRYPT_PARAMS = { name: 'scrypt', N: 32768, r: 8, p: 1, keyLen: 32 };
const SCRYPT_MAXMEM = 128 * 1024 * 1024;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 256;

function defaultData() {
  return {
    settings: {
      theme: 'system',
      autoLock: 10,
      lockOnMinimize: false,
      timeout: 30,
      delayMs: 1000,
      wait429Sec: 60,
      maxRetries429: 2,
      prompt: 'hi',
      allowInsecure: false,
      profiles: defaultProfiles()
    },
    history: []
  };
}

function normalizeData(data) {
  const base = defaultData();
  if (!data || typeof data !== 'object') return base;
  const s = data.settings && typeof data.settings === 'object' ? data.settings : {};
  const settings = { ...base.settings };
  if (['system', 'light', 'dark'].includes(s.theme)) settings.theme = s.theme;
  if ([5, 10, 30, 60, 0].includes(s.autoLock)) settings.autoLock = s.autoLock;
  if (typeof s.lockOnMinimize === 'boolean') settings.lockOnMinimize = s.lockOnMinimize;
  const t = Number(s.timeout);
  if (Number.isFinite(t) && t >= 3 && t <= 300) settings.timeout = Math.round(t);
  const d = Number(s.delayMs);
  if (Number.isFinite(d) && d >= 0 && d <= 60000) settings.delayMs = Math.round(d);
  const w = Number(s.wait429Sec);
  if (Number.isFinite(w) && w >= 0 && w <= 600) settings.wait429Sec = Math.round(w);
  const r = Number(s.maxRetries429);
  if (Number.isFinite(r) && r >= 0 && r <= 10) settings.maxRetries429 = Math.round(r);
  if (typeof s.prompt === 'string' && s.prompt.trim()) settings.prompt = s.prompt.trim().slice(0, 500);
  if (typeof s.allowInsecure === 'boolean') settings.allowInsecure = s.allowInsecure;
  const profiles = normalizeProfiles(s.profiles);
  settings.profiles = profiles.ok ? profiles.profiles : defaultProfiles();
  const history = Array.isArray(data.history) ? data.history.filter((h) => h && typeof h === 'object' && typeof h.id === 'string') : [];
  return { settings, history };
}

function deriveKey(password, salt, params) {
  return scryptAsync(Buffer.from(String(password), 'utf8'), salt, params.keyLen, {
    N: params.N,
    r: params.r,
    p: params.p,
    maxmem: SCRYPT_MAXMEM
  });
}

function validatePassword(password) {
  if (typeof password !== 'string') return 'Enter a password.';
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (password.length > MAX_PASSWORD) return `Use at most ${MAX_PASSWORD} characters.`;
  return null;
}

class Vault {
  constructor(vaultPath) {
    this.vaultPath = vaultPath;
    this.key = null;
    this.data = null;
    this.header = null;
  }

  get isUnlocked() {
    return this.key !== null && this.data !== null;
  }

  exists() {
    try {
      return fs.existsSync(this.vaultPath);
    } catch (_) {
      return false;
    }
  }

  async create(password, initialData) {
    const err = validatePassword(password);
    if (err) return { ok: false, error: err };
    if (this.exists()) return { ok: false, error: 'A vault already exists.' };
    const salt = crypto.randomBytes(16);
    const key = await deriveKey(password, salt, SCRYPT_PARAMS);
    this.key = key;
    this.header = { version: 1, kdf: { ...SCRYPT_PARAMS }, salt: salt.toString('base64') };
    this.data = normalizeData(initialData || defaultData());
    this.save();
    return { ok: true };
  }

  async unlock(password) {
    const err = validatePassword(password);
    if (err) return { ok: false, error: 'Wrong password' };
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(this.vaultPath, 'utf8'));
    } catch (_) {
      return { ok: false, error: 'The vault file cannot be read. It may be corrupted.', corrupt: true };
    }
    try {
      if (!parsed || parsed.version !== 1 || !parsed.kdf || !parsed.salt || !parsed.nonce || !parsed.tag || !parsed.data) {
        return { ok: false, error: 'The vault file cannot be read. It may be corrupted.', corrupt: true };
      }
      const kdf = parsed.kdf;
      if (kdf.name !== 'scrypt' || typeof kdf.N !== 'number' || typeof kdf.r !== 'number' || typeof kdf.p !== 'number') {
        return { ok: false, error: 'The vault file cannot be read. It may be corrupted.', corrupt: true };
      }
      const salt = Buffer.from(parsed.salt, 'base64');
      const key = await deriveKey(password, salt, { ...SCRYPT_PARAMS, ...kdf, keyLen: kdf.keyLen || 32 });
      const nonce = Buffer.from(parsed.nonce, 'base64');
      const tag = Buffer.from(parsed.tag, 'base64');
      const ciphertext = Buffer.from(parsed.data, 'base64');
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce);
      decipher.setAuthTag(tag);
      const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      const data = normalizeData(JSON.parse(plain.toString('utf8')));
      plain.fill(0);
      this.key = key;
      this.header = { version: 1, kdf: { ...kdf, name: 'scrypt', keyLen: kdf.keyLen || 32 }, salt: parsed.salt };
      this.data = data;
      return { ok: true, data };
    } catch (_) {
      return { ok: false, error: 'Wrong password' };
    }
  }

  encrypt(data) {
    const nonce = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, nonce);
    const plain = Buffer.from(JSON.stringify(data), 'utf8');
    const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
    const tag = cipher.getAuthTag();
    plain.fill(0);
    return {
      version: 1,
      kdf: this.header.kdf,
      salt: this.header.salt,
      nonce: nonce.toString('base64'),
      tag: tag.toString('base64'),
      data: ciphertext.toString('base64')
    };
  }

  writeAtomic(payload) {
    const dir = path.dirname(this.vaultPath);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = path.join(dir, `.modelscout-${crypto.randomBytes(8).toString('hex')}.tmp`);
    const fd = fs.openSync(tmp, 'w', 0o600);
    try {
      fs.writeSync(fd, payload);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(tmp, this.vaultPath);
  }

  save() {
    if (!this.isUnlocked) throw new Error('Vault is locked');
    const payload = this.encrypt(this.data);
    this.writeAtomic(JSON.stringify(payload));
  }

  lock() {
    if (this.key) {
      try {
        this.key.fill(0);
      } catch (_) {
        // Ignore zeroing errors.
      }
    }
    this.key = null;
    this.data = null;
    this.header = null;
  }

  async changePassword(currentPassword, newPassword) {
    const newErr = validatePassword(newPassword);
    if (newErr) return { ok: false, error: newErr };
    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(this.vaultPath, 'utf8'));
    } catch (_) {
      return { ok: false, error: 'The vault file cannot be read.', corrupt: true };
    }
    try {
      const salt = Buffer.from(parsed.salt, 'base64');
      const oldKey = await deriveKey(currentPassword, salt, { ...SCRYPT_PARAMS, ...parsed.kdf, keyLen: 32 });
      const nonce = Buffer.from(parsed.nonce, 'base64');
      const tag = Buffer.from(parsed.tag, 'base64');
      const ciphertext = Buffer.from(parsed.data, 'base64');
      const decipher = crypto.createDecipheriv('aes-256-gcm', oldKey, nonce);
      decipher.setAuthTag(tag);
      const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      oldKey.fill(0);
      plain.fill(0);
    } catch (_) {
      return { ok: false, error: 'Wrong password' };
    }
    const newSalt = crypto.randomBytes(16);
    const newKey = await deriveKey(newPassword, newSalt, SCRYPT_PARAMS);
    if (this.key) this.key.fill(0);
    this.key = newKey;
    this.header = { version: 1, kdf: { ...SCRYPT_PARAMS }, salt: newSalt.toString('base64') };
    this.save();
    return { ok: true };
  }

  reset() {
    this.lock();
    try {
      if (fs.existsSync(this.vaultPath)) {
        const size = Math.max(4096, fs.statSync(this.vaultPath).size);
        const fd = fs.openSync(this.vaultPath, 'r+');
        try {
          const chunk = crypto.randomBytes(4096);
          let written = 0;
          while (written < size) {
            const len = Math.min(chunk.length, size - written);
            fs.writeSync(fd, chunk, 0, len, written);
            written += len;
          }
          fs.fsyncSync(fd);
        } finally {
          fs.closeSync(fd);
        }
        fs.unlinkSync(this.vaultPath);
      }
    } catch (_) {
      try {
        fs.unlinkSync(this.vaultPath);
      } catch (__) {
        // Nothing left to delete.
      }
    }
    return { ok: true };
  }
}

module.exports = { Vault, defaultData, normalizeData, validatePassword, MIN_PASSWORD };
