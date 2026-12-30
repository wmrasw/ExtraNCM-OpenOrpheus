// v1 BetterNCM bridge helpers shared by async/sync fs handlers and app.exec.
import path from 'node:path';
import { withWindowsPlatformEnv } from './platform-env.mjs';

// v1 fs paths resolve against the same data root exposed by betterncm.app.getDataPath()
// (Open Orpheus: app.getPath('userData')). Relative paths no longer depend on Electron's cwd;
// absolute paths keep working unchanged for plugins that store/use absolute locations.
export function resolveV1BridgePath(value, dataRoot) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('invalid fs path');
  const root = dataRoot == null ? '' : String(dataRoot);
  if (!root) throw new Error('v1 data root unavailable');
  return path.isAbsolute(value) ? path.resolve(value) : path.resolve(root, value);
}

// v1 app.exec child environment: BetterNCM companion processes (e.g. skyline-lyric's
// overlay.exe) read BETTERNCM_PROFILE as the data root. Point it at the same directory as
// betterncm.app.getDataPath() so plugin-side reads and companion-process writes agree.
export function buildV1ExecEnv(baseEnv, dataRoot, platform = process.platform) {
  const env = withWindowsPlatformEnv(baseEnv, platform);
  if (dataRoot) env.BETTERNCM_PROFILE = String(dataRoot);
  return env;
}
