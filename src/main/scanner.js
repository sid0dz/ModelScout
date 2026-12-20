'use strict';

const crypto = require('crypto');
const { endpoints, styleHeaders, detectStyles } = require('./detector');
const {
  STATUS_LABELS,
  classifyHttp,
  classifyError,
  isHtmlResponse,
  extractMessage,
  sanitizeDetail,
  isClientRestricted,
  mentionsResponsesEndpoint
} = require('./errors');

const ENDPOINT_ORDER = ['chat', 'messages', 'responses'];
const ENDPOINT_DISPLAY = { chat: 'Chat', messages: 'Messages', responses: 'Responses' };

function makeTimeoutSignal(ms, session) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, ms);
  const onCancel = () => controller.abort();
  if (session) session.controllers.add(controller);
  if (session && session.aborted) controller.abort();
  if (session) session.cancelListeners.add(onCancel);
  return {
    signal: controller.signal,
    wasTimedOut: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      if (session) {
        session.controllers.delete(controller);
        session.cancelListeners.delete(onCancel);
      }
    }
  };
}

/** Wait that ends at once when the scan is cancelled. Returns true when cancelled. */
function sleep(ms, session) {
  return new Promise((resolve) => {
    if (session && session.aborted) return resolve(true);
    let done = false;
    const finish = (cancelled) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (session) session.cancelListeners.delete(onAbort);
      resolve(Boolean(cancelled));
    };
    const onAbort = () => finish(true);
    const timer = setTimeout(() => finish(false), Math.max(0, ms));
    if (session) session.cancelListeners.add(onAbort);
  });
}

function mapOpenAiModel(m) {
  if (!m || typeof m.id !== 'string') return null;
  const out = { id: m.id };
  if (typeof m.display_name === 'string' && m.display_name) out.displayName = m.display_name;
  else if (typeof m.name === 'string' && m.name && m.name !== m.id) out.displayName = m.name;
  if (typeof m.owned_by === 'string' && m.owned_by) out.owner = m.owned_by;
  else if (typeof m.owner === 'string' && m.owner) out.owner = m.owner;
  if (typeof m.created === 'number' && Number.isFinite(m.created)) out.created = m.created;
  return out;
}

function mapAnthropicModel(m) {
  if (!m || typeof m.id !== 'string') return null;
  const out = { id: m.id };
  if (typeof m.display_name === 'string' && m.display_name) out.displayName = m.display_name;
  else if (typeof m.displayName === 'string' && m.displayName) out.displayName = m.displayName;
  if (typeof m.owned_by === 'string' && m.owned_by) out.owner = m.owned_by;
  else if (typeof m.owner === 'string' && m.owner) out.owner = m.owner;
  if (typeof m.created_at === 'string' && m.created_at) out.created = m.created_at;
  return out;
}

async function listOpenAiModels(siteRoot, key, timeoutMs, session) {
  const t = makeTimeoutSignal(timeoutMs, session);
  try {
    const res = await fetch(endpoints(siteRoot).openaiModels, {
      method: 'GET',
      headers: styleHeaders('openai', key),
      signal: t.signal,
      redirect: 'follow'
    });
    const text = await res.text();
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      const info = classifyHttp({ httpStatus: res.status, bodyText: text, key });
      throw Object.assign(new Error(info.detail), { scanStatus: info.status, detail: info.detail });
    }
    if (isHtmlResponse(contentType, text)) {
      throw Object.assign(new Error('The server returned a web page, not API data. Check the URL.'), {
        detail: 'The server returned a web page, not API data. Check the URL.'
      });
    }
    let json;
    try {
      json = JSON.parse(text);
    } catch (_) {
      throw Object.assign(new Error('The server returned a response that is not JSON.'), {
        detail: 'The server returned a response that is not JSON.'
      });
    }
    const data = json && Array.isArray(json.data) ? json.data : null;
    if (!data) {
      throw Object.assign(new Error('The response did not contain a model list.'), {
        detail: sanitizeDetail(extractMessage(text) || 'The response did not contain a model list.', key)
      });
    }
    return data.map(mapOpenAiModel).filter(Boolean);
  } finally {
    t.cleanup();
  }
}

