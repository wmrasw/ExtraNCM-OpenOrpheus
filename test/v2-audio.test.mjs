import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeV2Manifest, configDefaultsFromSchema } from '../plugin/v2-manifest.mjs';
import { validateV2Manifest } from '../plugin/v2-validate.mjs';

const audioSource = readFileSync(new URL('../plugin/v2-audio.js', import.meta.url), 'utf8');
const bootstrap = readFileSync(new URL('../plugin/bootstrap-v2.js', import.meta.url), 'utf8');
const guard = readFileSync(new URL('../plugin/v2-compat-guard.js', import.meta.url), 'utf8');

const delay = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
async function assertRejectsWith(promise, part) {
  let err = null;
  try { await promise; } catch (e) { err = e; }
  assert.ok(err, 'expected rejection containing: ' + part);
  assert.ok(String((err && err.message) || err).includes(part), 'expected [' + part + '], got [' + ((err && err.message) || err) + ']');
  return err;
}

function makeSandbox(extra = {}) {
  const listeners = {};
  const sandbox = { console, setTimeout, clearTimeout, ...extra };
  sandbox.window = sandbox;
  sandbox.top = sandbox;
  sandbox.addEventListener = (type, fn) => { (listeners[type] || (listeners[type] = [])).push(fn); };
  sandbox.__listeners = listeners;
  vm.createContext(sandbox);
  vm.runInContext(audioSource, sandbox);
  return sandbox;
}

function makeFakeChannel() {
  const state = {
    callbacks: Object.create(null), calls: [], registerCount: 0,
    enableCount: 0, disableCount: 0, enabled: false, rejectEnable: null,
  };
  const channel = {
    registerCall(name, fn) { state.callbacks[String(name)] = fn; state.registerCount++; },
    call(method, cb, args) {
      const a = Array.isArray(args) ? args : [];
      state.calls.push({ method: String(method), args: a.slice() });
      if (method !== 'audioplayer.enableAudioData') return Promise.resolve(undefined);
      const on = Number(a[0]) === 1;
      if (on) {
        state.enableCount++;
        if (state.rejectEnable) return Promise.reject(state.rejectEnable);
        state.enabled = true;
        if (typeof cb === 'function') cb();
        return Promise.resolve(undefined);
      }
      state.disableCount++;
      state.enabled = false;
      if (typeof cb === 'function') cb();
      return Promise.resolve(undefined);
    },
  };
  return { channel, state };
}

function toneFrames(frameCount, freq, sampleRate, startSample = 0, amp = 0.6) {
  const out = new Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    const l = amp * Math.sin((2 * Math.PI * freq * (startSample + i)) / sampleRate);
    out[i] = [l, l * 0.5];
  }
  return out;
}
function silenceFrames(frameCount) {
  const out = new Array(frameCount);
  for (let i = 0; i < frameCount; i++) out[i] = [0, 0];
  return out;
}
function emitHoneypot(state, frames, pts) {
  const buf = new ArrayBuffer(frames.length * 4);
  const i16 = new Int16Array(buf);
  for (let i = 0; i < frames.length; i++) {
    for (let c = 0; c < 2; c++) {
      const v = Math.max(-1, Math.min(1, Number(frames[i][c]) || 0));
      i16[i * 2 + c] = Math.round(v * (v < 0 ? 32768 : 32767));
    }
  }
  const cb = state.callbacks['audioplayer.onAudioData'];
  if (typeof cb !== 'function') throw new Error('audioplayer.onAudioData is not registered');
  cb({ data: buf, pts });
}

function makeFakeMedia() {
  const events = { constraints: null, track: null, videoTrack: null, stream: null, readers: [], currentReader: null };
  function makeReader() {
    const queue = [];
    const waiters = [];
    const reader = {
      cancelled: false,
      push(value) {
        if (waiters.length) waiters.shift().resolve({ value, done: false });
        else queue.push({ value });
      },
      fail(error) {
        if (waiters.length) waiters.shift().reject(error);
        else queue.push({ error });
      },
      read() {
        if (queue.length) {
          const item = queue.shift();
          if (item.error) return Promise.reject(item.error);
          return Promise.resolve({ value: item.value, done: false });
        }
        return new Promise((resolve, reject) => waiters.push({ resolve, reject }));
      },
      cancel() {
        reader.cancelled = true;
        while (waiters.length) waiters.shift().resolve({ done: true });
        return Promise.resolve();
      },
    };
    events.readers.push(reader);
    events.currentReader = reader;
    return reader;
  }
  class FakeMSTP {
    constructor(init) {
      this.track = init && init.track;
      const reader = events.currentReader;
      this.readable = { getReader: () => reader };
    }
  }
  const navigator = {
    mediaDevices: {
      getDisplayMedia: async (constraints) => {
        events.constraints = constraints;
        makeReader();
        const track = {
          kind: 'audio', listeners: Object.create(null), stopped: false, settings: { sampleRate: 48000, channelCount: 2 },
          getSettings() { return this.settings; },
          addEventListener(name, fn) { this.listeners[name] = fn; },
          stop() { this.stopped = true; },
          emit(name) { const fn = this.listeners[name]; if (typeof fn === 'function') fn(); },
        };
        const videoTrack = { kind: 'video', stopped: false, stop() { this.stopped = true; } };
        const stream = { getAudioTracks: () => [track], getVideoTracks: () => [videoTrack], getTracks: () => [track, videoTrack] };
        events.track = track; events.videoTrack = videoTrack; events.stream = stream;
        return stream;
      },
    },
  };
  function pushAudioData(opts = {}) {
    const frames = opts.frames || 480;
    const left = opts.left || new Float32Array(frames);
    const right = opts.right || left;
    const ad = {
      numberOfFrames: frames, numberOfChannels: opts.channels || 2, sampleRate: opts.sampleRate || 48000, format: 'f32-planar', closed: false,
      copyTo(dest, options) {
        const plane = options && options.planeIndex ? options.planeIndex : 0;
        const src = plane === 0 ? left : right;
        for (let i = 0; i < frames; i++) dest[i] = src[i] || 0;
      },
      close() { this.closed = true; },
    };
    events.currentReader.push(ad);
    return ad;
  }
  return { events, getNavigator: () => navigator, getMSTP: () => FakeMSTP, pushAudioData };
}

