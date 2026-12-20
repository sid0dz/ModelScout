'use strict';

/**
 * Client profiles (harness testing).
 * Stored as JSON in vault settings. Headers are an object: { "Name": "value" }.
 * Body overrides are merged into the request body. Placeholders: {prompt}, {uuid}.
 */

const ENDPOINT_STYLES = ['chat', 'messages', 'responses'];
const HEADER_NAME_RE = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]{1,64}$/;

function defaultProfiles() {
  return [
    {
      id: 'claude-code',
      name: 'Claude Code',
      endpoint: 'messages',
      headers: {
        'User-Agent': 'claude-cli/2.0.14 (external, cli)',
        'x-app': 'cli',
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'claude-code-20250219,interleaved-thinking-2025-05-14,fine-grained-tool-streaming-2025-05-14',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: {
        system: "You are Claude Code, Anthropic's official CLI for Claude."
      }
    },
    {
      id: 'codex',
      name: 'Codex',
      endpoint: 'responses',
      headers: {
        'User-Agent': 'codex_cli_rs/0.50.0 (Windows 10.0.26100; x64) WindowsTerminal',
        originator: 'codex_cli_rs',
        session_id: '{uuid}',
        Accept: 'text/event-stream'
      },
      body: {
        stream: true,
        store: false,
        instructions:
          "You are Codex, a coding agent based on GPT-5. You and the user share the same workspace and work together to achieve the user's goals.",
        input: [{ type: 'message', role: 'user', content: [{ type: 'input_text', text: '{prompt}' }] }]
      }
    }
  ];
}

function slugify(value) {
  return (
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'profile'
  );
}

function cleanHeaders(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  let count = 0;
  for (const [rawName, rawValue] of Object.entries(raw)) {
    if (count >= 30) break;
    const name = String(rawName).trim();
    if (!HEADER_NAME_RE.test(name)) continue;
    if (rawValue === null || rawValue === undefined) continue;
    const value = String(rawValue)
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 1000);
    out[name] = value;
    count += 1;
  }
  return out;
}

function cleanBody(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  let json;
  try {
    json = JSON.stringify(raw);
  } catch (_) {
    return {};
  }
  if (!json || json.length > 20000) return {};
  try {
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (_) {
    return {};
  }
}

/**
 * Validate and normalize profiles. Returns { ok: true, profiles } or { ok: false, error }.
 * Missing profiles fall back to the shipped presets.
 */
function normalizeProfiles(raw) {
  if (raw === undefined || raw === null) return { ok: true, profiles: defaultProfiles() };
  if (!Array.isArray(raw)) return { ok: false, error: 'Profiles must be a JSON array.' };
  if (raw.length > 20) return { ok: false, error: 'Use at most 20 client profiles.' };
  const out = [];
  const seen = new Set();
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    if (!p || typeof p !== 'object' || Array.isArray(p)) {
      return { ok: false, error: `Profile ${i + 1} must be a JSON object.` };
    }
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    if (!name) return { ok: false, error: `Profile ${i + 1} needs a name.` };
    if (name.length > 60) return { ok: false, error: `Profile ${i + 1}: the name is too long (60 characters max).` };
    if (!ENDPOINT_STYLES.includes(p.endpoint)) {
      return { ok: false, error: `Profile "${name}": endpoint must be "chat", "messages" or "responses".` };
    }
    if (p.headers !== undefined && (typeof p.headers !== 'object' || p.headers === null || Array.isArray(p.headers))) {
      return { ok: false, error: `Profile "${name}": headers must be a JSON object of name and value pairs.` };
    }
    if (p.body !== undefined && (typeof p.body !== 'object' || p.body === null || Array.isArray(p.body))) {
      return { ok: false, error: `Profile "${name}": body must be a JSON object.` };
    }
    let id = typeof p.id === 'string' && p.id.trim() ? slugify(p.id) : slugify(name);
    while (seen.has(id)) id = `${id}-${out.length + 1}`;
    seen.add(id);
    out.push({
      id,
      name,
      endpoint: p.endpoint,
      headers: cleanHeaders(p.headers),
      body: cleanBody(p.body)
    });
  }
  return { ok: true, profiles: out };
}

module.exports = { ENDPOINT_STYLES, defaultProfiles, normalizeProfiles, HEADER_NAME_RE };
