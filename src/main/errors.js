'use strict';

const STATUS_LABELS = {
  working: 'Working',
  responses_only: 'Working (Responses only)',
  profile_only: 'Works only with client profile',
  no_access: 'No access',
  no_access_group: 'No access (endpoint not allowed for this key group)',
  not_found: 'Not found',
  rate_limited: 'Rate limited',
  quota: 'Quota/billing',
  not_chat: 'Not a chat model',
  error: 'Error',
  timeout: 'Timeout',
  network: 'Network'
};

const WORKING_STATUSES = new Set(['working', 'responses_only', 'profile_only']);

function isWorkingStatus(status) {
  return WORKING_STATUSES.has(status);
}

const NO_ACCESS_GROUP_RE = /key group|not allowed for this (key|token|api) group|(endpoint|api|route).{0,50}not (allowed|permitted|available).{0,50}(group|key)/i;
const CLIENT_RESTRICTED_RE = /claude code|codex|claude[-_ ]?cli|user[-_ ]?agent|client|channel\s*(restriction|not allowed|not supported|blocked|restricted)|restricted (client|channel)|only .{0,30}(claude|codex)|\bcli\b/i;

const QUOTA_RE = /insufficient[_ ]quota|quota exceeded|exceeded your current quota|insufficient (balance|credits?|funds|quota)|credit balance|billing|payment required|balance is (not enough|insufficient)|no available quota|额度|余额不足|欠费/i;
const NO_ACCESS_RE = /not allowed for this key|model.{0,40}(not allowed|no permission|access denied)|do not have access|permission denied|unauthorized|invalid api key|incorrect api key|invalid x-api-key|forbidden/i;
const NOT_FOUND_RE = /model.{0,40}(not found|does not exist|not exist|not available|unavailable)|unknown model|no such model/i;
const NOT_CHAT_RE = /not a chat model|not (a )?chat (model|completion)|not supported for (chat|messages)|does not support (chat|messages)|only supports? .{0,30}(embedding|image|audio|completions endpoint)|unsupported (endpoint|model type)|not available for chat|this model (is not|does not|doesn't) support|chat is not supported|model .{0,30} is not (a )?chat/i;
const NON_CHAT_MODEL_RE = /(^|[/_.:-])(text-embedding|embed|embedding|embeddings|bge|e5|gte|whisper|tts|dall-e|imagen|moderation|rerank|stable-diffusion|sdxl|flux|midjourney|speech|audio|transcribe|sora|veo|kling)([/_.:-]|$)/i;

function stripKeyLike(text, key) {
  let out = String(text == null ? '' : text);
  if (key) out = out.split(String(key)).join('[key]');
  out = out.replace(/sk-[A-Za-z0-9_-]{6,}/g, '[key]');
  out = out.replace(/sk-ant-[A-Za-z0-9_-]{6,}/g, '[key]');
  out = out.replace(/Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [key]');
  out = out.replace(/(x-api-key|api[_-]?key|authorization)["']?\s*[:=]\s*["']?[^\s"',}]{6,}/gi, '$1: [key]');
  return out;
}

function sanitizeDetail(text, key, max = 300) {
  let out = stripKeyLike(text, key).replace(/\s+/g, ' ').trim();
  if (out.length > max) out = out.slice(0, max - 1) + '…';
  return out;
}

function extractMessage(bodyText) {
  if (!bodyText) return '';
  const raw = String(bodyText).trim();
  if (!raw) return '';
  if (raw.startsWith('{') || raw.startsWith('[')) {
    try {
      const json = JSON.parse(raw);
      if (json && typeof json === 'object') {
        const err = json.error;
        if (typeof err === 'string') return err;
        if (err && typeof err === 'object') {
          if (typeof err.message === 'string') return err.message;
          if (typeof err.type === 'string') return err.type;
        }
        if (typeof json.message === 'string') return json.message;
        if (typeof json.detail === 'string') return json.detail;
        if (typeof json.msg === 'string') return json.msg;
      }
    } catch (_) {
      // Not JSON. Fall through to plain text.
    }
  }
  if (/^<!doctype|^<html/i.test(raw)) {
    return 'The server returned a web page, not API data. Check the URL.';
  }
  return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function isHtmlResponse(contentType, bodyText) {
  if (contentType && /text\/html|application\/xhtml/i.test(contentType)) return true;
  return /^\s*(<!doctype\s+html|<html[\s>])/i.test(String(bodyText || ''));
}

function isClientRestricted(text) {
  return CLIENT_RESTRICTED_RE.test(String(text || ''));
}

function mentionsResponsesEndpoint(text) {
  return /\/v1\/responses|\bresponses\s+(endpoint|api|route)\b/i.test(String(text || ''));
}

/**
 * Classify a non-successful HTTP response from a chat test request.
 * Returns { status, label, detail }.
 */
function classifyHttp({ httpStatus, bodyText, key, model }) {
  const message = extractMessage(bodyText);
  const detail = sanitizeDetail(message || `HTTP ${httpStatus}`, key);
  const result = (status) => ({ status, label: STATUS_LABELS[status], detail });

  if (QUOTA_RE.test(message)) return result('quota');
  if (NO_ACCESS_GROUP_RE.test(message)) return result('no_access_group');
  if (httpStatus === 401 || httpStatus === 403 || (NO_ACCESS_RE.test(message) && httpStatus !== 404)) {
    return result('no_access');
  }
  if (httpStatus === 429) return result('rate_limited');
  if (httpStatus === 404 || NOT_FOUND_RE.test(message)) return result('not_found');
  if (NOT_CHAT_RE.test(message)) return result('not_chat');
  if (model && NON_CHAT_MODEL_RE.test(model) && (httpStatus === 400 || httpStatus === 422 || httpStatus === 500)) {
    return result('not_chat');
  }
  if (NON_CHAT_MODEL_RE.test(message) && httpStatus >= 400 && httpStatus < 500) {
    return result('not_chat');
  }
  return result('error');
}

function describeFetchError(err) {
  const cause = err && err.cause ? err.cause : err;
  const code = (cause && (cause.code || cause.errno)) || '';
  return { code, message: (cause && cause.message) || (err && err.message) || 'Request failed' };
}

const TLS_CODES = new Set([
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'CERT_HAS_EXPIRED',
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'ERR_SSL_WRONG_VERSION_NUMBER',
  'ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE',
  'ERR_TLS_HANDSHAKE_TIMEOUT',
  'CERT_UNTRUSTED'
]);

/**
 * Classify a thrown fetch error (network, TLS, timeout, abort).
 */
function classifyError({ err, timedOut, timeoutMs, key, cancelled }) {
  if (timedOut) {
    return {
      status: 'timeout',
      label: STATUS_LABELS.timeout,
      detail: `No response within ${Math.round((timeoutMs || 0) / 1000)} s`
    };
  }
  const info = describeFetchError(err);
  const code = info.code || '';
  if (cancelled) {
    return { status: 'network', label: STATUS_LABELS.network, detail: 'Cancelled' };
  }
  if (TLS_CODES.has(code) || /certificate|self[- ]signed|tls/i.test(info.message)) {
    return {
      status: 'network',
      label: STATUS_LABELS.network,
      detail: sanitizeDetail(
        'TLS certificate check failed (self-signed or invalid certificate). Turn on "Allow insecure certificate" only if you trust this endpoint.',
        key
      )
    };
  }
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return { status: 'network', label: STATUS_LABELS.network, detail: 'Could not resolve the host name. Check the URL.' };
  }
  if (code === 'ECONNREFUSED') {
    return { status: 'network', label: STATUS_LABELS.network, detail: 'Connection refused. Check the URL and port.' };
  }
  if (code === 'ECONNRESET' || code === 'ETIMEDOUT' || code === 'UND_ERR_CONNECT_TIMEOUT' || code === 'UND_ERR_SOCKET') {
    return { status: 'network', label: STATUS_LABELS.network, detail: 'The connection was closed or timed out.' };
  }
  return {
    status: 'network',
    label: STATUS_LABELS.network,
    detail: sanitizeDetail(`Connection failed: ${info.message}`, key)
  };
}

module.exports = {
  STATUS_LABELS,
  isWorkingStatus,
  isHtmlResponse,
  extractMessage,
  sanitizeDetail,
  classifyHttp,
  classifyError,
  isClientRestricted,
  mentionsResponsesEndpoint
};