function toneBuffers(frameCount, freq, sampleRate = 48000, startSample = 0, amp = 0.6) {
  const left = new Float32Array(frameCount);
  const right = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    const l = amp * Math.sin((2 * Math.PI * freq * (startSample + i)) / sampleRate);
    left[i] = l; right[i] = l * 0.5;
  }
  return { left, right };
}

test('v2 audio DSP: 440Hz peak, silence and downsampling match helper contract', () => {
  const sandbox = makeSandbox();
  const { fftBinsFromMono, downsampleBins } = sandbox.__extrancmV2Audio;
  const sr = 48000;
  const tone = [];
  for (let i = 0; i < 1024; i++) tone.push(0.02 * Math.sin((2 * Math.PI * 440 * i) / sr));
  const bins = Array.from(fftBinsFromMono(tone, sr, 64));
  assert.equal(bins.length, 64);
  assert.ok(bins.every((v) => v >= 0 && v <= 1));
  let max = 0, peak = 0;
  bins.forEach((v, i) => { if (v > max) { max = v; peak = i; } });
  assert.equal(bins[25], max, '440Hz expected log bin 25 inside the max plateau');
  assert.ok(peak >= 23 && peak <= 26, '440Hz max plateau start bin=' + peak);
  assert.ok(max > 0.7 && max < 1, '440Hz peak=' + max);
  assert.ok(bins[0] < 0.1 && bins[50] < 0.01);
  const tone880 = [];
  for (let i = 0; i < 1024; i++) tone880.push(0.02 * Math.sin((2 * Math.PI * 880 * i) / sr));
  const bins880 = Array.from(fftBinsFromMono(tone880, sr, 64));
  let max2 = 0, peak2 = 0;
  bins880.forEach((v, i) => { if (v > max2) { max2 = v; peak2 = i; } });
  assert.equal(bins880[33], max2, '880Hz expected log bin 33 inside the max plateau');
  assert.ok(peak2 > peak + 5, '880Hz peak bin=' + peak2 + ' vs ' + peak);
  assert.ok(max2 > 0.7 && max2 < 1);
  assert.ok(bins880[25] < 0.1 && bins880[50] < 0.01);
  assert.ok(Array.from(fftBinsFromMono(new Array(1024).fill(0), sr, 64)).every((v) => v === 0));
  assert.ok(Array.from(fftBinsFromMono([], sr, 64)).every((v) => v === 0));
  assert.equal(Array.from(fftBinsFromMono(tone, sr, 0)).length, 64);
  assert.equal(Array.from(fftBinsFromMono(tone, sr, 4)).length, 8);
  assert.equal(Array.from(fftBinsFromMono(tone, sr, 999)).length, 256);
  assert.deepEqual(Array.from(downsampleBins([0, 1, 0, 1], 2)), [0.5, 0.5]);
  assert.deepEqual(Array.from(downsampleBins([0.2, 0.4], 4)), [0.2, 0.4, 0, 0]);
  assert.deepEqual(Array.from(downsampleBins([1, NaN, 3], 2)), [1, 1.5]);
  assert.deepEqual(Array.from(downsampleBins([], 3)), [0, 0, 0]);
});

