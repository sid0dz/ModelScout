'use strict';

const { classifyError, isHtmlResponse, extractMessage, sanitizeDetail } = require('./errors');

/**
 * Normalize a user-supplied base URL.
 * - Trims whitespace, adds https:// when no scheme is present.
 * - Removes trailing slashes.
 * - Treats a trailing /v1 as the API root and does not add /v1 twice.
 * Returns { ok, siteRoot, entered, error }.
 */
function normalizeUrl(raw) {
  if (typeof raw !== 'string') return { ok: false, error: 'Enter a base URL.' };
  let input = raw.trim();
  if (!input) return { ok: false, error: 'Enter a base URL.' };
  if (input.length > 2048) return { ok: false, error: 'The URL is too long.' };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) input = 'https://' + input;

  let parsed;
  try {
    parsed = new URL(input);
  } catch (_) {
    return { ok: false, error: 'This is not a valid URL. Example: https://api.example.com/v1' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only http:// and https:// URLs are supported.' };
  }
  if (!parsed.hostname) return { ok: false, error: 'This is not a valid URL. Example: https://api.example.com/v1' };
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Remove the user name and password from the URL and put the key in the API key field.' };
  }

  let path = parsed.pathname.replace(/\/+$/, '');
  if (/\/v1$/i.test(path)) path = path.replace(/\/v1$/i, '');
  const siteRoot = `${parsed.origin}${path}`;
  return { ok: true, siteRoot, entered: raw.trim() };
}

function endpoints(siteRoot) {
  return {
    openaiModels: `${siteRoot}/v1/models`,
    openaiChat: `${siteRoot}/v1/chat/completions`,
    openaiResponses: `${siteRoot}/v1/responses`,
    anthropicModels: `${siteRoot}/v1/models?limit=1000`,
    anthropicMessages: `${siteRoot}/v1/messages`
  };
}

function styleHeaders(style, key) {
  if (style === 'anthropic') {
    return {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      accept: 'application/json'
    };
  }
  return {
    authorization: `Bearer ${key}`,
    accept: 'application/json'
  };
}

/**
 * Probe one API style with the models listing endpoint.
 * Returns { state: 'compatible'|'rejected'|'not_supported'|'unreachable', detail, models? }.
 */
async function probeStyle(style, siteRoot, key, timeoutMs) {
  const url = style === 'anthropic' ? endpoints(siteRoot).anthropicModels : endpoints(siteRoot).openaiModels;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, Math.max(1000, Math.min(timeoutMs, 15000)));

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: styleHeaders(style, key),
      signal: controller.signal,
      redirect: 'follow'
    });
    const text = await res.text();
    const contentType = res.headers.get('content-type') || '';

    if (res.status === 401 || res.status === 403) {
      return { state: 'rejected', detail: 'The endpoint is reachable, but it rejected this key.' };
    }
    if (res.status === 404) {
      return { state: 'not_supported', detail: 'The models endpoint was not found (HTTP 404).' };
    }
    if (res.status === 200) {
      if (isHtmlResponse(contentType, text)) {
        return { state: 'not_supported', detail: 'The server returned a web page, not API data. Check the URL.' };
      }
      try {
        const json = JSON.parse(text);
        if (json && Array.isArray(json.data)) {
          return { state: 'compatible', detail: 'The models endpoint returned a model list.' };
        }
        const msg = extractMessage(text);
        return { state: 'not_supported', detail: sanitizeDetail(msg || 'The response did not contain a model list.', key) };
      } catch (_) {
        return { state: 'not_supported', detail: 'The server returned a response that is not JSON. Check the URL.' };
      }
    }
    const msg = extractMessage(text);
    return {
      state: 'not_supported',
      detail: sanitizeDetail(msg || `Models endpoint returned HTTP ${res.status}.`, key)
    };
  } catch (err) {
    const info = classifyError({ err, timedOut, timeoutMs, key });
    return { state: 'unreachable', detail: info.detail };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Detect both styles in parallel (or only the overridden style).
 */
async function detectStyles(siteRoot, key, timeoutMs, override) {
  const styles = override === 'openai' || override === 'anthropic' ? [override] : ['openai', 'anthropic'];
  const jobs = styles.map(async (style) => [style, await probeStyle(style, siteRoot, key, timeoutMs)]);
  const pairs = await Promise.all(jobs);
  const out = {
    openai: { state: 'skipped', detail: 'Skipped because the format is set manually.' },
    anthropic: { state: 'skipped', detail: 'Skipped because the format is set manually.' }
  };
  for (const [style, result] of pairs) out[style] = { ...result, overridden: override !== 'auto' };
  return out;
}

module.exports = { normalizeUrl, endpoints, styleHeaders, probeStyle, detectStyles };
