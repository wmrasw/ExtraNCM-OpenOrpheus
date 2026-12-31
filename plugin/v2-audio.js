// ctx.audio — OO 0.2.5：openFFT（helper 对齐算法）与 openStream（PCM）共享采集。
// source:'netease'（默认）走 OO Player PCM honeypot（window.channel / audioplayer.enableAudioData + onAudioData，OO-only）；
// source:'system' 走 getDisplayMedia loopback + MediaStreamTrackProcessor（全系统）；netease 不可用时回退 system 并如实上报。
(function () {
  'use strict';
  var FFT_SIZE = 1024;
  var MIN_BINS = 8, MAX_BINS = 256, MIN_FPS = 1, MAX_FPS = 30;
  var MIN_CHUNK_MS = 20, MAX_CHUNK_MS = 250, DEFAULT_CHUNK_MS = 40;
  var HONEYPOT_FRAMES = 3200;
  var HONEYPOT_BYTES = HONEYPOT_FRAMES * 2 * 2;

  function clampInt(value, min, max, fallback) {
    var raw = Number(value);
    if (!isFinite(raw) || raw === 0) return fallback;
    var n = Math.round(raw);
    return Math.max(min, Math.min(max, n));
  }
  function normalizeSource(v) { return v === 'system' ? 'system' : 'netease'; }
  function copyMeta(meta) { return Object.assign({}, meta || {}); }

  // 与主仓 helper AudioFftCapture 一致的 1024 点 Hann FFT + 40Hz–16kHz 对数分带 + max 聚合 + log10(1+mag*20)/2.5。
  function fftBinsFromMono(samples, sampleRate, targetBins) {
    var n = FFT_SIZE;
    var re = new Float64Array(n), im = new Float64Array(n);
    var srcLen = samples && samples.length ? samples.length : 0;
    for (var i = 0; i < n; i++) {
      var start = Math.max(0, srcLen - n);
      var s = srcLen ? Number(samples[start + i]) : 0;
      if (!isFinite(s)) s = 0;
      var window = 0.5 * (1.0 - Math.cos(2.0 * Math.PI * i / (n - 1)));
      re[i] = s * window; im[i] = 0;
    }
    for (var j = 1, k = 0; j < n; j++) {
      var bit = n >> 1;
      for (; k & bit; bit >>= 1) k ^= bit;
      k ^= bit;
      if (j < k) { var tr = re[j]; re[j] = re[k]; re[k] = tr; var ti = im[j]; im[j] = im[k]; im[k] = ti; }
    }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len;
      var wlenR = Math.cos(ang), wlenI = Math.sin(ang);
      for (var a = 0; a < n; a += len) {
        var wr = 1, wi = 0;
        for (var b = 0; b < len / 2; b++) {
          var uR = re[a + b], uI = im[a + b];
          var vR = re[a + b + len / 2] * wr - im[a + b + len / 2] * wi;
          var vI = re[a + b + len / 2] * wi + im[a + b + len / 2] * wr;
          re[a + b] = uR + vR; im[a + b] = uI + vI;
          re[a + b + len / 2] = uR - vR; im[a + b + len / 2] = uI - vI;
          var nwr = wr * wlenR - wi * wlenI; wi = wr * wlenI + wi * wlenR; wr = nwr;
        }
      }
    }
    var rate = Number(sampleRate) > 0 ? Number(sampleRate) : 48000;
    var target = clampInt(targetBins, MIN_BINS, MAX_BINS, 64);
    var half = n / 2;
    var out = new Array(target);
    var minFreq = 40.0, maxFreq = Math.min(16000.0, rate / 2.0);
    for (var bin = 0; bin < target; bin++) {
      var f0 = minFreq * Math.pow(maxFreq / minFreq, bin / target);
      var f1 = minFreq * Math.pow(maxFreq / minFreq, (bin + 1) / target);
      var i0 = Math.max(1, Math.floor(f0 * n / rate));
      var i1 = Math.min(half - 1, Math.max(i0, Math.ceil(f1 * n / rate)));
      var mag = 0;
      for (var q = i0; q <= i1; q++) {
        var m = Math.sqrt(re[q] * re[q] + im[q] * im[q]);
        if (m > mag) mag = m;
      }
      var v = Math.log10(1.0 + mag * 20.0) / 2.5;
      out[bin] = Math.max(0.0, Math.min(1.0, isFinite(v) ? v : 0));
    }
    return out;
  }

  // 与主仓 helper-ownership.downsampleFftBins 相同的等距平均降采样。
  function downsampleBins(fullBins, targetBins) {
    var target = Math.floor(Number(targetBins));
    if (!isFinite(target) || target <= 0) return [];
    var full = Array.isArray(fullBins) ? fullBins : [];
    var clean = [];
    for (var i = 0; i < full.length; i++) { var n = Number(full[i]); clean.push(isFinite(n) ? n : 0); }
    var len = clean.length;
    if (len === 0) { var zeros = []; for (var z = 0; z < target; z++) zeros.push(0); return zeros; }
    if (target === len) return clean.slice();
    if (target > len) { var padded = clean.slice(); for (var p = len; p < target; p++) padded.push(0); return padded; }
    var out = [];
    for (var b = 0; b < target; b++) {
      var start = Math.floor(b * len / target);
      var end = Math.floor((b + 1) * len / target);
      var sum = 0, count = 0;
      for (var j = start; j < end; j++) { sum += clean[j]; count++; }
      out.push(count > 0 ? sum / count : 0);
    }
    return out;
  }

  function createHoneypotBackend(deps, onFrame, onError) {
    var active = false;
    var channel = null;
    var lastPts = null;
    var rateFrames = 0, rateMs = 0;
    var sampleRate = 48000;
    var startedAt = 0;
    function handler(payload) {
      if (!active) return;
      try {
        var data = payload && payload.data;
        if (!data || !data.byteLength) return;
        var i16 = data.buffer ? new Int16Array(data.buffer, data.byteOffset || 0, Math.floor((data.byteLength || 0) / 2)) : new Int16Array(data);
        var frames = Math.floor(i16.length / 2);
        if (frames <= 0) return;
        var pts = Number(payload.pts);
        if (isFinite(pts)) {
          if (lastPts != null && pts > lastPts) {
            rateFrames += frames; rateMs += (pts - lastPts);
            if (rateMs > 0 && rateFrames >= 8000) {
              var est = Math.round(rateFrames * 1000 / rateMs);
              if (Math.abs(est - 48000) < 3000) sampleRate = 48000;
              else if (Math.abs(est - 44100) < 3000) sampleRate = 44100;
              else if (est > 8000 && est < 192000) sampleRate = est;
            }
          }
          lastPts = pts;
        }
        var out = new Float32Array(frames * 2);
        for (var i = 0; i < frames; i++) {
          out[i * 2] = i16[i * 2] / 32768;
          out[i * 2 + 1] = i16[i * 2 + 1] / 32768;
        }
        onFrame({ samples: out, sampleRate: sampleRate, channels: 2, frames: frames, at: deps.now() });
      } catch (e) { try { onError(e); } catch (e2) {} }
    }
    return {
      start: function () {
        return Promise.resolve().then(function () {
          channel = deps.getChannel ? deps.getChannel() : null;
          if (!channel || typeof channel.call !== 'function' || typeof channel.registerCall !== 'function') {
            throw new Error('OO audioplayer 音频数据通道不可用');
          }
          active = true;
          startedAt = deps.now();
          channel.registerCall('audioplayer.onAudioData', handler);
          var p = Promise.resolve(channel.call('audioplayer.enableAudioData', function () {}, [1]));
          return new Promise(function (resolve, reject) {
            var done = false;
            var timer = deps.setTimeout(function () { if (done) return; done = true; reject(new Error('audioplayer.enableAudioData 超时')); }, 1500);
            p.then(function () { if (done) return; done = true; deps.clearTimeout(timer); resolve(); }, function (e) { if (done) return; done = true; deps.clearTimeout(timer); reject(e); });
          });
        }).catch(function (e) {
          active = false;
          try {
            if (channel && typeof channel.call === 'function') {
              Promise.resolve(channel.call('audioplayer.enableAudioData', function () {}, [0])).catch(function () {});
            }
          } catch (e2) {}
          throw e;
        });
      },
      stop: function () {
        active = false;
        try {
          if (channel && typeof channel.call === 'function') {
            return new Promise(function (resolve) {
              var done = false;
              var timer = deps.setTimeout(function () { if (!done) { done = true; resolve(); } }, 800);
              Promise.resolve(channel.call('audioplayer.enableAudioData', function () {}, [0])).then(function () { if (!done) { done = true; deps.clearTimeout(timer); resolve(); } }, function () { if (!done) { done = true; deps.clearTimeout(timer); resolve(); } });
            });
          }
        } catch (e) {}
        return Promise.resolve();
      },
      meta: function () { return { channels: 2, sampleRate: sampleRate, frames: HONEYPOT_FRAMES, bytes: HONEYPOT_BYTES }; }
    };
  }

  function createLoopbackBackend(deps, onFrame, onError) {
    var active = false, stopping = false;
    var stream = null, track = null, reader = null;
    var sampleRate = 48000;
    function getMSTP() {
      if (deps.getMediaStreamTrackProcessor) return deps.getMediaStreamTrackProcessor();
      var win = deps.window || (typeof window !== 'undefined' ? window : null);
      if (win && typeof win.MediaStreamTrackProcessor === 'function') return win.MediaStreamTrackProcessor;
      if (typeof MediaStreamTrackProcessor !== 'undefined') return MediaStreamTrackProcessor;
      return null;
    }
    function getNavigator() {
      if (deps.getNavigator) return deps.getNavigator();
      var win = deps.window || (typeof window !== 'undefined' ? window : null);
      return win && win.navigator ? win.navigator : null;
    }
    function readLoop(ad) {
      var n = ad.numberOfFrames;
      var ch = ad.numberOfChannels || 1;
      var sr = Number(ad.sampleRate) || sampleRate;
      sampleRate = sr;
      var out = new Float32Array(n * 2);
      if (ch >= 2) {
        var L = new Float32Array(n), R = new Float32Array(n);
        ad.copyTo(L, { planeIndex: 0, format: 'f32-planar' });
        ad.copyTo(R, { planeIndex: 1, format: 'f32-planar' });
        for (var i = 0; i < n; i++) { out[i * 2] = L[i]; out[i * 2 + 1] = R[i]; }
      } else {
        var M = new Float32Array(n);
        ad.copyTo(M, { planeIndex: 0, format: 'f32-planar' });
        for (var j = 0; j < n; j++) { out[j * 2] = M[j]; out[j * 2 + 1] = M[j]; }
      }
      if (active) onFrame({ samples: out, sampleRate: sr, channels: 2, frames: n, at: deps.now() });
    }
    return {
      start: function () {
        return Promise.resolve().then(function () {
          var nav = getNavigator();
          if (!nav || !nav.mediaDevices || typeof nav.mediaDevices.getDisplayMedia !== 'function') throw new Error('getDisplayMedia 不可用');
          var MSTP = getMSTP();
          if (typeof MSTP !== 'function') throw new Error('MediaStreamTrackProcessor 不可用');
          return Promise.resolve(nav.mediaDevices.getDisplayMedia({
            audio: { autoGainControl: false, echoCancellation: false, noiseSuppression: false, channelCount: 2 },
            video: true
          })).then(function (s) {
            stream = s;
            try { s.getVideoTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
            track = s.getAudioTracks()[0];
            if (!track) { try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} throw new Error('系统 loopback 未返回音频轨'); }
            try { var st = track.getSettings ? track.getSettings() : null; if (st && Number(st.sampleRate) > 0) sampleRate = Number(st.sampleRate); } catch (e) {}
            if (typeof track.addEventListener === 'function') track.addEventListener('ended', function () { if (!active || stopping) return; try { onError(new Error('系统 loopback 音轨已结束')); } catch (e) {} });
            try {
              var proc = new MSTP({ track: track });
              reader = proc.readable.getReader();
            } catch (e) {
              try { track.stop(); } catch (e2) {}
              try { s.getTracks().forEach(function (t) { try { t.stop(); } catch (e3) {} }); } catch (e4) {}
              throw e;
            }
            active = true;
            Promise.resolve().then(function loop() {
              return reader.read().then(function (r) {
                if (!active || !r || r.done) return;
                var ad = r.value;
                if (ad) { try { readLoop(ad); } catch (e) { try { onError(e); } catch (e2) {} } finally { try { ad.close(); } catch (e) {} } }
                return loop();
              });
            }).catch(function (e) { if (active && !stopping) { try { onError(e); } catch (e2) {} } });
          });
        });
      },
      stop: function () {
        stopping = true; active = false;
        return Promise.resolve().then(function () { return reader ? reader.cancel().catch(function () {}) : null; }).then(function () {
          try { if (track) track.stop(); } catch (e) {}
          try { if (stream) stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
        });
      },
      meta: function () { return { channels: 2, sampleRate: sampleRate }; }
    };
  }

  function createAudioService(deps) {
    deps = deps || {};
    var win = deps.window || (typeof window !== 'undefined' ? window : null);
    var now = deps.now || function () { return Date.now(); };
    deps.now = now;
    if (!deps.setTimeout) deps.setTimeout = function (fn, ms) { return setTimeout(fn, ms); };
    if (!deps.clearTimeout) deps.clearTimeout = function (t) { return clearTimeout(t); };
    if (!deps.getChannel) deps.getChannel = function () { return win ? win.channel : null; };
    var nextStreamId = 1;
    var fftSubs = new Map();
    var pcmSubs = new Map();
    var capture = null;
    var pendingStart = null;
    var disposed = false;

    function activeLogicalSource() {
      if (capture) return capture.logicalSource;
      if (pendingStart) return pendingStart.source;
      return null;
    }
    function busyError(api, activeSource) {
      var err = new Error(api + ' 正在以 ' + activeSource + ' 模式采集；请使用相同 source 或等待当前订阅结束');
      err.code = 'source-busy'; err.activeSource = activeSource;
      return err;
    }
    function unavailableResult(err) {
      var e = err instanceof Error ? err : new Error(String(err || 'audio 不可用'));
      var out = { available: false, error: String(e.message || e), getSnapshot: function () { return null; }, close: function () { return Promise.resolve(false); } };
      if (e.activeSource) out.activeSource = e.activeSource;
      return out;
    }
    function updateFftConfig() {
      if (!capture) return;
      var bins = 0, fps = 0;
      fftSubs.forEach(function (s) { if (s.bins > bins) bins = s.bins; if (s.fps > fps) fps = s.fps; });
      capture.fftMaxBins = bins; capture.fftMaxFps = fps;
    }
    function ringPush(cap, sample) {
      cap.fftRing[cap.fftRingPos] = sample;
      cap.fftRingPos = (cap.fftRingPos + 1) % FFT_SIZE;
      if (cap.fftRingCount < FFT_SIZE) cap.fftRingCount++;
    }
    function ringRead(cap) {
      var out = new Float32Array(FFT_SIZE);
      var start = (cap.fftRingPos - cap.fftRingCount + FFT_SIZE) % FFT_SIZE;
      for (var i = 0; i < cap.fftRingCount; i++) out[i] = cap.fftRing[(start + i) % FFT_SIZE];
      return out;
    }
    function handleFrame(frame) {
      var cap = capture;
      if (!cap || !frame || !frame.samples || !frame.frames) return;
      var sr = Number(frame.sampleRate) || cap.sampleRate || 48000;
      if (sr > 0) cap.sampleRate = sr;
      var samples = frame.samples, frames = frame.frames, at = frame.at || now();
      if (fftSubs.size) {
        for (var i = 0; i < frames; i++) ringPush(cap, (samples[i * 2] + samples[i * 2 + 1]) / 2);
        cap.newSinceFft += frames;
        if (cap.fftRingCount >= FFT_SIZE && cap.newSinceFft >= FFT_SIZE) {
          var interval = 1000 / Math.max(1, cap.fftMaxFps || 20);
          if (!cap.lastFftAt || (now() - cap.lastFftAt) >= interval - 2) {
            cap.lastFftAt = now();
            cap.newSinceFft = 0;
            cap.seq++;
            var fullBins = fftBinsFromMono(ringRead(cap), sr, cap.fftMaxBins || 64);
            var emittedAt = now();
            fftSubs.forEach(function (sub) {
              if (sub.closed) return;
              var due = sub.nextDue || 0;
              if (emittedAt + 1 < due) return;
              var iv = 1000 / Math.max(1, sub.fps);
              sub.nextDue = (due && due > emittedAt - iv * 2) ? due + iv : emittedAt + iv;
              var bins = downsampleBins(fullBins, sub.bins);
              var meta = { at: at, sentAt: emittedAt, receivedAt: now(), streamId: sub.streamId, seq: cap.seq, sampleRate: sr, channels: cap.captureChannels || 2, sourceUsed: cap.sourceUsed, fallback: !!cap.fallback, fallbackReason: cap.fallbackReason || '' };
              sub.lastSnapshot = { bins: bins.slice(), meta: copyMeta(meta) };
              if (sub.onData) { try { sub.onData(bins, meta); } catch (e) {} }
            });
          }
        }
      }
      if (pcmSubs.size) {
        pcmSubs.forEach(function (sub) {
          if (sub.closed) return;
          var target = Math.max(1, Math.round(sr * sub.chunkMs / 1000));
          var outCh = sub.channels;
          var want = target * outCh;
          for (var f = 0; f < frames; f++) {
            if (outCh === 1) sub.buf.push((samples[f * 2] + samples[f * 2 + 1]) / 2);
            else { sub.buf.push(samples[f * 2], samples[f * 2 + 1]); }
          }
          while (sub.buf.length >= want) {
            var chunk = sub.buf.splice(0, want);
            sub.seq++;
            var meta = { at: at, sentAt: now(), receivedAt: now(), streamId: sub.streamId, seq: sub.seq, sampleRate: sr, channels: outCh, frames: target, sourceUsed: cap.sourceUsed, fallback: !!cap.fallback };
            var pcm = new Float32Array(chunk);
            sub.lastSnapshot = { pcm: new Float32Array(pcm), meta: copyMeta(meta) };
            if (sub.onData) { try { sub.onData(pcm, meta); } catch (e) {} }
          }
        });
      }
    }
    function handleBackendError(err) {
      var cap = capture;
      if (!cap) return;
      capture = null;
      try { if (cap.backend && cap.backend.stop) Promise.resolve(cap.backend.stop()).catch(function () {}); } catch (e) {}
      var error = err instanceof Error ? err : new Error(String(err || 'audio 采集中断'));
      var list = [];
      fftSubs.forEach(function (s) { list.push(s); });
      pcmSubs.forEach(function (s) { list.push(s); });
      fftSubs.clear(); pcmSubs.clear();
      list.forEach(function (sub) {
        if (sub.closed) return;
        sub.closed = true;
        if (sub.onError) { try { sub.onError(error); } catch (e) {} }
        if (sub.onClosed) { try { sub.onClosed('error'); } catch (e) {} }
      });
    }
    function makeCapture(logicalSource, sourceUsed, fallback, fallbackReason, backend, meta) {
      return {
        logicalSource: logicalSource,
        sourceUsed: sourceUsed,
        fallback: !!fallback,
        fallbackReason: fallbackReason || '',
        backend: backend,
        sampleRate: Number(meta && meta.sampleRate) || 48000,
        captureChannels: 2,
        startedAt: now(),
        seq: 0, fftRing: new Float32Array(FFT_SIZE), fftRingPos: 0, fftRingCount: 0,
        newSinceFft: 0, lastFftAt: 0, fftMaxBins: 0, fftMaxFps: 0
      };
    }
    function startCapture(source) {
      if (source === 'netease') {
        var hpErr = null;
        var honeypot = createHoneypotBackend(deps, handleFrame, handleBackendError);
        return honeypot.start().then(function () {
          return makeCapture('netease', 'netease', false, '', honeypot, honeypot.meta());
        }, function (e) {
          hpErr = e;
          var loop = createLoopbackBackend(deps, handleFrame, handleBackendError);
          return loop.start().then(function () {
            return makeCapture('netease', 'system', true, 'Open Orpheus 音频数据通道不可用，回退系统 loopback: ' + String((e && e.message) || e), loop, loop.meta());
          }, function (e2) {
            throw new Error('audio 启动失败（honeypot: ' + String((e && e.message) || e) + '；system loopback: ' + String((e2 && e2.message) || e2) + '）');
          });
        });
      }
      var loop2 = createLoopbackBackend(deps, handleFrame, handleBackendError);
      return loop2.start().then(function () { return makeCapture('system', 'system', false, '', loop2, loop2.meta()); });
    }
    function ensureCapture(source) {
      if (disposed) return Promise.reject(new Error('audio 已释放'));
      if (capture) {
        if (capture.logicalSource !== source) return Promise.reject(busyError('audio', capture.logicalSource));
        return Promise.resolve(capture);
      }
      if (pendingStart) {
        if (pendingStart.source !== source) return Promise.reject(busyError('audio', pendingStart.source));
        return pendingStart.promise;
      }
      var p = startCapture(source).then(function (cap) {
        if (disposed) { try { if (cap.backend && cap.backend.stop) Promise.resolve(cap.backend.stop()).catch(function () {}); } catch (e) {} throw new Error('audio 已释放'); }
        capture = cap; return cap;
      }, function (e) { throw e; });
      pendingStart = { source: source, promise: p };
      return p.then(function (cap) { pendingStart = null; return cap; }, function (e) { pendingStart = null; throw e; });
    }
    function stopCapture() {
      var cap = capture; capture = null; pendingStart = null;
      if (!cap || !cap.backend) return Promise.resolve();
      return Promise.resolve().then(function () { return cap.backend.stop(); }).catch(function () {});
    }
    function makeSnapshotGetter(sub) {
      return function () {
        if (!sub.lastSnapshot) return null;
        if (sub.kind === 'fft') return { bins: sub.lastSnapshot.bins.slice(), meta: copyMeta(sub.lastSnapshot.meta) };
        return { pcm: new Float32Array(sub.lastSnapshot.pcm), meta: copyMeta(sub.lastSnapshot.meta) };
      };
    }
    function removeSub(kind, sub, reason) {
      if (!sub || sub.closed) return Promise.resolve(false);
      sub.closed = true;
      if (kind === 'fft') fftSubs.delete(sub.streamId); else pcmSubs.delete(sub.streamId);
      if (sub.onClosed) { try { sub.onClosed(reason || 'plugin'); } catch (e) {} }
      if (fftSubs.size === 0 && pcmSubs.size === 0) return stopCapture().then(function () { return true; });
      if (kind === 'fft') updateFftConfig();
      return Promise.resolve(true);
    }
    function openFFT(slug, options) {
      var o = options || {};
      if (o.source != null && o.source !== '' && o.source !== 'netease' && o.source !== 'system') {
        return Promise.reject(new Error('audio.fft source 仅支持 netease 或 system'));
      }
      var source = normalizeSource(o.source);
      var bins = clampInt(o.bins, MIN_BINS, MAX_BINS, 64);
      var fps = clampInt(o.fps, MIN_FPS, MAX_FPS, 20);
      if (disposed) return Promise.resolve(unavailableResult(new Error('audio 已释放')));
      var active = activeLogicalSource();
      if (active && active !== source) return Promise.resolve(unavailableResult(busyError('audio.fft', active)));
      return ensureCapture(source).then(function (cap) {
        if (disposed) return unavailableResult(new Error('audio 已释放'));
        var sub = { streamId: nextStreamId++, slug: String(slug || ''), kind: 'fft', bins: bins, fps: fps, source: source, onData: typeof o.onData === 'function' ? o.onData : null, onError: typeof o.onError === 'function' ? o.onError : null, onClosed: typeof o.onClosed === 'function' ? o.onClosed : null, closed: false, nextDue: 0, lastSnapshot: null };
        fftSubs.set(sub.streamId, sub);
        updateFftConfig();
        return {
          available: true, streamId: sub.streamId, bins: bins, fps: fps, source: source, sourceUsed: cap.sourceUsed,
          fallback: !!cap.fallback, fallbackReason: cap.fallbackReason || '', sampleRate: cap.sampleRate, channels: cap.captureChannels || 2,
          getSnapshot: makeSnapshotGetter(sub),
          close: function () { return removeSub('fft', sub, 'plugin'); }
        };
      }, function (e) {
        if (e && e.code === 'source-busy') {
          var err = busyError('audio.fft', e.activeSource);
          return unavailableResult(err);
        }
        return unavailableResult(e);
      });
    }
    function openStream(slug, options) {
      var o = options || {};
      if (o.source != null && o.source !== '' && o.source !== 'netease' && o.source !== 'system') {
        return Promise.reject(new Error('audio.stream source 仅支持 netease 或 system'));
      }
      if (o.channels != null && Number(o.channels) !== 1 && Number(o.channels) !== 2) {
        return Promise.reject(new Error('audio.stream channels 仅支持 1 或 2'));
      }
      var source = normalizeSource(o.source);
      var channels = Number(o.channels) === 2 ? 2 : 1;
      var chunkMs = clampInt(o.chunkMs, MIN_CHUNK_MS, MAX_CHUNK_MS, DEFAULT_CHUNK_MS);
      if (disposed) return Promise.resolve(unavailableResult(new Error('audio 已释放')));
      var active = activeLogicalSource();
      if (active && active !== source) return Promise.resolve(unavailableResult(busyError('audio.stream', active)));
      return ensureCapture(source).then(function (cap) {
        if (disposed) return unavailableResult(new Error('audio 已释放'));
        var sub = { streamId: nextStreamId++, slug: String(slug || ''), kind: 'pcm', channels: channels, chunkMs: chunkMs, source: source, buf: [], seq: 0, onData: typeof o.onData === 'function' ? o.onData : null, onError: typeof o.onError === 'function' ? o.onError : null, onClosed: typeof o.onClosed === 'function' ? o.onClosed : null, closed: false, lastSnapshot: null };
        pcmSubs.set(sub.streamId, sub);
        return {
          available: true, streamId: sub.streamId, channels: channels, chunkMs: chunkMs, format: 'f32le',
          sampleRate: cap.sampleRate, captureChannels: cap.captureChannels || 2, source: source, sourceUsed: cap.sourceUsed,
          fallback: !!cap.fallback, fallbackReason: cap.fallbackReason || '',
          getSnapshot: makeSnapshotGetter(sub),
          close: function () { return removeSub('pcm', sub, 'plugin'); }
        };
      }, function (e) {
        if (e && e.code === 'source-busy') {
          var err = busyError('audio.stream', e.activeSource);
          return unavailableResult(err);
        }
        return unavailableResult(e);
      });
    }
    function closeSlug(slug) {
      var who = String(slug || '');
      var jobs = [];
      fftSubs.forEach(function (sub) { if (sub.slug === who) jobs.push(removeSub('fft', sub, 'plugin')); });
      pcmSubs.forEach(function (sub) { if (sub.slug === who) jobs.push(removeSub('pcm', sub, 'plugin')); });
      return Promise.all(jobs).then(function () { return true; });
    }
    function dispose(reason) {
      if (disposed) return Promise.resolve();
      disposed = true;
      var jobs = [];
      fftSubs.forEach(function (sub) { jobs.push(removeSub('fft', sub, reason || 'host')); });
      pcmSubs.forEach(function (sub) { jobs.push(removeSub('pcm', sub, reason || 'host')); });
      var pending = pendingStart ? pendingStart.promise.catch(function () {}) : Promise.resolve();
      return Promise.all(jobs).then(function () { return pending; }).then(function () { return stopCapture(); });
    }
    var service = { openFFT: openFFT, openStream: openStream, closeSlug: closeSlug, dispose: dispose, status: function () { return { capture: capture ? { logicalSource: capture.logicalSource, sourceUsed: capture.sourceUsed, fallback: !!capture.fallback, fallbackReason: capture.fallbackReason, sampleRate: capture.sampleRate, channels: capture.captureChannels, fftSubscribers: fftSubs.size, pcmSubscribers: pcmSubs.size } : null }; } };
    try { if (win && typeof win.addEventListener === 'function') win.addEventListener('pagehide', function () { try { service.dispose('host'); } catch (e) {} }); } catch (e) {}
    return service;
  }

  var api = { createAudioService: createAudioService, fftBinsFromMono: fftBinsFromMono, downsampleBins: downsampleBins };
  if (typeof window !== 'undefined') window.__extrancmV2Audio = api;
})();