async function listAnthropicModels(siteRoot, key, timeoutMs, session) {
  const collected = new Map();
  let afterId = null;
  for (let page = 0; page < 50; page++) {
    if (session && session.aborted) break;
    const base = endpoints(siteRoot).anthropicModels;
    const url = afterId ? `${base}&after_id=${encodeURIComponent(afterId)}` : base;
    const t = makeTimeoutSignal(timeoutMs, session);
    let json;
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: styleHeaders('anthropic', key),
        signal: t.signal,
        redirect: 'follow'
      });
      const text = await res.text();
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok) {
        const info = classifyHttp({ httpStatus: res.status, bodyText: text, key });
        throw Object.assign(new Error(info.detail), { scanStatus: info.status, detail: info.detail });
      }
      if (isHtmlResponse(contentType, text)) {
        throw Object.assign(new Error('The server returned a web page, not API data. Check the URL.'), {
          detail: 'The server returned a web page, not API data. Check the URL.'
        });
      }
      try {
        json = JSON.parse(text);
      } catch (_) {
        throw Object.assign(new Error('The server returned a response that is not JSON.'), {
          detail: 'The server returned a response that is not JSON.'
        });
      }
    } finally {
      t.cleanup();
    }
    const data = json && Array.isArray(json.data) ? json.data : null;
    if (!data) {
      throw Object.assign(new Error('The response did not contain a model list.'), {
        detail: sanitizeDetail(extractMessage(JSON.stringify(json || {})) || 'The response did not contain a model list.', key)
      });
    }
    let lastId = null;
    for (const raw of data) {
      const m = mapAnthropicModel(raw);
      if (m) {
        collected.set(m.id, m);
        lastId = m.id;
      }
    }
    if (json.has_more === true && lastId && lastId !== afterId) {
      afterId = lastId;
    } else {
      break;
    }
  }
  return Array.from(collected.values());
}

function isJsonObject(text) {
  try {
    const json = JSON.parse(text);
    return json && typeof json === 'object' && !Array.isArray(json) ? json : null;
  } catch (_) {
    return null;
  }
}

/* ---------------- Request building ---------------- */

function substituteString(value, prompt, uuid) {
  return String(value).split('{prompt}').join(prompt).split('{uuid}').join(uuid);
}

function substituteValue(value, prompt, uuid) {
  if (typeof value === 'string') return substituteString(value, prompt, uuid);
  if (Array.isArray(value)) return value.map((v) => substituteValue(v, prompt, uuid));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = substituteValue(v, prompt, uuid);
    return out;
  }
  return value;
}

function buildRequest({ style, siteRoot, key, model, prompt, profile, customHeaders, useMaxCompletion, uuid }) {
  const ep = endpoints(siteRoot);
  let url;
  const headers = new Headers();
  let body;
  let baseHeaders;
  if (style === 'messages') {
    url = ep.anthropicMessages;
    baseHeaders = styleHeaders('anthropic', key);
    body = { model, max_tokens: 5, messages: [{ role: 'user', content: prompt }] };
  } else if (style === 'responses') {
    url = ep.openaiResponses;
    baseHeaders = styleHeaders('openai', key);
    body = { model, input: prompt, max_output_tokens: 16 };
  } else {
    url = ep.openaiChat;
    baseHeaders = styleHeaders('openai', key);
    body = {
      model,
      ...(useMaxCompletion ? { max_completion_tokens: 5 } : { max_tokens: 5 }),
      messages: [{ role: 'user', content: prompt }]
    };
  }
  for (const [name, value] of Object.entries(baseHeaders)) headers.set(name, value);
  headers.set('content-type', 'application/json');
  // One-off custom headers from Advanced options.
  for (const h of Array.isArray(customHeaders) ? customHeaders : []) {
    if (!h || typeof h.name !== 'string' || !h.name) continue;
    headers.set(h.name, typeof h.value === 'string' ? h.value : '');
  }
  let profileName = null;
  if (profile && profile.endpoint === style) {
    profileName = profile.name;
    for (const [name, value] of Object.entries(profile.headers || {})) {
      headers.set(name, substituteString(value, prompt, uuid));
    }
    for (const [k, v] of Object.entries(profile.body || {})) {
      body[k] = substituteValue(v, prompt, uuid);
    }
  }
  return { url, headers, body, profileName };
}

