'use strict';

/**
 * CC Switch deep link helpers.
 * Format: ccswitch://v1/import?resource=provider&app=claude&name=...&homepage=...&endpoint=...&apiKey=...&model=...
 */

const SECOND_LEVEL_LABELS = new Set(['co', 'com', 'net', 'org', 'gov', 'edu', 'ac']);
const CC_SWITCH_APPS = { anthropic: 'claude', openai: 'codex' };

/**
 * Provider name from a URL: everything between the protocol and the TLD, in upper case.
 * https://api.provider.com/v1 -> API.PROVIDER
 */
function providerNameFromUrl(siteRoot) {
  let host = '';
  try {
    host = new URL(siteRoot).hostname.toLowerCase().replace(/\.+$/, '');
  } catch (_) {
    return 'MODELSCOUT';
  }
  if (!host) return 'MODELSCOUT';
  // IP address or a single label (localhost, intranet host): keep the host as is.
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || !host.includes('.')) return host.toUpperCase();
  const labels = host.split('.');
  let drop = 1;
  // Second-level TLDs such as .co.uk or .com.au: drop two labels.
  if (labels.length >= 3) {
    const tld = labels[labels.length - 1];
    const second = labels[labels.length - 2];
    if (tld.length === 2 && SECOND_LEVEL_LABELS.has(second)) drop = 2;
  }
  const name = labels.slice(0, labels.length - drop).join('.');
  return (name || host).toUpperCase();
}

function buildCcSwitchUrl({ siteRoot, apiKey, model, format }) {
  // Accepts endpoint styles (chat, messages, responses) and the older format names.
  let app = 'codex';
  let endpoint = `${siteRoot}/v1`;
  let apiFormat = 'openai_chat';
  if (format === 'messages' || format === 'anthropic') {
    // Claude Code adds /v1 itself.
    app = 'claude';
    endpoint = siteRoot;
    apiFormat = null;
  } else if (format === 'responses') {
    app = 'codex';
    endpoint = `${siteRoot}/v1`;
    apiFormat = 'openai_responses';
  }
  const params = new URLSearchParams();
  params.set('resource', 'provider');
  params.set('app', app);
  params.set('name', providerNameFromUrl(siteRoot));
  params.set('homepage', siteRoot);
  params.set('endpoint', endpoint);
  params.set('apiKey', apiKey);
  params.set('model', model);
  if (apiFormat) params.set('apiFormat', apiFormat);
  return `ccswitch://v1/import?${params.toString()}`;
}

module.exports = { providerNameFromUrl, buildCcSwitchUrl };