test('v2 audio service: netease honeypot feeds shared FFT + PCM subscriptions', async () => {
  const fake = makeFakeChannel();
  const sandbox = makeSandbox({ channel: fake.channel });
  let clock = 100000;
  const service = sandbox.__extrancmV2Audio.createAudioService({ window: sandbox, now: () => clock });
  const fftEvents = [], fft2Events = [], pcmEvents = [], fftClosed = [], pcmClosed = [], errors = [];
  const fft = await service.openFFT('p1', {
    bins: 16, fps: 20,
    onData: (bins, meta) => fftEvents.push({ bins: Array.from(bins), meta }),
    onError: (e) => errors.push(e), onClosed: (reason) => fftClosed.push(reason),
  });
  assert.equal(fft.available, true);
  assert.equal(fft.source, 'netease');
  assert.equal(fft.sourceUsed, 'netease');
  assert.equal(fft.fallback, false);
  assert.equal(fft.fallbackReason, '');
  assert.equal(fft.bins, 16);
  assert.equal(fft.fps, 20);
  assert.equal(fft.sampleRate, 48000);
  assert.equal(fft.channels, 2);
  assert.equal(fft.streamId, 1);
  assert.equal(fake.state.enableCount, 1);
  assert.equal(fake.state.enabled, true);
  assert.equal(fake.state.calls[0].method, 'audioplayer.enableAudioData');
  assert.deepEqual(Array.from(fake.state.calls[0].args), [1]);
  assert.equal(fake.state.registerCount, 1);
  assert.equal(service.status().capture.logicalSource, 'netease');
  assert.equal(service.status().capture.fftSubscribers, 1);

  emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 0), 1000);
  clock += 67; emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 3200), 1067);
  clock += 67; emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 6400), 1134);
  assert.equal(fftEvents.length, 3);
  assert.equal(errors.length, 0);
  assert.deepEqual(fftEvents.map((e) => e.meta.seq), [1, 2, 3]);
  assert.deepEqual(fftEvents.map((e) => e.meta.at), [100000, 100067, 100134]);
  const first = fftEvents[0];
  assert.equal(first.bins.length, 16);
  assert.equal(first.meta.streamId, 1);
  assert.equal(first.meta.sampleRate, 48000);
  assert.equal(first.meta.channels, 2);
  assert.equal(first.meta.sourceUsed, 'netease');
  assert.equal(first.meta.fallback, false);
  assert.equal(first.meta.fallbackReason, '');
  assert.equal(first.meta.sentAt, 100000);
  assert.equal(first.meta.receivedAt, 100000);
  assert.ok(first.bins.every((v) => v >= 0 && v <= 1));
  let max = 0, peak = 0;
  first.bins.forEach((v, i) => { if (v > max) { max = v; peak = i; } });
  assert.ok(peak >= 5 && peak <= 8, 'downsampled 440Hz peak bin=' + peak);
  assert.ok(max > 0.8);
  const snap = fft.getSnapshot();
  assert.deepEqual(Array.from(snap.bins), fftEvents[2].bins);
  assert.equal(snap.meta.seq, 3);
  snap.bins[0] = 0.123; snap.meta.seq = 999;
  const snap2 = fft.getSnapshot();
  assert.deepEqual(Array.from(snap2.bins), fftEvents[2].bins);
  assert.equal(snap2.meta.seq, 3);

  clock += 67; emitHoneypot(fake.state, silenceFrames(3200), 1201);
  assert.equal(fftEvents.length, 4);
  assert.ok(fftEvents[3].bins.every((v) => v === 0), 'silence frame bins must be zero');
  assert.equal(fftEvents[3].meta.seq, 4);
  assert.ok(fft.getSnapshot().bins.every((v) => v === 0));

  const pcm = await service.openStream('p1', {
    channels: 2, chunkMs: 40,
    onData: (pcmData, meta) => pcmEvents.push({ pcm: Array.from(pcmData), meta }),
    onError: (e) => errors.push(e), onClosed: (reason) => pcmClosed.push(reason),
  });
  assert.equal(pcm.available, true);
  assert.equal(pcm.format, 'f32le');
  assert.equal(pcm.channels, 2);
  assert.equal(pcm.chunkMs, 40);
  assert.equal(pcm.captureChannels, 2);
  assert.equal(pcm.sampleRate, 48000);
  assert.equal(pcm.source, 'netease');
  assert.equal(pcm.sourceUsed, 'netease');
  assert.equal(pcm.fallback, false);
  assert.equal(pcm.streamId, 2);
  assert.equal(fake.state.enableCount, 1, 'PCM joins the existing honeypot capture');
  const fft2 = await service.openFFT('p2', {
    bins: 32, fps: 5,
    onData: (bins, meta) => fft2Events.push({ bins: Array.from(bins), meta }),
    onError: (e) => errors.push(e), onClosed: (reason) => fftClosed.push('fft2:' + reason),
  });
  assert.equal(fft2.available, true);
  assert.equal(fft2.streamId, 3);
  assert.equal(fft2.bins, 32);
  assert.equal(fake.state.enableCount, 1, 'second FFT joins the existing honeypot capture');

  clock = 100268; emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 0), 1268);
  clock = 100335; emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 3200), 1335);
  clock = 100402; emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 6400), 1402);
  clock = 100469; emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 9600), 1469);
  assert.equal(fftEvents.length, 8);
  assert.equal(fft2Events.length, 2, 'fps=5 subscription is throttled');
  assert.equal(fft2Events[0].bins.length, 32);
  assert.equal(fft2Events[0].meta.streamId, 3);
  assert.equal(fft2Events[1].meta.seq, 8);
  assert.equal(pcmEvents.length, 6, '4 honeypot frames = 6 chunks of 40ms stereo PCM');
  assert.deepEqual(pcmEvents.map((e) => e.meta.seq), [1, 2, 3, 4, 5, 6]);
  assert.ok(pcmEvents.every((e) => e.pcm.length === 3840 && e.meta.frames === 1920));
  assert.ok(pcmEvents.every((e) => e.meta.channels === 2 && e.meta.sampleRate === 48000));
  assert.ok(pcmEvents.every((e) => e.meta.streamId === 2 && e.meta.sourceUsed === 'netease' && e.meta.fallback === false));
  assert.deepEqual(pcmEvents.map((e) => e.meta.at), [100268, 100335, 100335, 100402, 100402, 100469]);
  assert.ok(Math.abs(pcmEvents[0].pcm[0]) < 0.002);
  assert.ok(Math.abs(pcmEvents[0].pcm[1]) < 0.002);
  assert.ok(Math.abs(pcmEvents[0].pcm[2] - 0.034546) < 0.002, 'first stereo L sample=' + pcmEvents[0].pcm[2]);
  assert.ok(Math.abs(pcmEvents[0].pcm[3] - 0.017273) < 0.002, 'first stereo R sample=' + pcmEvents[0].pcm[3]);
  const pcmSnap = pcm.getSnapshot();
  assert.equal(pcmSnap.pcm.length, 3840);
  assert.equal(pcmSnap.meta.seq, 6);
  pcmSnap.pcm[0] = 0.5; pcmSnap.meta.seq = 99;
  const pcmSnap2 = pcm.getSnapshot();
  assert.equal(pcmSnap2.pcm[0], pcmEvents[5].pcm[0]);
  assert.equal(pcmSnap2.meta.seq, 6);

  assert.equal(await fft2.close(), true);
  assert.deepEqual(fftClosed, ['fft2:plugin']);
  assert.equal(service.status().capture.fftSubscribers, 1);
  assert.equal(service.status().capture.pcmSubscribers, 1);
  assert.equal(fake.state.disableCount, 0);
  assert.equal(await pcm.close(), true);
  assert.deepEqual(pcmClosed, ['plugin']);
  assert.equal(fake.state.disableCount, 0);
  assert.equal(await fft.close(), true);
  assert.deepEqual(fftClosed, ['fft2:plugin', 'plugin']);
  assert.equal(fake.state.disableCount, 1);
  assert.equal(service.status().capture, null);
  assert.equal(await fft.close(), false);
  assert.equal(fft.getSnapshot().meta.seq, 8, 'snapshot stays readable after close');
  assert.equal(fake.state.disableCount, 1);
  assert.equal(fftClosed.length, 2);

  const reopened = await service.openFFT('p1', { bins: 16, fps: 20, onData: (b, m) => fftEvents.push({ bins: Array.from(b), meta: m }) });
  assert.equal(reopened.available, true);
  assert.equal(fake.state.enableCount, 2);
  clock = 200000; emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 0), 2000);
  assert.equal(fftEvents.length, 9);
  assert.equal(fftEvents[8].meta.seq, 1);
  assert.equal(await reopened.close(), true);
  assert.equal(fake.state.disableCount, 2);
  assert.equal(service.status().capture, null);
  assert.equal(errors.length, 0);
});