/**
 * One HTTP request. Reads the body and measures TTFB (time to first body byte).
 * For SSE responses, reads until the first valid event, then cancels the stream.
 */
async function requestOnce(opts) {
  const { style, siteRoot, key, model, prompt, timeoutMs, session, profile, customHeaders, useMaxCompletion, uuid } = opts;
  const req = buildRequest({ style, siteRoot, key, model, prompt, profile, customHeaders, useMaxCompletion, uuid });
  const t = makeTimeoutSignal(timeoutMs, session);
  const started = performance.now();
  try {
    const res = await fetch(req.url, {
      method: 'POST',
      headers: req.headers,
      body: JSON.stringify(req.body),
      signal: t.signal,
      redirect: 'follow'
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const isSse = res.ok && /text\/event-stream/i.test(contentType);
    let ttfb = null;
    let text = '';
    let streamValid = false;
    let streamError = '';
    let stopped = false;
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sseBuf = '';
      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          if (ttfb === null) ttfb = performance.now() - started;
          const piece = decoder.decode(chunk.value, { stream: true });
          if (isSse) {
            sseBuf += piece;
            let idx;
            while ((idx = sseBuf.indexOf('\n')) >= 0) {
              const line = sseBuf.slice(0, idx).replace(/\r$/, '');
              sseBuf = sseBuf.slice(idx + 1);
              const trimmed = line.trim();
              if (!trimmed.startsWith('data:')) continue;
              const payload = trimmed.slice(5).trim();
              if (!payload) continue;
              if (payload === '[DONE]') {
                streamValid = true;
                break;
              }
              let json = null;
              try {
                json = JSON.parse(payload);
              } catch (_) {
                json = null;
              }
              if (json && typeof json === 'object') {
                if (json.error) {
                  streamError = extractMessage(payload) || 'Stream error';
                  break;
                }
                streamValid = true;
                break;
              }
            }
            if (streamValid || streamError) {
              stopped = true;
              break;
            }
          } else {
            text += piece;
          }
        }
      } catch (err) {
        if (!(t.wasTimedOut() || (session && session.aborted))) throw err;
      }
      if (stopped) {
        try {
          await reader.cancel();
        } catch (_) {
          // The stream is already closed.
        }
      } else if (isSse) {
        const trimmed = sseBuf.trim();
        if (!streamValid && !streamError && trimmed.startsWith('data:')) {
          const payload = trimmed.slice(5).trim();
          if (payload === '[DONE]') streamValid = true;
          else {
            try {
              const json = JSON.parse(payload);
              if (json && json.error) streamError = extractMessage(payload) || 'Stream error';
              else if (json && typeof json === 'object') streamValid = true;
            } catch (_) {
              // Ignore a partial last line.
            }
          }
        }
      }
    } else {
      text = await res.text();
    }
    const ms = Math.round(performance.now() - started);
    if (ttfb === null) ttfb = ms;
    return {
      res,
      text,
      sse: isSse,
      streamValid,
      streamError,
      ms,
      ttfb: Math.round(ttfb),
      timedOut: t.wasTimedOut(),
      abortedByCancel: Boolean(session && session.aborted)
    };
  } catch (err) {
    return {
      error: err,
      ms: Math.round(performance.now() - started),
      ttfb: null,
      timedOut: t.wasTimedOut(),
      abortedByCancel: Boolean(session && session.aborted)
    };
  } finally {
    t.cleanup();
  }
}

function looksLikeSuccess(style, json) {
  if (style === 'messages') {
    return Array.isArray(json.content) || json.type === 'message' || Array.isArray(json.choices);
  }
  if (style === 'responses') {
    return (
      typeof json.output_text === 'string' ||
      Array.isArray(json.output) ||
      json.object === 'response' ||
      Array.isArray(json.content) ||
      Array.isArray(json.choices)
    );
  }
  return Array.isArray(json.choices) || Array.isArray(json.content) || typeof json.output_text === 'string';
}

function withHttpPrefix(status, detail) {
  return detail && !/^HTTP \d{3}/.test(detail) ? `HTTP ${status}: ${detail}` : detail || `HTTP ${status}`;
}

/**
 * Test one endpoint style once (with 429 retries and the chat max_tokens retry).
 * Returns a per-endpoint result object, or null when the scan is cancelled.
 */
