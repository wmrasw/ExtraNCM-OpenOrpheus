// Windows platform env fallbacks for child processes.
// Open Orpheus plugin main realm can see WINDIR/WINDIR-like vars but not SystemRoot/SystemDrive;
// children such as skyline-lyric's WebView2 overlay.exe fail with missing SystemRoot, and missing
// SystemDrive can make Windows create literal "%SystemDrive%" cache directories under cwd.
function envValue(env, key) {
  if (!env) return undefined;
  if (env[key] != null) return env[key];
  const real = Object.keys(env).find((k) => k.toLowerCase() === key.toLowerCase());
  return real ? env[real] : undefined;
}

function setEnvValue(env, key, value) {
  const existing = Object.keys(env).find((k) => k.toLowerCase() === key.toLowerCase());
  env[existing || key] = value;
}

export function withWindowsPlatformEnv(baseEnv, platform = process.platform) {
  const env = Object.assign({}, baseEnv || {});
  if (platform !== 'win32') return env;
  let root = String(envValue(env, 'SystemRoot') || envValue(env, 'WINDIR') || '');
  let drive = String(envValue(env, 'SystemDrive') || '');
  if (!/^[A-Za-z]:$/.test(drive)) {
    const match = /^([A-Za-z]:)/.exec(root || String(envValue(env, 'ProgramFiles') || envValue(env, 'PATH') || ''));
    drive = match ? match[1] : 'C:';
    setEnvValue(env, 'SystemDrive', drive);
  }
  if (!root) root = drive + '\\Windows';
  if (!envValue(env, 'SystemRoot')) setEnvValue(env, 'SystemRoot', root);
  if (!envValue(env, 'WINDIR')) setEnvValue(env, 'WINDIR', root);
  if (!envValue(env, 'ProgramData')) setEnvValue(env, 'ProgramData', drive + '\\ProgramData');
  return env;
}