test('v2 audio service: mono PCM downmix and chunk sizing follow meta.frames', async () => {
  const fake = makeFakeChannel();
  const sandbox = makeSandbox({ channel: fake.channel });
  const service = sandbox.__extrancmV2Audio.createAudioService({ window: sandbox, now: () => 50000 });
  const chunks = [], closed = [];
  const mono = await service.openStream('p1', { channels: 1, chunkMs: 20, onData: (pcm, meta) => chunks.push({ pcm: Array.from(pcm), meta }), onClosed: (r) => closed.push(r) });
  assert.equal(mono.available, true);
  assert.equal(mono.channels, 1);
  assert.equal(mono.chunkMs, 20);
  assert.equal(mono.captureChannels, 2);
  const frames = new Array(3200);
  for (let i = 0; i < frames.length; i++) frames[i] = [0.5, 0.25];
  emitHoneypot(fake.state, frames, 0);
  assert.equal(chunks.length, 3);
  for (const c of chunks) {
    assert.equal(c.pcm.length, 960);
    assert.equal(c.meta.frames, 960);
    assert.equal(c.meta.channels, 1);
    assert.equal(c.meta.sampleRate, 48000);
    assert.ok(c.pcm.every((v) => Math.abs(v - 0.375) < 0.002));
  }
  assert.deepEqual(chunks.map((c) => c.meta.seq), [1, 2, 3]);
  const snap = mono.getSnapshot();
  assert.equal(snap.pcm.length, 960);
  assert.ok(snap.pcm.every((v) => Math.abs(v - 0.375) < 0.002));
  await mono.close();
  assert.deepEqual(closed, ['plugin']);
  assert.equal(fake.state.disableCount, 1);
});

test('v2 audio service: source conflicts are judged by logical source across FFT/PCM; system loopback works', async () => {
  const fake = makeFakeChannel();
  const media = makeFakeMedia();
  const sandbox = makeSandbox({ channel: fake.channel });
  let clock = 200000;
  const service = sandbox.__extrancmV2Audio.createAudioService({ window: sandbox, now: () => clock, getNavigator: media.getNavigator, getMediaStreamTrackProcessor: media.getMSTP });
  const fft = await service.openFFT('p1', { source: 'netease', bins: 16, fps: 20 });
  assert.equal(fft.available, true);
  const busyStream = await service.openStream('p2', { source: 'system' });
  assert.equal(busyStream.available, false);
  assert.ok(busyStream.error.includes('audio.stream 正在以 netease 模式采集'), busyStream.error);
  assert.equal(busyStream.activeSource, 'netease');
  assert.equal(busyStream.getSnapshot(), null);
  assert.equal(await busyStream.close(), false);
  const busyFft = await service.openFFT('p2', { source: 'system' });
  assert.equal(busyFft.available, false);
  assert.ok(busyFft.error.includes('audio.fft 正在以 netease 模式采集'), busyFft.error);
  assert.equal(busyFft.activeSource, 'netease');
  const stream = await service.openStream('p2', { source: 'netease', channels: 1, chunkMs: 40 });
  assert.equal(stream.available, true);
  assert.equal(stream.sourceUsed, 'netease');
  assert.equal(fake.state.enableCount, 1);
  await stream.close();
  await fft.close();
  assert.equal(fake.state.disableCount, 1);
  assert.equal(service.status().capture, null);

  const sysEvents = [], sysErrors = [], sysClosed = [];
  const sys = await service.openFFT('p1', {
    source: 'system', bins: 16, fps: 20,
    onData: (bins, meta) => sysEvents.push({ bins: Array.from(bins), meta }),
    onError: (e) => sysErrors.push(e), onClosed: (r) => sysClosed.push(r),
  });
  assert.equal(sys.available, true);
  assert.equal(sys.source, 'system');
  assert.equal(sys.sourceUsed, 'system');
  assert.equal(sys.fallback, false);
  assert.equal(sys.fallbackReason, '');
  assert.equal(sys.sampleRate, 48000);
  assert.equal(sys.channels, 2);
  assert.equal(fake.state.enableCount, 1, 'system source must not touch the honeypot');
  assert.equal(fake.state.disableCount, 1);
  assert.deepEqual({ ...media.events.constraints.audio }, { autoGainControl: false, echoCancellation: false, noiseSuppression: false, channelCount: 2 });
  assert.equal(media.events.constraints.video, true);
  assert.equal(media.events.videoTrack.stopped, true);
  assert.equal(media.events.track.stopped, false);
  const reader = media.events.currentReader;
  for (let k = 0; k < 3; k++) {
    clock = 200000 + k * 10;
    const t = toneBuffers(480, 440, 48000, k * 480);
    media.pushAudioData({ frames: 480, sampleRate: 48000, channels: 2, left: t.left, right: t.right });
    await delay(5);
  }
  await delay(10);
  assert.equal(sysEvents.length, 1, '3 loopback frames produce the first 1024-sample FFT frame');
  assert.equal(sysEvents[0].bins.length, 16);
  assert.equal(sysEvents[0].meta.sourceUsed, 'system');
  assert.equal(sysEvents[0].meta.fallback, false);
  assert.equal(sysEvents[0].meta.sampleRate, 48000);
  assert.equal(sysEvents[0].meta.channels, 2);
  assert.equal(sysEvents[0].meta.seq, 1);
  assert.ok(Math.max(...sysEvents[0].bins) > 0.8);
  assert.ok(sys.getSnapshot() !== null);
  const sysBusy = await service.openStream('p2', { source: 'netease' });
  assert.equal(sysBusy.available, false);
  assert.ok(sysBusy.error.includes('audio.stream 正在以 system 模式采集'), sysBusy.error);
  assert.equal(sysBusy.activeSource, 'system');
  await sys.close();
  assert.deepEqual(sysClosed, ['plugin']);
  assert.equal(reader.cancelled, true);
  assert.equal(media.events.track.stopped, true);
  assert.equal(service.status().capture, null);
  assert.equal(sysErrors.length, 0);
  assert.equal(fake.state.disableCount, 1);
});