async function testEndpoint(opts) {
  const { style, key, model, timeoutMs, session, wait429Ms, maxRetries429, onWait } = opts;
  let useMaxCompletion = false;
  let retries = 0;

  while (true) {
    if (session && session.aborted) return null;
    const out = await requestOnce({ ...opts, useMaxCompletion });
    if (out.abortedByCancel || (session && session.aborted && out.error)) return null;
    if (out.error) {
      const info = classifyError({ err: out.error, timedOut: out.timedOut, timeoutMs, key, cancelled: false });
      return { status: info.status, label: info.label, detail: info.detail, ms: out.ms, ttfb: null };
    }

    const { res, text, ms, ttfb } = out;

    if (res.status === 429) {
      if (retries < maxRetries429) {
        retries += 1;
        if (typeof onWait === 'function') {
          onWait({
            kind: 'rate_limit',
            ms: wait429Ms,
            model,
            endpoint: style,
            attempt: retries,
            maxRetries: maxRetries429,
            detail: `HTTP 429 on ${ENDPOINT_DISPLAY[style]} (retry ${retries} of ${maxRetries429})`
          });
        }
        const cancelled = await sleep(wait429Ms, session);
        if (cancelled || (session && session.aborted)) return null;
        continue;
      }
      const info = classifyHttp({ httpStatus: 429, bodyText: text, key, model });
      return {
        status: 'rate_limited',
        label: STATUS_LABELS.rate_limited,
        detail: sanitizeDetail(withHttpPrefix(429, info.detail), key),
        ms,
        ttfb
      };
    }

    if (res.status === 400 && style === 'chat' && !useMaxCompletion) {
      if (/max_tokens/i.test(text) && /max_completion_tokens|unsupported|not supported|unknown|invalid/i.test(text)) {
        useMaxCompletion = true;
        continue;
      }
    }

    const contentType = res.headers.get('content-type') || '';

    if (res.ok) {
      if (out.sse) {
        if (out.streamValid) {
          return { status: 'working', label: STATUS_LABELS.working, detail: '', ms, ttfb };
        }
        return {
          status: 'error',
          label: STATUS_LABELS.error,
          detail: sanitizeDetail(out.streamError || 'The stream ended without a valid event.', key),
          ms,
          ttfb
        };
      }
      if (isHtmlResponse(contentType, text)) {
        return {
          status: 'error',
          label: STATUS_LABELS.error,
          detail: 'The server returned a web page, not API data. Check the URL.',
          ms,
          ttfb
        };
      }
      const json = isJsonObject(text);
      if (!json) {
        return {
          status: 'error',
          label: STATUS_LABELS.error,
          detail: 'Malformed response: the server did not return a JSON object.',
          ms,
          ttfb
        };
      }
      if (json.error) {
        const info = classifyHttp({ httpStatus: res.status, bodyText: text, key, model });
        return { status: info.status, label: info.label, detail: info.detail, ms, ttfb };
      }
      if (!looksLikeSuccess(style, json)) {
        const info = classifyHttp({ httpStatus: 400, bodyText: text, key, model });
        return {
          status: info.status === 'error' ? 'error' : info.status,
          label: info.label,
          ms,
          ttfb,
          detail: sanitizeDetail(extractMessage(text) || 'The response did not look like a usable model response.', key)
        };
      }
      return { status: 'working', label: STATUS_LABELS.working, detail: '', ms, ttfb };
    }

    const info = classifyHttp({ httpStatus: res.status, bodyText: text, key, model });
    return {
      status: info.status,
      label: info.label,
      detail: sanitizeDetail(withHttpPrefix(res.status, info.detail), key),
      ms,
      ttfb
    };
  }
}

const FAILURE_PRIORITY = [
  'rate_limited',
  'no_access_group',
  'quota',
  'no_access',
  'not_chat',
  'not_found',
  'timeout',
  'network',
  'error'
];

