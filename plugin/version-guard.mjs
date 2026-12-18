// Environment gate for the ExtraNCM OpenOrpheus adapter.
// Pure: callers pass the observed versions, so this can be tested without Electron.

export const SUPPORTED = Object.freeze({
  hostVersion: '0.22.3',
  electronVersion: '45.7.0',
  clientVersion: '3.1.44.205670',
});

function text(value) {
  return value === undefined || value === null ? '' : String(value).trim();
}

export function checkEnvironment(environment) {
  const input = environment && typeof environment === 'object' ? environment : {};
  const actual = {
    hostVersion: text(input.hostVersion),
    electronVersion: text(input.electronVersion),
    clientVersion: text(input.clientVersion),
  };
  const errors = [];
  for (const key of Object.keys(SUPPORTED)) {
    if (actual[key] !== SUPPORTED[key]) {
      errors.push(key + ': expected ' + SUPPORTED[key] + ', got ' + (actual[key] || '(missing)'));
    }
  }
  return { ok: errors.length === 0, supported: { ...SUPPORTED }, actual, errors };
}