test('v2 audio service: netease falls back to system loopback when channel is unavailable or enable fails', async () => {
  const media = makeFakeMedia();
  const sandbox = makeSandbox();
  let clock = 300000;
  const service = sandbox.__extrancmV2Audio.createAudioService({ window: sandbox, now: () => clock, getNavigator: media.getNavigator, getMediaStreamTrackProcessor: media.getMSTP });
  const events = [], errors = [], closed = [];
  const fft = await service.openFFT('p1', { bins: 16, fps: 20, onData: (b, m) => events.push({ bins: Array.from(b), meta: m }), onError: (e) => errors.push(e), onClosed: (r) => closed.push(r) });
  assert.equal(fft.available, true);
  assert.equal(fft.source, 'netease');
  assert.equal(fft.sourceUsed, 'system');
  assert.equal(fft.fallback, true);
  assert.ok(fft.fallbackReason.includes('回退系统 loopback'), fft.fallbackReason);
  assert.ok(fft.fallbackReason.includes('OO audioplayer 音频数据通道不可用'), fft.fallbackReason);
  assert.equal(media.events.videoTrack.stopped, true);
  for (let k = 0; k < 3; k++) {
    clock = 300000 + k * 10;
    const t = toneBuffers(480, 440, 48000, k * 480);
    media.pushAudioData({ frames: 480, sampleRate: 48000, channels: 2, left: t.left, right: t.right });
    await delay(5);
  }
  await delay(10);
  assert.equal(events.length, 1);
  assert.equal(events[0].meta.sourceUsed, 'system');
  assert.equal(events[0].meta.fallback, true);
  assert.ok(events[0].meta.fallbackReason.includes('回退系统 loopback'));
  await fft.close();
  assert.deepEqual(closed, ['plugin']);
  assert.equal(media.events.track.stopped, true);
  assert.equal(service.status().capture, null);
  assert.equal(errors.length, 0);

  const fake = makeFakeChannel();
  fake.state.rejectEnable = new Error('enable failed');
  const media2 = makeFakeMedia();
  const sandbox2 = makeSandbox({ channel: fake.channel });
  const service2 = sandbox2.__extrancmV2Audio.createAudioService({ window: sandbox2, now: () => 400000, getNavigator: media2.getNavigator, getMediaStreamTrackProcessor: media2.getMSTP });
  const pcmEvents = [], pcmErrors = [];
  const pcm = await service2.openStream('p1', { channels: 1, chunkMs: 20, onData: (p, m) => pcmEvents.push({ pcm: Array.from(p), meta: m }), onError: (e) => pcmErrors.push(e) });
  assert.equal(pcm.available, true);
  assert.equal(pcm.sourceUsed, 'system');
  assert.equal(pcm.fallback, true);
  assert.ok(pcm.fallbackReason.includes('enable failed'), pcm.fallbackReason);
  assert.ok(fake.state.calls.some((c) => c.method === 'audioplayer.enableAudioData' && c.args[0] === 0), 'failed enable must be cleaned up with disable');
  assert.equal(fake.state.enableCount, 1);
  assert.equal(fake.state.disableCount, 1);
  for (let k = 0; k < 2; k++) {
    const t = toneBuffers(480, 440, 48000, k * 480);
    media2.pushAudioData({ frames: 480, sampleRate: 48000, channels: 2, left: t.left, right: t.right });
    await delay(5);
  }
  await delay(10);
  assert.equal(pcmEvents.length, 1);
  assert.equal(pcmEvents[0].pcm.length, 960);
  assert.equal(pcmEvents[0].meta.frames, 960);
  assert.equal(pcmEvents[0].meta.sourceUsed, 'system');
  assert.equal(pcmEvents[0].meta.fallback, true);
  await pcm.close();
  assert.equal(service2.status().capture, null);
  assert.equal(pcmErrors.length, 0);
});