function failureResult(endpointsOut) {
  let chosen = null;
  let chosenStyle = null;
  for (const status of FAILURE_PRIORITY) {
    for (const style of ENDPOINT_ORDER) {
      const e = endpointsOut[style];
      if (e && e.status === status) {
        chosen = e;
        chosenStyle = style;
        break;
      }
    }
    if (chosen) break;
  }
  if (!chosen) {
    for (const style of ENDPOINT_ORDER) {
      if (endpointsOut[style]) {
        chosen = endpointsOut[style];
        chosenStyle = style;
        break;
      }
    }
  }
  if (!chosen) {
    return { status: 'error', label: STATUS_LABELS.error, detail: 'No endpoint could be tested.', ttfb: null, ms: null };
  }
  return {
    status: chosen.status,
    label: chosen.label || STATUS_LABELS[chosen.status] || chosen.status,
    detail: `${ENDPOINT_DISPLAY[chosenStyle]}: ${chosen.detail || ''}`.trim(),
    ttfb: chosen.ttfb,
    ms: chosen.ms
  };
}

/**
 * Test one model against Chat, Messages and Responses, in that order, stopping at the first success.
 * Client profiles are tried only when a plain request fails with a client-restricted error,
 * unless testAllProfiles is on. Returns one result object, or null if cancelled.
 */
async function testModel(opts) {
  const { model, displayName, key, session, profiles, testAllProfiles } = opts;
  const allProfiles = Array.isArray(profiles) ? profiles : [];
  const endpointsOut = { chat: null, messages: null, responses: null };
  let skipMessages = false;

  const build = ({ status, label, endpoint, profile, used, detail, ttfb, ms }) => ({
    model: String(model),
    ...(displayName ? { displayName } : {}),
    status,
    label: label || STATUS_LABELS[status] || status,
    endpoint: endpoint || null,
    profile: profile || null,
    ttfb: Number.isFinite(ttfb) ? Math.round(ttfb) : used && Number.isFinite(used.ttfb) ? Math.round(used.ttfb) : null,
    ms: Number.isFinite(ms) ? Math.round(ms) : used && Number.isFinite(used.ms) ? Math.round(used.ms) : null,
    detail: sanitizeDetail(detail || '', key, 300),
    endpoints: endpointsOut
  });

  if (!testAllProfiles) {
    for (const style of ENDPOINT_ORDER) {
      if (session && session.aborted) return null;
      if (style === 'messages' && skipMessages) continue;
      const plain = await testEndpoint({ ...opts, style, profile: null });
      if (!plain) return null;
      endpointsOut[style] = { status: plain.status, label: plain.label, detail: plain.detail, ttfb: plain.ttfb, ms: plain.ms, profile: null };
      if (plain.status === 'working') {
        const st = style === 'responses' ? 'responses_only' : 'working';
        return build({ status: st, label: STATUS_LABELS[st], endpoint: style, used: plain, detail: '' });
      }
      if (plain.status === 'rate_limited') {
        return build({ status: 'rate_limited', label: STATUS_LABELS.rate_limited, used: plain, detail: plain.detail });
      }
      if (style === 'chat' && mentionsResponsesEndpoint(plain.detail)) {
        skipMessages = true;
        continue;
      }
      if (isClientRestricted(plain.detail)) {
        for (const prof of allProfiles.filter((p) => p.endpoint === style)) {
          const pr = await testEndpoint({ ...opts, style, profile: prof });
          if (!pr) return null;
          if (pr.status === 'rate_limited') {
            return build({ status: 'rate_limited', label: STATUS_LABELS.rate_limited, used: pr, detail: pr.detail });
          }
          if (pr.status === 'working') {
            endpointsOut[style] = { status: 'working', label: STATUS_LABELS.working, detail: '', ttfb: pr.ttfb, ms: pr.ms, profile: prof.name };
            return build({
              status: 'profile_only',
              label: `Works only with client profile: ${prof.name}`,
              endpoint: style,
              profile: prof.name,
              used: pr,
              detail: `Plain request: ${plain.detail}`
            });
          }
        }
      }
    }
    const f = failureResult(endpointsOut);
    return build({ status: f.status, label: f.label, detail: f.detail, ttfb: f.ttfb, ms: f.ms });
  }

  // testAllProfiles: every endpoint and every profile is tested for this model.
  let plainSuccess = null;
  let profileSuccess = null;
  for (const style of ENDPOINT_ORDER) {
    if (session && session.aborted) return null;
    if (style === 'messages' && skipMessages) continue;
    const plain = await testEndpoint({ ...opts, style, profile: null });
    if (!plain) return null;
    endpointsOut[style] = { status: plain.status, label: plain.label, detail: plain.detail, ttfb: plain.ttfb, ms: plain.ms, profile: null };
    if (plain.status === 'rate_limited') {
      return build({ status: 'rate_limited', label: STATUS_LABELS.rate_limited, used: plain, detail: plain.detail });
    }
    if (style === 'chat' && mentionsResponsesEndpoint(plain.detail)) skipMessages = true;
    if (plain.status === 'working' && !plainSuccess) plainSuccess = { style, res: plain };
    for (const prof of allProfiles.filter((p) => p.endpoint === style)) {
      const pr = await testEndpoint({ ...opts, style, profile: prof });
      if (!pr) return null;
      if (pr.status === 'rate_limited') {
        return build({ status: 'rate_limited', label: STATUS_LABELS.rate_limited, used: pr, detail: pr.detail });
      }
      if (pr.status === 'working' && !profileSuccess) {
        profileSuccess = { style, profile: prof, res: pr, plain };
        if (plain.status !== 'working') {
          endpointsOut[style] = { status: 'working', label: STATUS_LABELS.working, detail: '', ttfb: pr.ttfb, ms: pr.ms, profile: prof.name };
        }
      }
    }
  }
  if (plainSuccess) {
    const st = plainSuccess.style === 'responses' ? 'responses_only' : 'working';
    return build({ status: st, label: STATUS_LABELS[st], endpoint: plainSuccess.style, used: plainSuccess.res, detail: '' });
  }
  if (profileSuccess) {
    return build({
      status: 'profile_only',
      label: `Works only with client profile: ${profileSuccess.profile.name}`,
      endpoint: profileSuccess.style,
      profile: profileSuccess.profile.name,
      used: profileSuccess.res,
      detail: `Plain request: ${profileSuccess.plain.detail}`
    });
  }
  const f = failureResult(endpointsOut);
  return build({ status: f.status, label: f.label, detail: f.detail, ttfb: f.ttfb, ms: f.ms });
}