test('v2 audio service: loopback errors and track ended notify onError/onClosed and allow reopen', async () => {
  const media = makeFakeMedia();
  const sandbox = makeSandbox();
  const service = sandbox.__extrancmV2Audio.createAudioService({ window: sandbox, now: () => 600000, getNavigator: media.getNavigator, getMediaStreamTrackProcessor: media.getMSTP });
  const errors = [], closed = [];
  const first = await service.openFFT('p1', { source: 'system', bins: 16, fps: 20, onError: (e) => errors.push(e), onClosed: (r) => closed.push(r) });
  assert.equal(first.available, true);
  const reader = media.events.currentReader;
  reader.fail(new Error('loopback broken'));
  await delay(20);
  assert.equal(errors.length, 1);
  assert.ok(errors[0].message.includes('loopback broken'));
  assert.deepEqual(closed, ['error']);
  assert.equal(service.status().capture, null);
  assert.equal(reader.cancelled, true);
  assert.equal(media.events.track.stopped, true);
  assert.equal(await first.close(), false);
  assert.equal(closed.length, 1);

  const second = await service.openFFT('p1', { source: 'system', bins: 16, fps: 20, onError: (e) => errors.push(e), onClosed: (r) => closed.push(r) });
  assert.equal(second.available, true);
  assert.notEqual(media.events.currentReader, reader);
  media.events.track.emit('ended');
  await delay(20);
  assert.equal(errors.length, 2);
  assert.ok(errors[1].message.includes('系统 loopback 音轨已结束'));
  assert.deepEqual(closed, ['error', 'error']);
  assert.equal(service.status().capture, null);
  assert.equal(media.events.track.stopped, true);
  assert.equal(await second.close(), false);
});

test('v2 audio service: closeSlug closes only its own subscriptions, isolates callback errors and cleans up on pagehide', async () => {
  const fake = makeFakeChannel();
  const sandbox = makeSandbox({ channel: fake.channel });
  let clock = 700000;
  const service = sandbox.__extrancmV2Audio.createAudioService({ window: sandbox, now: () => clock });
  const p1Closed = [], p2Closed = [], p3Closed = [];
  let p2Fft = 0, p2Pcm = 0;
  const p1 = await service.openFFT('p1', { bins: 16, fps: 20, onData: () => { throw new Error('plugin callback boom'); }, onClosed: (r) => { p1Closed.push(r); throw new Error('closed boom'); } });
  const p2fft = await service.openFFT('p2', { bins: 16, fps: 20, onData: () => { p2Fft++; }, onClosed: (r) => p2Closed.push('fft:' + r) });
  const p2pcm = await service.openStream('p2', { channels: 1, chunkMs: 20, onData: () => { p2Pcm++; }, onClosed: (r) => p2Closed.push('pcm:' + r) });
  assert.equal(p1.available && p2fft.available && p2pcm.available, true);
  emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 0), 1000);
  assert.equal(p2Fft, 1);
  assert.equal(p2Pcm, 3);
  assert.equal(await service.closeSlug('p1'), true);
  assert.deepEqual(p1Closed, ['plugin'], 'onClosed throw must not stop other plugins from closing');
  assert.equal(service.status().capture.fftSubscribers, 1);
  assert.equal(service.status().capture.pcmSubscribers, 1);
  assert.equal(fake.state.disableCount, 0);
  clock += 67; emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 3200), 1067);
  assert.equal(p2Fft, 2);
  assert.equal(p2Pcm, 6);
  assert.equal(await service.closeSlug('p2'), true);
  assert.deepEqual(p2Closed, ['fft:plugin', 'pcm:plugin']);
  assert.equal(fake.state.disableCount, 1);
  assert.equal(service.status().capture, null);
  assert.equal(await p1.close(), false);
  assert.equal(p1Closed.length, 1);

  const p3 = await service.openFFT('p3', { bins: 16, fps: 20, onData: () => {}, onClosed: (r) => p3Closed.push(r) });
  assert.equal(p3.available, true);
  assert.equal(fake.state.disableCount, 1);
  assert.equal(sandbox.__listeners.pagehide.length, 1);
  sandbox.__listeners.pagehide[0]();
  await delay(20);
  assert.equal(fake.state.disableCount, 2);
  assert.equal(service.status().capture, null);
  assert.deepEqual(p3Closed, ['host']);
  const afterDispose = await service.openFFT('p3', { bins: 16, fps: 20 });
  assert.equal(afterDispose.available, false);
  assert.ok(afterDispose.error.includes('audio 已释放'), afterDispose.error);
  const afterDisposeStream = await service.openStream('p3', {});
  assert.equal(afterDisposeStream.available, false);
  assert.ok(afterDisposeStream.error.includes('audio 已释放'));
});

test('v2 audio service: option validation, unavailable result and default deps.now', async () => {
  const fake = makeFakeChannel();
  const sandbox = makeSandbox({ channel: fake.channel });
  let clock = 800000;
  const service = sandbox.__extrancmV2Audio.createAudioService({ window: sandbox, now: () => clock });
  await assertRejectsWith(service.openFFT('p1', { source: 'bogus' }), 'audio.fft source 仅支持 netease 或 system');
  await assertRejectsWith(service.openStream('p1', { source: 'bogus' }), 'audio.stream source 仅支持 netease 或 system');
  await assertRejectsWith(service.openStream('p1', { channels: 3 }), 'audio.stream channels 仅支持 1 或 2');
  await assertRejectsWith(service.openStream('p1', { channels: 0 }), 'audio.stream channels 仅支持 1 或 2');
  assert.equal(service.status().capture, null);
  assert.equal(fake.state.enableCount, 0);
  const defaultsFft = await service.openFFT('p1', {});
  const defaultsPcm = await service.openStream('p1', {});
  assert.equal(defaultsFft.bins, 64);
  assert.equal(defaultsFft.fps, 20);
  assert.equal(defaultsPcm.channels, 1);
  assert.equal(defaultsPcm.chunkMs, 40);
  const clampedFft = await service.openFFT('p1', { bins: 999, fps: 99 });
  const clampedPcm = await service.openStream('p1', { chunkMs: 999 });
  assert.equal(clampedFft.bins, 256);
  assert.equal(clampedFft.fps, 30);
  assert.equal(clampedPcm.chunkMs, 250);
  await service.closeSlug('p1');
  assert.equal(service.status().capture, null);
  assert.equal(fake.state.disableCount, 1);

  const empty = makeSandbox();
  const noBackend = empty.__extrancmV2Audio.createAudioService({ window: empty, now: () => 900000 });
  const unavailable = await noBackend.openFFT('p1', { bins: 16, fps: 20 });
  assert.equal(unavailable.available, false);
  assert.ok(unavailable.error.includes('audio 启动失败'), unavailable.error);
  assert.ok(unavailable.error.includes('honeypot'), unavailable.error);
  assert.ok(unavailable.error.includes('system loopback'), unavailable.error);
  assert.equal(unavailable.getSnapshot(), null);
  assert.equal(await unavailable.close(), false);
  const unavailableStream = await noBackend.openStream('p1', {});
  assert.equal(unavailableStream.available, false);
  assert.ok(unavailableStream.error.includes('audio 启动失败'));
  assert.equal(noBackend.status().capture, null);

  const fake2 = makeFakeChannel();
  const sandbox2 = makeSandbox({ channel: fake2.channel });
  const service2 = sandbox2.__extrancmV2Audio.createAudioService({ window: sandbox2 });
  const events = [], errs = [];
  const fft = await service2.openFFT('p1', { bins: 8, fps: 20, onData: (b, m) => events.push({ bins: Array.from(b), meta: m }), onError: (e) => errs.push(e) });
  assert.equal(fft.available, true);
  emitHoneypot(fake2.state, toneFrames(3200, 440, 48000, 0), 0);
  assert.equal(errs.length, 0);
  assert.equal(events.length, 1);
  assert.ok(Number.isFinite(events[0].meta.at) && events[0].meta.at > 0);
  assert.equal(events[0].bins.length, 8);
  await fft.close();
  assert.equal(fake2.state.disableCount, 1);
});

// --- bootstrap integration ---
class FakeElement {
  constructor(tag) { this.tagName = String(tag || 'div').toUpperCase(); this.id = ''; this.style = {}; this.textContent = ''; this.children = []; this.parentNode = null; this.nodeType = 1; }
  appendChild(child) { this.children.push(child); child.parentNode = this; return child; }
  removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); child.parentNode = null; return child; }
  all() { const out = [this]; for (const c of this.children) out.push(...c.all()); return out; }
}
function makeBootstrapSandbox(extra = {}) {
  const store = new Map();
  const localStorage = { getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null), setItem: (k, v) => { store.set(String(k), String(v)); }, removeItem: (k) => store.delete(String(k)) };
  const body = new FakeElement('body'); const html = new FakeElement('html'); html.appendChild(body);
  const document = { body, documentElement: html, createElement: (t) => new FakeElement(t), querySelectorAll: (sel) => (sel === '*' ? html.all() : []), querySelector: () => null };
  const listeners = {};
  const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Promise, EventTarget, document, location: { pathname: '/pub/app.html' }, localStorage, __writes: [], ...extra };
  sandbox.window = sandbox; sandbox.top = sandbox;
  sandbox.addEventListener = (type, fn) => { (listeners[type] || (listeners[type] = [])).push(fn); };
  sandbox.__listeners = listeners;
  sandbox.__bnmCompatBridge = { request: (op, args) => { sandbox.__writes.push([op, args]); return Promise.resolve(true); } };
  return { sandbox, document, store, html, body };
}
async function runBootstrapWithAudio(input, sandbox, opts = {}) {
  vm.createContext(sandbox);
  const src = 'window.__EXTRANCM_V2_INPUT__ = ' + JSON.stringify(input) + ';\n' + guard + '\n' + (opts.audio === false ? '' : audioSource + '\n') + bootstrap;
  return JSON.parse(await vm.runInContext(src, sandbox));
}
const rawManifest = {
  manifest_version: 2, api_version: '2.0', slug: 'audio-probe', name: 'Audio Probe', version: '1.0.0', author: 'test', description: 'audio probe',
  injects: { Main: [{ file: 'main.js' }] }, engines: { ncm: '>=3.1.41', extrancm: '>=1.1.45', api: '>=2.0' }, permissions: ['audio.fft', 'audio.stream'],
};
const audioPluginCode = [
  'plugin.onLoad(async function (ctx) {',
  '  window.__audioProbe = { ready: false, fftCount: 0, pcmCount: 0 };',
  '  try {',
  '    var fft = await ctx.audio.openFFT({ bins: 16, fps: 20, onData: function (bins, meta) { window.__audioProbe.fftCount++; window.__audioProbe.fft = { length: bins.length, peak: Math.max.apply(null, bins), meta: meta }; } });',
  '    window.__audioProbe.fftOpen = { available: fft.available, streamId: fft.streamId, source: fft.source, sourceUsed: fft.sourceUsed, fallback: fft.fallback, sampleRate: fft.sampleRate, channels: fft.channels };',
  '    var stream = await ctx.audio.openStream({ channels: 1, chunkMs: 20, onData: function (pcm, meta) { window.__audioProbe.pcmCount++; window.__audioProbe.pcm = { length: pcm.length, meta: meta }; } });',
  '    window.__audioProbe.pcmOpen = { available: stream.available, streamId: stream.streamId, channels: stream.channels, chunkMs: stream.chunkMs, format: stream.format, sampleRate: stream.sampleRate };',
  '    ctx.dispose(function () { window.__audioProbe.disposed = true; });',
  '    window.__audioProbe.ready = true;',
  '  } catch (e) { window.__audioProbe.error = String((e && e.message) || e); }',
  '});',
].join('\n');
const noPermCode = [
  'plugin.onLoad(async function (ctx) {',
  '  var out = {};',
  '  try { await ctx.audio.openFFT({}); out.fft = "resolved"; } catch (e) { out.fft = String((e && e.message) || e); }',
  '  try { await ctx.audio.openStream({}); out.stream = "resolved"; } catch (e) { out.stream = String((e && e.message) || e); }',
  '  window.__noPermAudio = out;',
  '});',
].join('\n');
function pluginInputsForAudio() {
  const probe = normalizeV2Manifest(rawManifest);
  const noPermManifest = { ...rawManifest, slug: 'no-audio-perm', name: 'No Audio Perm', permissions: [] };
  const noPerm = normalizeV2Manifest(noPermManifest);
  return [
    { ...probe, code: audioPluginCode, manifest: rawManifest, permissions: rawManifest.permissions, config: configDefaultsFromSchema(probe.configSchema), blockedError: null },
    { ...noPerm, code: noPermCode, manifest: noPermManifest, permissions: [], config: configDefaultsFromSchema(noPerm.configSchema), blockedError: null },
  ];
}