function sortModels(models) {
  return models.slice().sort((a, b) => a.id.localeCompare(b.id, 'en', { sensitivity: 'base', numeric: true }));
}

function dedupeModels(models) {
  const map = new Map();
  for (const m of models) {
    if (!m || typeof m.id !== 'string') continue;
    const id = m.id.trim();
    if (!id || id.length > 300) continue;
    if (!map.has(id)) map.set(id, { ...m, id });
  }
  return sortModels(Array.from(map.values()));
}

/**
 * Run a complete scan. Emits events through onEvent:
 *  detect, models, testing, wait, result, done.
 * Models are tested strictly one at a time with a delay between models.
 */
async function runScan({
  siteRoot,
  enteredUrl,
  key,
  timeoutMs,
  delayMs,
  wait429Ms,
  maxRetries429,
  prompt,
  formatOverride,
  manualModels,
  customHeaders,
  profiles,
  testAllProfiles,
  session,
  onEvent
}) {
  const delay = Number.isFinite(delayMs) ? Math.max(0, delayMs) : 1000;
  const wait429 = Number.isFinite(wait429Ms) ? Math.max(0, wait429Ms) : 60000;
  const retries = Number.isFinite(maxRetries429) ? Math.max(0, maxRetries429) : 2;
  const runUuid = crypto.randomUUID();

  const detection = await detectStyles(siteRoot, key, timeoutMs, formatOverride);
  if (session.aborted) {
    return { cancelled: true, detection, activeStyles: [], models: [], results: [], error: null };
  }

  const activeStyles = [];
  if (detection.openai.state === 'compatible') activeStyles.push('openai');
  if (detection.anthropic.state === 'compatible') activeStyles.push('anthropic');

  const manual = Array.isArray(manualModels) ? manualModels.filter((m) => typeof m === 'string' && m.trim()) : [];
  if (activeStyles.length === 0 && manual.length > 0) {
    const forced = formatOverride === 'openai' || formatOverride === 'anthropic' ? formatOverride : 'openai';
    activeStyles.push(forced);
    if (detection[forced].state === 'skipped') detection[forced].state = 'compatible';
  }

  onEvent({ type: 'detect', detection, activeStyles: activeStyles.slice(), formatOverride });

  if (activeStyles.length === 0) {
    let message;
    const details = [];
    if (detection.openai.state === 'rejected' || detection.anthropic.state === 'rejected') {
      message = 'The endpoint is reachable, but it rejected the API key. Check the key and try again.';
    } else if (detection.openai.state === 'unreachable' && detection.anthropic.state === 'unreachable') {
      message = 'Could not reach the endpoint. Check the URL and your network connection.';
      details.push(detection.openai.detail);
    } else if (detection.openai.state === 'not_supported' || detection.anthropic.state === 'not_supported') {
      message = 'The endpoint does not expose a supported model list. You can paste model names manually and test them directly.';
      if (/web page/i.test(detection.openai.detail + detection.anthropic.detail)) {
        message = 'The server returned a web page, not API data. Check the URL. You can also paste model names manually.';
      }
    } else {
      message = 'No supported model list style was detected. Check the URL and the API key.';
    }
    return {
      cancelled: false,
      detection,
      activeStyles,
      models: [],
      results: [],
      error: { code: 'not_ready', message, detail: details.join(' ') }
    };
  }

  // Fetch model lists (or use the manual list).
  const modelMap = new Map();
  const listNotes = [];
  if (manual.length > 0) {
    for (const raw of manual.slice(0, 2000)) {
      const id = raw.trim();
      if (id && !modelMap.has(id)) modelMap.set(id, { id });
    }
  } else {
    for (const style of activeStyles) {
      try {
        const list =
          style === 'anthropic'
            ? await listAnthropicModels(siteRoot, key, timeoutMs, session)
            : await listOpenAiModels(siteRoot, key, timeoutMs, session);
        for (const m of list) if (!modelMap.has(m.id)) modelMap.set(m.id, m);
      } catch (err) {
        listNotes.push({ style, detail: sanitizeDetail(err.detail || err.message || 'Could not list models.', key) });
      }
    }
  }

  const models = dedupeModels(Array.from(modelMap.values()));
  if (models.length === 0) {
    const note = listNotes.map((n) => n.detail).filter(Boolean)[0];
    return {
      cancelled: false,
      detection,
      activeStyles,
      models,
      results: [],
      error: {
        code: 'list_failed',
        message:
          note && /web page/i.test(note)
            ? 'The server returned a web page, not API data. Check the URL. You can also paste model names manually.'
            : 'The models endpoint worked, but it returned no models. Paste model names manually to test them directly.',
        detail: note || ''
      }
    };
  }

  onEvent({ type: 'models', count: models.length, models, activeStyles: activeStyles.slice(), totalTasks: models.length });

  const emitWait = (info) => {
    const ms = Number.isFinite(info.ms) ? Math.max(0, info.ms) : 0;
    onEvent({ type: 'wait', ...info, ms, endsAt: Date.now() + ms, seconds: Math.ceil(ms / 1000) });
  };

  const results = [];
  for (let i = 0; i < models.length; i++) {
    if (session.aborted) break;
    const m = models[i];
    if (i > 0 && delay > 0) {
      emitWait({ kind: 'delay', ms: delay, model: m.id });
      const cancelled = await sleep(delay, session);
      if (cancelled || session.aborted) break;
    }
    if (session.aborted) break;
    onEvent({ type: 'testing', model: m.id, index: i + 1, total: models.length });
    const result = await testModel({
      model: m.id,
      displayName: m.displayName || '',
      siteRoot,
      key,
      prompt,
      timeoutMs,
      session,
      profile: null,
      customHeaders,
      wait429Ms: wait429,
      maxRetries429: retries,
      uuid: runUuid,
      profiles,
      testAllProfiles: Boolean(testAllProfiles),
      onWait: (info) => emitWait(info)
    });
    if (!result) continue;
    results.push(result);
    onEvent({ type: 'result', result, done: results.length, total: models.length });
  }

  results.sort((a, b) => a.model.localeCompare(b.model, 'en', { sensitivity: 'base', numeric: true }));
  return {
    cancelled: session.aborted,
    detection,
    activeStyles,
    models,
    results,
    error: null,
    listNotes
  };
}

module.exports = { runScan, testModel, listOpenAiModels, listAnthropicModels };