test('v2 audio bootstrap: ctx.audio opens shared FFT/PCM, rejects undeclared permissions and closes on disable', async () => {
  const fake = makeFakeChannel();
  const { sandbox } = makeBootstrapSandbox({ channel: fake.channel });
  const input = { adapterVersion: '0.2.5', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: pluginInputsForAudio() };
  const out = await runBootstrapWithAudio(input, sandbox);
  assert.equal(out.runtimeErrors.length, 0);
  assert.deepEqual(out.loadedPluginsAfter.slice().sort(), ['audio-probe', 'no-audio-perm']);
  const probe = sandbox.__audioProbe;
  assert.equal(probe.error, undefined);
  assert.equal(probe.ready, true);
  assert.equal(probe.fftOpen.available, true);
  assert.equal(probe.fftOpen.source, 'netease');
  assert.equal(probe.fftOpen.sourceUsed, 'netease');
  assert.equal(probe.fftOpen.fallback, false);
  assert.equal(probe.fftOpen.sampleRate, 48000);
  assert.equal(probe.fftOpen.channels, 2);
  assert.equal(probe.pcmOpen.available, true);
  assert.equal(probe.pcmOpen.format, 'f32le');
  assert.equal(probe.pcmOpen.channels, 1);
  assert.equal(probe.pcmOpen.chunkMs, 20);
  assert.equal(probe.pcmOpen.sampleRate, 48000);
  assert.notEqual(probe.fftOpen.streamId, probe.pcmOpen.streamId);
  assert.equal(fake.state.enableCount, 1, 'FFT + PCM share one page capture');
  emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 0), 1000);
  assert.equal(probe.fftCount, 1);
  assert.equal(probe.pcmCount, 3);
  assert.equal(probe.fft.length, 16);
  assert.ok(probe.fft.peak > 0.5);
  assert.equal(probe.fft.meta.streamId, probe.fftOpen.streamId);
  assert.equal(probe.fft.meta.sourceUsed, 'netease');
  assert.equal(probe.pcm.length, 960);
  assert.equal(probe.pcm.meta.streamId, probe.pcmOpen.streamId);
  assert.equal(probe.pcm.meta.frames, 960);
  assert.equal(probe.pcm.meta.channels, 1);
  assert.equal(probe.pcm.meta.fallback, false);
  assert.equal(sandbox.__noPermAudio.fft.includes('插件未声明权限: audio.fft'), true);
  assert.equal(sandbox.__noPermAudio.stream.includes('插件未声明权限: audio.stream'), true);
  assert.equal(sandbox.window.__bnmCompatV2.disablePlugin('audio-probe'), true);
  await delay(20);
  assert.equal(probe.disposed, true);
  assert.equal(fake.state.disableCount, 1);
  assert.deepEqual(Object.keys(sandbox.window.__bnmCompatV2.loadedPlugins), ['no-audio-perm']);
  emitHoneypot(fake.state, toneFrames(3200, 440, 48000, 0), 1067);
  assert.equal(probe.fftCount, 1, 'disabled plugin must not receive audio callbacks');
  assert.equal(probe.pcmCount, 3);
});

test('v2 audio bootstrap: missing audio runtime rejects audio APIs cleanly', async () => {
  const { sandbox } = makeBootstrapSandbox();
  const input = { adapterVersion: '0.2.5', hostVersion: '0.22.4', clientVersion: '3.1.44.205670', epoch: 1, errors: [], plugins: [pluginInputsForAudio()[0]] };
  const out = await runBootstrapWithAudio(input, sandbox, { audio: false });
  assert.equal(out.runtimeErrors.length, 0);
  assert.equal(sandbox.__audioProbe.ready, false);
  assert.ok(sandbox.__audioProbe.error.includes('audio 运行时未加载'), sandbox.__audioProbe.error);
});

test('v2 audio manifest: validator accepts audio.fft and audio.stream permissions', () => {
  assert.deepEqual(validateV2Manifest(rawManifest, (f) => f === 'main.js'), []);
  const bad = validateV2Manifest({ ...rawManifest, permissions: ['audio.recording'] }, (f) => f === 'main.js');
  assert.ok(bad.some((e) => e.includes('未知权限') && e.includes('audio.recording')));
});
