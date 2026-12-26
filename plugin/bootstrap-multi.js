(async function () {
  "use strict";
  var input = __EXTRANCM_OPENORPHEUS_INPUT__;
  var out = window.__EXTRANCM_OPENORPHEUS_RESULTS__ = window.__EXTRANCM_OPENORPHEUS_RESULTS__ || { steps: [] };
  out.runtimeErrors = out.runtimeErrors || [];
  var pagePathLoc = ''; try { pagePathLoc = String(location.pathname || ''); } catch (e) {}
  var pageTarget = pagePathLoc.indexOf('/pub/subApp.html') >= 0 ? 'subApp' : (pagePathLoc.indexOf('/pub/app.html') >= 0 ? 'main' : pagePathLoc);
  out.pagePath = pagePathLoc;
  out.pageTarget = pageTarget;
  out.epoch = input.epoch == null ? null : input.epoch;

  try { window.addEventListener('error', function (e) { try { out.runtimeErrorDetails = out.runtimeErrorDetails || []; out.runtimeErrorDetails.push({ t: Date.now(), message: String(e.message || '').slice(0, 300), stack: String(e.error && e.error.stack || '').slice(0, 1200), filename: String(e.filename || '').slice(0, 200), lineno: e.lineno || null, colno: e.colno || null }); } catch (_) {} }); } catch (_) {}
  try { window.addEventListener('error', function (e) { try { out.runtimeErrors.push(String(e.message || e.error || e)); } catch (_) {} }); window.addEventListener('unhandledrejection', function (e) { try { out.runtimeErrors.push('unhandledrejection: ' + String(e.reason && (e.reason.stack || e.reason.message) || e.reason)); } catch (_) {} }); } catch (_) {}
  try { document.addEventListener('securitypolicyviolation', function (e) { try { out.spv = out.spv || []; out.spv.push({ blockedURI: String(e.blockedURI || '').slice(0, 300), violatedDirective: e.violatedDirective, effectiveDirective: e.effectiveDirective, sourceFile: String(e.sourceFile || '').slice(0, 200), lineNumber: e.lineNumber }); } catch (_) {} }); } catch (_) {}
  function mark(name, data) { out.steps.push(Object.assign({ t: Date.now(), name: name }, data || {})); }
  try {
    out.startedAt = Date.now();
    out.clientVersion = input.clientVersion || null;
    out.hijackProbe = window.__OO_HIJACK_PROBE__ === undefined ? null : window.__OO_HIJACK_PROBE__;
    out.startupProbe = window.__OO_STARTUP_PROBE__ === undefined ? null : window.__OO_STARTUP_PROBE__;
    out.startupReadyState = window.__OO_STARTUP_READYSTATE__ === undefined ? null : window.__OO_STARTUP_READYSTATE__;
    out.hijackModuleProbe = window.__OO_HIJACK_MODULE_PROBE__ === undefined ? null : window.__OO_HIJACK_MODULE_PROBE__;
    out.hijackModuleWrapped = window.__OO_HIJACK_MODULE_WRAPPED__ === undefined ? null : window.__OO_HIJACK_MODULE_WRAPPED__;
    out.hijackModuleLast = window.__OO_HIJACK_MODULE_LAST__ === undefined ? null : window.__OO_HIJACK_MODULE_LAST__;
    out.hijackRuleApplied = window.__OO_HIJACK_RULE_APPLIED__ === undefined ? null : window.__OO_HIJACK_RULE_APPLIED__;
    out.hijackRulesSelected = window.__OO_HIJACK_RULES_SELECTED__ === undefined ? null : window.__OO_HIJACK_RULES_SELECTED__;
    out.hijackRuleStats = window.__OO_HIJACK_RULE_STATS__ === undefined ? null : window.__OO_HIJACK_RULE_STATS__;
    out.webpackPushUrls = window.__OO_WEBPACK_PUSH_URLS__ === undefined ? null : window.__OO_WEBPACK_PUSH_URLS__;
    out.hijackRuleKey = window.__OO_HIJACK_RULE_KEY__ === undefined ? null : window.__OO_HIJACK_RULE_KEY__;
    out.hijackRuleId = window.__OO_HIJACK_RULE_ID__ === undefined ? null : window.__OO_HIJACK_RULE_ID__;
    out.hijackRuleModule = window.__OO_HIJACK_RULE_MODULE__ === undefined ? null : window.__OO_HIJACK_RULE_MODULE__;
    out.hijackRuleDelta = window.__OO_HIJACK_RULE_DELTA__ === undefined ? null : window.__OO_HIJACK_RULE_DELTA__;
    out.hijackRuleError = window.__OO_HIJACK_RULE_ERROR__ === undefined ? null : window.__OO_HIJACK_RULE_ERROR__;
    out.rnpDispatchHookCalls = window.__OO_HIJACK_RNP_HOOK_CALLS__ === undefined ? null : window.__OO_HIJACK_RNP_HOOK_CALLS__;
    out.rnpDispatchHookFirst = window.__OO_HIJACK_RNP_HOOK_FIRST__ === undefined ? null : window.__OO_HIJACK_RNP_HOOK_FIRST__;
    out.onProcessLyricsCalls = window.__OO_ON_PROCESS_LYRICS_CALLS__ === undefined ? null : window.__OO_ON_PROCESS_LYRICS_CALLS__;
    out.hijackActionFlags = { prepend: window.__OO_ACTION_PREPEND__ === undefined ? null : window.__OO_ACTION_PREPEND__, append: window.__OO_ACTION_APPEND__ === undefined ? null : window.__OO_ACTION_APPEND__, regex: window.__OO_ACTION_REGEX__ === undefined ? null : window.__OO_ACTION_REGEX__, replace: window.__OO_ACTION_REPLACE__ === undefined ? null : window.__OO_ACTION_REPLACE__ };
    out.webpackPushLog = window.__OO_WEBPACK_PUSH_LOG__ === undefined ? null : window.__OO_WEBPACK_PUSH_LOG__;
    out.webpackPushCount = window.__OO_WEBPACK_PUSH_LOG__ ? window.__OO_WEBPACK_PUSH_LOG__.length : null;
    out.webpackHookError = window.__OO_WEBPACK_HOOK_ERR__ === undefined ? null : window.__OO_WEBPACK_HOOK_ERR__;
    out.webpackRuntimePushCaptured = window.__OO_WEBPACK_RUNTIME_PUSH_CAPTURED__ === undefined ? null : window.__OO_WEBPACK_RUNTIME_PUSH_CAPTURED__;
    out.webpackPreRuntimeCount = window.__OO_WEBPACK_PRE_RUNTIME_COUNT__ === undefined ? null : window.__OO_WEBPACK_PRE_RUNTIME_COUNT__;
    out.webpackJsonpLength = window.webpackJsonp ? window.webpackJsonp.length : null;
    out.reactGlobals = { React: typeof window.React, ReactDOM: typeof window.ReactDOM };
  try { out.resources = performance.getEntriesByType('resource').map(function (e) { return e.name; }).filter(function (n) { return n.indexOf('orpheus:') === 0; }).slice(0, 200); out.scriptSrcs = Array.prototype.map.call(document.scripts || [], function (s) { return s.src || ''; }).filter(Boolean).slice(0, 100); } catch (e) {}
    out.channelPresent = !!(window.channel && typeof window.channel.call === 'function');
    function findDvaStore() {
      try {
        var rootEl = document.querySelector('#root') || document.body;
        if (!rootEl) return null;
        var rootFiber = null;
        try { rootFiber = rootEl._reactRootContainer && rootEl._reactRootContainer._internalRoot && rootEl._reactRootContainer._internalRoot.current; } catch (e) {}
        if (!rootFiber) {
          var keys = Object.keys(rootEl);
          for (var ki = 0; ki < keys.length; ki++) {
            if (keys[ki].indexOf('__reactContainer$') !== 0) continue;
            var r = rootEl[keys[ki]];
            rootFiber = r && r.stateNode && r.stateNode.current ? r.stateNode.current : r;
            if (rootFiber) break;
          }
        }
        if (!rootFiber) return null;
        var stack = [rootFiber]; var seen = 0;
        while (stack.length && seen < 5000) {
          var f = stack.pop(); seen++; if (!f) continue;
          try {
            var mp = f.memoizedProps;
            if (mp) {
              var cands = [mp.store, mp.value, mp.app && mp.app._store, f.stateNode && f.stateNode.store];
              for (var ci = 0; ci < cands.length; ci++) { var c = cands[ci]; if (c && typeof c.getState === 'function' && typeof c.dispatch === 'function' && c.getState() && c.getState().playing) return c; }
            }
          } catch (e) {}
          try { if (f.child) stack.push(f.child); if (f.sibling) stack.push(f.sibling); } catch (e) {}
        }
      } catch (e) {}
      return null;
    }
    try {
      var probeStore = findDvaStore();
      if (probeStore) {
        var pstate = probeStore.getState();
        var pplaying = pstate.playing || {};
        out.storeProbe = { found: true, stateKeys: Object.keys(pstate).slice(0, 30), playingKeys: Object.keys(pplaying).slice(0, 60), playingState: pplaying.playingState, playId: pplaying.playId || null, curTrackType: typeof pplaying.curTrack, resourceTrackId: pplaying.resourceTrackId || null, hasCurPlaying: !!pplaying.curPlaying, volume: pplaying.playingVolume };
      } else { out.storeProbe = { found: false }; }
    } catch (e) { out.storeProbe = { error: String(e && e.stack || e) }; }
    out.legacyNativeCmderType = typeof window.legacyNativeCmder;
    out.webpackJsonpPresent = !!(window.webpackJsonp && Array.isArray(window.webpackJsonp));
    out.fetchLog = [];
    var origFetch = window.fetch;
    function headersPlain(input) {
      var h = {};
      try {
        if (!input) return h;
        if (typeof input.forEach === 'function' && !Array.isArray(input)) input.forEach(function (v, k) { h[String(k)] = String(v); });
        else if (Array.isArray(input)) input.forEach(function (p) { if (p && p.length === 2) h[String(p[0])] = String(p[1]); });
        else Object.keys(input).forEach(function (k) { h[String(k)] = String(input[k]); });
      } catch (e) {}
      return h;
    }
    function networkFetchViaChannel(req) {
      return new Promise(function (resolve, reject) {
        var done = false;
        var timer = setTimeout(function () { if (done) return; done = true; out.networkFetchTimeouts = (out.networkFetchTimeouts || []).concat([String(req.url).slice(0, 200)]); reject(new TypeError('Failed to fetch')); }, 15000);
        try {
          window.channel.call('network.fetch', function () {
            if (done) return; done = true; clearTimeout(timer);
            var a = Array.prototype.slice.call(arguments);
            var r = a.length && Array.isArray(a[0]) ? a[0][0] : a[0];
            if (r && typeof r.status === 'number' && typeof r.blob === 'string') { if (r.status === 0) out.networkFetchZero = (out.networkFetchZero || []).concat([{ url: String(req.url).slice(0, 200), code: r.code, error: String(r.error || '').slice(0, 300), blobLen: r.blob.length }]); resolve(r); } else { out.networkFetchBadShape = (out.networkFetchBadShape || []).concat([String(req.url).slice(0, 200)]); reject(new TypeError('Failed to fetch')); }
          }, [req]);
        } catch (e) { done = true; clearTimeout(timer); reject(e); }
      });
    }
    function headerLookup(headers, wanted) {
      if (!headers) return '';
      var want = String(wanted).toLowerCase();
      for (var k in headers) if (Object.prototype.hasOwnProperty.call(headers, k) && String(k).toLowerCase() === want) return String(headers[k]);
      return '';
    }
    function isBinaryContentType(ct) {
      var x = String(ct || '').toLowerCase().split(';')[0].trim();
      return /^application\/(octet-stream|zip|x-zip|gzip|pdf)$|^(image|audio|video|font)\//.test(x);
    }
    function responseFromBridge(res) {
      var status = Number(res && res.status) || 0; if (!status) throw new TypeError('Failed to fetch');
      var hd = new Headers();
      if (res.headers && typeof res.headers === 'object') Object.keys(res.headers).forEach(function (k) { if (/^(content-length|content-encoding|transfer-encoding)$/i.test(k)) return; try { hd.set(String(k), String(res.headers[k])); } catch (e) {} });
      var bin = atob(String(res.bodyBase64 || ''));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(bytes, { status: status, headers: hd });
    }
    function bridgeNetFetch(parsed, method, hs, body) {
      out.bridgeNetFetchCalls = (out.bridgeNetFetchCalls || 0) + 1;
      var o = { method: method, headers: hs };
      if (body != null && method !== 'GET' && method !== 'HEAD') o.body = byteStringOrString(body);
      return bridgeRequest('netFetch', [parsed.href, o]).then(responseFromBridge);
    }
    function proxyFetchViaNetwork(input, init) {
      out.proxyStart = (out.proxyStart || 0) + 1;
      var u = typeof input === 'string' ? input : (input && input.url) || String(input);
      var parsed = null; try { parsed = new URL(u, location.href); } catch (e) {}
      if (!parsed || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) return Promise.reject(new TypeError('Failed to fetch'));
      if (init && init.mode === 'no-cors') return Promise.reject(new TypeError('Failed to fetch'));
      if (init && init.signal && init.signal.aborted) return Promise.reject(new DOMException('The user aborted a request.', 'AbortError'));
      var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var hs = {};
      if (input && input.headers) Object.assign(hs, headersPlain(input.headers));
      if (init && init.headers) Object.assign(hs, headersPlain(init.headers));
      var body = init && init.body;
      if (body != null && typeof body !== 'string') { try { body = JSON.stringify(body); } catch (e) {} }
      var req = { url: parsed.href, method: method, headers: hs, retryCount: 0 };
      if (body != null && method !== 'GET' && method !== 'HEAD') req.body = byteStringOrString(body);
      function fromChannel(r) {
        var status = Number(r.status) || 0; if (!status) throw new TypeError('Failed to fetch');
        var blob = String(r.blob == null ? '' : r.blob);
        var expected = Number(headerLookup(r.headers, 'content-length')) || 0;
        if (out.bridgePresent && expected > 0) {
          var actual = 0;
          try { actual = new TextEncoder().encode(blob).byteLength; } catch (e) { actual = blob.length; }
          if (actual !== expected) {
            out.bridgeNetFetchLengthMismatch = (out.bridgeNetFetchLengthMismatch || 0) + 1;
            return bridgeNetFetch(parsed, method, hs, body);
          }
        }
        var hd = new Headers();
        if (r.headers && typeof r.headers === 'object') Object.keys(r.headers).forEach(function (k) { if (/^(content-length|content-encoding|transfer-encoding)$/i.test(k)) return; try { hd.set(String(k), String(r.headers[k])); } catch (e) {} });
        if (!hd.has('content-type') && blob && /^\s*[\[{]/.test(blob)) { try { hd.set('content-type', 'application/json'); } catch (e) {} }
        return new Response(blob, { status: status, headers: hd });
      }
      var promise;
      if (method === 'GET' && out.bridgePresent) {
        promise = networkFetchViaChannel({ url: parsed.href, method: 'HEAD', headers: hs, retryCount: 0 }).then(function (hr) {
          if (isBinaryContentType(headerLookup(hr.headers, 'content-type'))) {
            out.bridgeNetFetchHeadHits = (out.bridgeNetFetchHeadHits || 0) + 1;
            return bridgeNetFetch(parsed, method, hs, body);
          }
          return null;
        }).catch(function () { return null; }).then(function (bridged) {
          return bridged || networkFetchViaChannel(req).then(fromChannel);
        });
      } else {
        promise = networkFetchViaChannel(req).then(fromChannel);
      }
      if (init && init.signal) { var sig = init.signal; promise = Promise.race([promise, new Promise(function (_, reject) { if (sig.aborted) reject(new DOMException('The user aborted a request.', 'AbortError')); else sig.addEventListener('abort', function () { reject(new DOMException('The user aborted a request.', 'AbortError')); }, { once: true }); })]); }
      return promise;
    }

    function byteStringOrString(v) { return typeof v === 'string' ? v : String(v); }
    function hostNetFetch(url, opts) {
      opts = opts || {};
      var method = String(opts.method || 'GET').toUpperCase();
      var hs = headersPlain(opts.headers || {});
      var body = opts.body; if (body != null && typeof body !== 'string') { try { body = JSON.stringify(body); } catch (e) {} }
      var req = { url: String(url), method: method, headers: hs, retryCount: 0 };
      if (body != null && method !== 'GET' && method !== 'HEAD') req.body = body;
      return networkFetchViaChannel(req).then(function (r) {
        var status = Number(r.status) || 0;
        if (!status) throw new Error(r.error || 'network.fetch failed');
        var blob = typeof r.blob === 'string' ? r.blob : '';
        var text = blob.slice(0, 200000);
        var hdr = r.headers && typeof r.headers === 'object' ? r.headers : {};
        var ct = hdr['content-type'] || hdr['Content-Type'] || '';
        var out = { ok: status >= 200 && status < 300, status: status, contentType: ct, size: (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(blob).length : blob.length), text: text, bodyBase64: null, json: null };
        if (opts.responseType === 'json') { try { out.json = JSON.parse(blob); } catch (e) {} }
        if (opts.responseType === 'base64') { try { out.bodyBase64 = btoa(unescape(encodeURIComponent(blob))); out.text = ''; } catch (e) {} }
        return out;
      });
    }
    try {
      window.fetch = function (input, init) {
        var u = typeof input === 'string' ? input : (input && input.url) || String(input);
        return origFetch.apply(window, arguments).then(function (resp) {
          if (out.fetchLog.length < 500) out.fetchLog.push({ url: String(u).slice(0, 300), status: resp.status, ok: resp.ok });
          return resp;
        }, function (err) {
          if (out.fetchLog.length < 500) out.fetchLog.push({ url: String(u).slice(0, 300), error: String(err && err.name || '') + ': ' + String(err && err.message || err) });
          return proxyFetchViaNetwork(input, init).then(function (resp) {
            if (out.fetchLog.length < 500) out.fetchLog.push({ url: String(u).slice(0, 300), via: 'network.fetch', status: resp.status, ok: resp.ok });
            return resp;
          }).catch(function (proxyErr) {
            if (out.fetchLog.length < 500) out.fetchLog.push({ url: String(u).slice(0, 300), proxyError: String(proxyErr && proxyErr.name || '') + ': ' + String(proxyErr && proxyErr.message || proxyErr), proxyStack: String(proxyErr && proxyErr.stack || '').slice(0, 800) });
            out.proxyFailedInit = out.proxyFailedInit || []; out.proxyFailedInit.push({ url: String(u).slice(0, 200), hasInit: !!init, initKeys: init ? Object.keys(init) : null, mode: init && init.mode || null, method: init && init.method || null, signal: !!(init && init.signal), aborted: !!(init && init.signal && init.signal.aborted), stack: String(proxyErr && proxyErr.stack || '').slice(0, 800) });
            throw err;
          });
        });
      };
    } catch (e) { out.fetchWrapError = String(e); }
    // MaterialYouTheme and RefinedNowPlayingNext create a canvas, draw a cover image,
    // then call getImageData. Cover images use orpheus://cache/... (cross-origin for
    // the page), which taints the canvas. The public music.126.net CDN allows CORS,
    // so load cover candidates from the unwrapped https URL with crossOrigin=anonymous.
    // RNP 3.0.2 reads `.n-single .cdimg img` (now-playing/lyrics cover) for its accent
    // palette; without it the derived --rnp-accent-color-* vars are missing and both
    // lyric colors and the progress bar (rgba(var(--rnp-accent-color-shade-2-rgb))) fail.
    var coverCorsState = out.coverCors = { candidates: 0, rewritten: 0, crossOriginSet: 0, loaded: 0, errors: [] };
    var coverCorsPending = [];
    var COVER_IMAGE_SELECTOR = '#page_pc_mini_bar img, #VINYL_COVER_ELEMENT_ID img, .cover-container-rotate img, .cover-area img, .TrackInfoContainer img, .n-single .cdimg img';
    function coverCorsNormalize(raw) {
      var s = String(raw || '');
      if (!s) return null;
      var inner = null;
      var wasCache = s.indexOf('orpheus://cache/?') === 0;
      if (wasCache) inner = s.slice('orpheus://cache/?'.length);
      else if (/^https?:\/\//i.test(s)) inner = s;
      if (!inner) return null;
      try {
        if (/^http:\/\//i.test(inner)) inner = 'https://' + inner.slice(7);
        var u = new URL(inner);
        if (!/(^|\.)music\.126\.net$/i.test(u.hostname)) return null;
        return { url: inner, wasCache: wasCache };
      } catch (e) { return null; }
    }
    function coverCorsPromote(img) {
      try {
        if (!img || img.tagName !== 'IMG' || img.__bnmCoverCorsFailed) return false;
        var src = img.getAttribute('src') || img.src || '';
        var n = coverCorsNormalize(src);
        if (!n) return false;
        coverCorsState.candidates++;
        var needsReload = n.wasCache && img.src !== n.url;
        var setCross = img.crossOrigin !== 'anonymous';
        if (setCross) { try { img.crossOrigin = 'anonymous'; coverCorsState.crossOriginSet++; } catch (e) {} }
        if (!needsReload && !setCross) return false;
        if (!needsReload && !n.wasCache) needsReload = true;
        var oldSrc = img.src;
        coverCorsPending.push(new Promise(function (resolve) {
          var done = false;
          function finish(ok) { if (done) return; done = true; if (ok) coverCorsState.loaded++; resolve(); }
          img.addEventListener('load', function () { finish(true); }, { once: true });
          img.addEventListener('error', function () {
            img.__bnmCoverCorsFailed = true;
            coverCorsState.errors.push({ url: n.url.slice(0, 200), err: 'load-error' });
            try { img.crossOrigin = null; img.src = oldSrc; } catch (e) {}
            finish(false);
          }, { once: true });
          setTimeout(function () { finish(false); }, 5000);
        }));
        try { img.src = n.url; } catch (e) { coverCorsState.errors.push({ url: n.url.slice(0, 200), err: String(e).slice(0, 200) }); return false; }
        coverCorsState.rewritten++;
        return true;
      } catch (e) { coverCorsState.errors.push({ url: '', err: String(e).slice(0, 200) }); return false; }
    }
    function coverCorsPromoteAll(root) {
      try { var nodes = (root || document).querySelectorAll(COVER_IMAGE_SELECTOR); for (var i = 0; i < nodes.length; i++) coverCorsPromote(nodes[i]); } catch (e) { coverCorsState.errors.push({ url: 'selector', err: String(e).slice(0, 200) }); }
    }
    try {
      var coverSrcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
      if (coverSrcDesc && coverSrcDesc.get && coverSrcDesc.set) {
        Object.defineProperty(HTMLImageElement.prototype, 'src', {
          configurable: true, enumerable: coverSrcDesc.enumerable,
          get: coverSrcDesc.get,
          set: function (value) {
            try { if (this.matches && this.matches(COVER_IMAGE_SELECTOR)) { var cn = coverCorsNormalize(value); if (cn) { try { this.crossOrigin = 'anonymous'; coverCorsState.crossOriginSet++; } catch (e) {} if (cn.wasCache) value = cn.url; } } } catch (e) {}
            return coverSrcDesc.set.call(this, value);
          }
        });
      }
      var coverOrigSetAttr = Element.prototype.setAttribute;
      Element.prototype.setAttribute = function (name, value) {
        try { if (this && this.tagName === 'IMG' && String(name).toLowerCase() === 'src' && this.matches && this.matches(COVER_IMAGE_SELECTOR)) { var an = coverCorsNormalize(value); if (an) { try { this.crossOrigin = 'anonymous'; coverCorsState.crossOriginSet++; } catch (e) {} if (an.wasCache) value = an.url; } } } catch (e) {}
        return coverOrigSetAttr.call(this, name, value);
      };
      coverCorsPromoteAll(document);
      var coverCorsObserver = new MutationObserver(function () { coverCorsPromoteAll(document); });
      try { coverCorsObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] }); } catch (e) {}
    } catch (e) { out.coverCorsError = String(e && e.stack || e); }
    try { var origWarn = console.warn; console.warn = function () { try { out.consoleWarnings = out.consoleWarnings || []; out.consoleWarnings.push(Array.prototype.slice.call(arguments).map(String).join(' ').slice(0, 1000)); } catch (_) {} return origWarn.apply(console, arguments); }; } catch (e) {}
    try { out.cspMeta = Array.prototype.map.call(document.querySelectorAll('meta[http-equiv]'), function (m) { return m.getAttribute('http-equiv') + '=' + String(m.content).slice(0, 500); }).join(' | ').slice(0, 2000); } catch (e) {}
    try { out.appConf = window.APP_CONF ? JSON.stringify(window.APP_CONF).slice(0, 500) : null; } catch (e) {}
    out.locationAtProbe = location.href;
    try {
      var probeStore2 = findDvaStore();
      if (probeStore2) {
        var ps2 = probeStore2.getState(); var pl2 = ps2.playing || {}; var ct2 = pl2.curTrack; var cp2 = pl2.curPlaying;
        out.storeProbe2 = { curTrackPreview: ct2 && typeof ct2 === 'object' ? { id: ct2.id, name: ct2.name, duration: ct2.duration, arCount: ct2.ar && ct2.ar.length, alName: ct2.al && ct2.al.name } : ct2, curTrackKeys: ct2 && typeof ct2 === 'object' ? Object.keys(ct2).slice(0, 20) : null, curPlayingKeys: cp2 && typeof cp2 === 'object' ? Object.keys(cp2).slice(0, 20) : null, curPlayingTrackId: cp2 && cp2.resourceTrackId || null, playingListKeys: ps2.playingList ? Object.keys(ps2.playingList).slice(0, 20) : null };
      }
    } catch (e) { out.storeProbe2Error = String(e && e.stack || e); }
    try {
      var ln = window.legacyNativeCmder;
      out.legacyProbe = { keys: Object.keys(ln).slice(0, 40), callType: typeof ln.call, appendType: typeof ln.appendRegisterCall, adapter: !!ln._envAdapter, adapterCall: !!(ln._envAdapter && typeof ln._envAdapter.callAdapter === 'function') };
      if (ln && typeof ln.call === 'function') {
        await new Promise(function (resolve) { var done = false; var fin = function (v) { if (done) return; done = true; out.legacyGetPlayedTime = v; resolve(); }; try { ln.call('audioplayer.getPlayedTime', { playId: (probeStore2 && probeStore2.getState().playing && probeStore2.getState().playing.playId) || '' }, fin); } catch (e) { out.legacyGetPlayedTimeError = String(e && e.stack || e); resolve(); } setTimeout(function () { if (!done) { done = true; out.legacyGetPlayedTimeTimeout = true; resolve(); } }, 2000); });
      }
    } catch (e) { out.legacyProbeError = String(e && e.stack || e); }
    try {
      var pg = probeStore2 && probeStore2.getState().playing || {};
      var chpt = await callRaw('audioplayer.getPlayedTime', { playId: pg.playId || '' });
      out.channelGetPlayedTime = chpt;
    } catch (e) { out.channelGetPlayedTimeError = String(e && e.stack || e); }
    var originalConsoleError = console.error;
    console.error = function () { try { out.consoleErrors = out.consoleErrors || []; out.consoleErrors.push(Array.prototype.slice.call(arguments).map(String).join(' ').slice(0, 2000)); } catch (_) {} return originalConsoleError.apply(console, arguments); };
    out.channelCalls = [];
    try {
      var originalChannelCall = window.channel.call;
      window.channel.call = function (cmd) { if (out.channelCalls.length < 200) out.channelCalls.push(String(cmd)); return originalChannelCall.apply(window.channel, arguments); };
    } catch (e) { out.channelPatchError = String(e && e.stack || e); }
    function callRaw() {
      var cmd = arguments[0];
      var args = Array.prototype.slice.call(arguments, 1);
      return new Promise(function (resolve, reject) {
        var done = false;
        var timer = setTimeout(function () {
          if (done) return;
          done = true;
          reject(new Error('channel.call timeout: ' + cmd));
        }, 10000);
        try {
          window.channel.call(cmd, function () {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve(Array.prototype.slice.call(arguments));
          }, args);
        } catch (e) { done = true; clearTimeout(timer); reject(e); }
      });
    }
    var ncm = {
      version: input.clientVersion || null,
      call: function () { return callRaw.apply(null, arguments).then(function (r) { return r.length > 1 ? r : r[0]; }); },
      callRaw: callRaw,
      on: function (event, handler) { try { window.channel.registerCall(event, handler); return function () {}; } catch (e) { return function () {}; } },
      getNCMVersion: function () { return input.clientVersion || null; },
      openUrl: function (u) { try { window.channel.call('os.navigateExternal', function () {}, [String(u || '')]); return true; } catch (e) { return false; } }
    };
    function getPlaybackSnapshot() {
      try {
        var st = findDvaStore(); if (!st) return null;
        var state = st.getState(); var playing = state && state.playing ? state.playing : null;
        if (!playing) return null;
        return { store: st, state: state, playing: playing };
      } catch (e) { return null; }
    }
    function parseMaybe(v) { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return null; } }
    function buildPlayingSong(playing) {
      if (!playing) return null;
      var track = parseMaybe(playing.curTrack);
      if (!track && playing.resourceTrackId) track = { id: playing.resourceTrackId, name: playing.resourceName, duration: (playing.resourceDuration || 0) * 1000 };
      if (!track || typeof track !== 'object' || !track.id) return null;
      var artists = parseMaybe(playing.resourceArtists);
      return { data: track, from: { fm: false }, artists: Array.isArray(artists) ? artists : (track.artists || null), playId: playing.playId || null, state: playing.playingState, volume: playing.playingVolume };
    }
    var playbackProgress = { playId: null, current: 0, duration: 0, ratio: 0, updatedAt: 0 };
    function refreshPlaybackProgress() {
      try {
        var snap = getPlaybackSnapshot(); if (!snap || !snap.playing.curTrack) return;
        var p = snap.playing; var pid = String(p.playId || '');
        var song = buildPlayingSong(p); var durMs = song && song.data && song.data.duration ? Number(song.data.duration) : 0;
        callRaw('audioplayer.getPlayedTime', { playId: pid }).then(function (r) {
          var v = Array.isArray(r) ? r[0] : r;
          if (v && typeof v.playedTime === 'number') { var cur = Math.max(0, Number(v.playedTime) || 0); playbackProgress = { playId: pid || null, current: cur, duration: durMs / 1000, ratio: durMs > 0 ? Math.min(1, cur / (durMs / 1000)) : 0, updatedAt: Date.now() }; }
        }).catch(function () {});
      } catch (e) {}
    }
    setInterval(function () { refreshPlaybackProgress(); }, 1000);
    ncm.getPlayingSong = function () { var snap = getPlaybackSnapshot(); return snap ? buildPlayingSong(snap.playing) : null; };
    ncm.getPlaying = function () { var song = ncm.getPlayingSong(); if (!song || !song.data) return null; return { id: song.data.id, title: song.data.name, type: 'normal' }; };
    ncm.getPlayingProgress = function () {
      var snap = getPlaybackSnapshot(); if (!snap) return null;
      var song = buildPlayingSong(snap.playing); if (!song) return null;
      var pid = String(snap.playing.playId || '');
      if (playbackProgress.playId !== pid) { playbackProgress = { playId: pid || null, current: 0, duration: 0, ratio: 0, updatedAt: 0 }; refreshPlaybackProgress(); }
      var durMs = song.data && song.data.duration ? Number(song.data.duration) : 0;
      return { playId: pid || null, current: playbackProgress.current, position: playbackProgress.current, duration: durMs / 1000, ratio: durMs > 0 ? Math.min(1, playbackProgress.current / (durMs / 1000)) : playbackProgress.ratio, updatedAt: playbackProgress.updatedAt };
    };
    ncm.getPlaybackState = function () {
      var snap = getPlaybackSnapshot(); if (!snap) return { state: 'unknown', playingState: null, volume: null, playId: null };
      var p = snap.playing || {}; var n = p.curTrack ? Number(p.playingState) : null;
      var name = n === 2 ? 'playing' : n === 1 ? 'paused' : n === 0 ? 'stopped' : n === -1 ? 'ended' : 'unknown';
      return { state: name, playingState: isFinite(n) ? n : null, volume: p.playingVolume != null ? p.playingVolume : null, playId: p.playId || null };
    };
    function dispatchPlayback(type, payload) {
      var snap = getPlaybackSnapshot(); if (!snap) return false;
      try { snap.store.dispatch(payload === undefined ? { type: type } : { type: type, payload: payload }); return true; } catch (e) { return false; }
    }
    ncm.play = function () { return dispatchPlayback('playing/resume', { triggerScene: 'unknown' }); };
    ncm.pause = function () { return dispatchPlayback('playing/pause'); };
    ncm.togglePlay = function () { var snap = getPlaybackSnapshot(); var n = snap ? Number(snap.playing.playingState) : null; return n === 2 ? ncm.pause() : ncm.play(); };
    ncm.next = function () { return dispatchPlayback('playingList/jump2Track', { flag: 1, type: 'call', triggerScene: 'unknown' }); };
    ncm.prev = function () { return dispatchPlayback('playingList/jump2Track', { flag: -1, type: 'call', triggerScene: 'unknown' }); };
    ncm.dispatch = function (type, payload) { return dispatchPlayback(type, payload); };
    ncm.seek = function (seconds) {
      var snap = getPlaybackSnapshot(); if (!snap) return false;
      var song = buildPlayingSong(snap.playing); var durMs = song && song.data && song.data.duration ? Number(song.data.duration) : 0;
      var sec = Number(seconds); if (!isFinite(sec) || sec < 0) return false;
      if (durMs > 0) sec = Math.min(durMs / 1000, sec);
      if (!dispatchPlayback('playing/setPlayingPosition', { duration: sec })) return false;
      playbackProgress.current = sec; playbackProgress.updatedAt = Date.now(); playbackProgress.playId = snap.playing.playId || playbackProgress.playId;
      setTimeout(function () { refreshPlaybackProgress(); }, 300);
      return true;
    };
    var app = {
      getDataPath: function () { return Promise.resolve(input.dataPath || ''); },
      readConfig: function (key, def) { return bridgeRequest('appConfigRead', [String(key == null ? '' : key), def === undefined ? null : def]); },
      writeConfig: function (key, value) { return bridgeRequest('appConfigWrite', [String(key == null ? '' : key), value]).then(function (r) { return r === true; }); },
      getNCMVersion: ncm.getNCMVersion,
      getVersion: function () { return input.clientVersion || null; },
      getSucceededHijacks: function () { try { var st = window.__OO_HIJACK_RULE_STATS__ || {}; return Object.keys(st).filter(function (k) { return st[k] && st[k].applied > 0; }); } catch (e) { return []; } },
      openFileDialog: function (filter, initialDir) { return bridgeRequest('openFileDialog', [filter == null ? '' : String(filter), initialDir == null ? '' : String(initialDir)]); },
      exec: function (cmd, elevate, showWindow) { return bridgeRequest('exec', [String(cmd || ''), !!elevate, !!showWindow]).then(function (r) { return r === true || !!r; }).catch(function () { return false; }); },
      reloadPlugins: function () { return true; }
    };
    var utils = {
      delay: function (ms) { return new Promise(function (r) { setTimeout(r, ms || 0); }); },
      waitForElement: function (sel, interval, parent) {
        var ms = Number(interval) > 0 ? Number(interval) : 100;
        var root = parent || document;
        return new Promise(function (resolve) {
          var t = setInterval(function () { try { var el = root.querySelector(sel); if (el) { clearInterval(t); resolve(el); } } catch (e) {} }, ms);
        });
      },
      waitForFunction: function (fn, interval) {
        var ms = Number(interval) > 0 ? Number(interval) : 100;
        return new Promise(function (resolve) {
          var t = setInterval(function () { try { var v = fn(); if (v) { clearInterval(t); resolve(v); } } catch (e) {} }, ms);
        });
      },
      debounce: function (fn, ms) { var t = null; return function () { var args = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, args); }, ms || 200); }; }
    };
    var bridgeApi = window.__bnmCompatBridge;
    out.bridgePresent = !!(bridgeApi && typeof bridgeApi.request === 'function');
    out.syncBridgePresent = !!(bridgeApi && typeof bridgeApi.requestSync === 'function');
    out.nativeReads = [];
    function bridgeRequestSync(op, args) {
      if (!out.syncBridgePresent) throw new Error('__bnmCompatBridge.requestSync is not available');
      return bridgeApi.requestSync(op, args || []);
    }
    function bridgeRequest(op, args) {
      if (!out.bridgePresent) return Promise.reject(new Error('__bnmCompatBridge is not available'));
      return Promise.resolve(bridgeApi.request(op, args || []));
    }
    function dataUrlToBlob(dataUrl) {
      var s = String(dataUrl || '');
      var comma = s.indexOf(',');
      if (comma < 0) throw new Error('readFile: invalid file data URL');
      var bin = atob(s.slice(comma + 1));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes]);
    }
    function bytesToBase64(bytes) {
      var out = '';
      var step = 0x8000;
      for (var i = 0; i < bytes.length; i += step) out += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
      return btoa(out);
    }
    function writeBytes(p, bytes) {
      return bridgeRequest('writeFileBase64', [String(p), bytesToBase64(bytes)]).then(function () { return true; });
    }
    var fileSystem = {
      exists: function (p) { return bridgeRequest('exists', [String(p)]); },
      mkdir: function (p) { return bridgeRequest('mkdir', [String(p)]); },
      writeFileText: function (p, t) { return bridgeRequest('writeFileText', [String(p), t == null ? '' : String(t)]); },
      writeFile: function (p, c) {
        if (typeof c === 'string') return bridgeRequest('writeFileText', [String(p), c]).then(function () { return true; });
        try {
          var isBlob = (typeof Blob !== 'undefined' && c instanceof Blob);
          var isBuffer = (typeof ArrayBuffer !== 'undefined' && (c instanceof ArrayBuffer || ArrayBuffer.isView(c)));
          if (isBlob) return c.arrayBuffer().then(function (buf) { return writeBytes(p, new Uint8Array(buf)); });
          if (isBuffer) return writeBytes(p, c instanceof ArrayBuffer ? new Uint8Array(c) : new Uint8Array(c.buffer, c.byteOffset, c.byteLength));
          if (c && typeof c.arrayBuffer === 'function') return c.arrayBuffer().then(function (buf) { return writeBytes(p, new Uint8Array(buf)); });
        } catch (e) {}
        return Promise.resolve(false);
      },
      readFileText: function (p) { return bridgeRequest('readFileText', [String(p)]); },
      readFile: function (p) { return bridgeRequest('mountFile', [String(p)]).then(dataUrlToBlob); },
      unzip: function (zip, dest) { return bridgeRequest('unzip', [String(zip), dest || (String(zip) + '_extracted/')]); },
      readDir: function (p) { return bridgeRequest('readDir', [String(p)]); },
      remove: function (p) { return bridgeRequest('remove', [String(p)]); },
      rename: function (p, d) { return bridgeRequest('rename', [String(p), String(d)]); },
      mountFile: function (p) { return bridgeRequest('mountFile', [String(p)]); }
    };
    function makeDom(tag, settings) {
      var node = document.createElement(tag);
      if (settings) {
        Object.keys(settings).forEach(function (k) {
          if (k === 'class' && Array.isArray(settings[k])) node.className = settings[k].join(' ');
          else if (k === 'innerText') node.innerText = settings[k];
          else if (k === 'style' && typeof settings[k] === 'object') Object.assign(node.style, settings[k]);
          else node.setAttribute(k, settings[k]);
        });
      }
      for (var i = 2; i < arguments.length; i++) { var child = arguments[i]; if (child === null || child === undefined) continue; node.appendChild(typeof child === 'object' ? child : document.createTextNode(String(child))); }
      return node;
    }
    window.dom = window.dom || makeDom;
    out.reactInfoBefore = { ReactVersion: window.React && window.React.version || null, ReactDOMVersion: window.ReactDOM && window.ReactDOM.version || null, hType: typeof window.h, hIsReactCreate: !!(window.React && window.h === window.React.createElement), fIsReactFragment: !!(window.React && window.f === window.React.Fragment) };
    try { if (window.React) { window.h = window.React.createElement; window.f = window.React.Fragment; } } catch (e) { out.hfSetError = String(e); }
    out.reactInfoAfter = { hIsReactCreate: !!(window.React && window.h === window.React.createElement), fIsReactFragment: !!(window.React && window.f === window.React.Fragment) };
    try {
      var pe = window.React.createElement('div', null, 'x');
      out.reactElemProbe = { keys: Object.keys(pe), types: Object.keys(pe).map(function (k) { return k + ':' + typeof pe[k]; }), symForType: typeof Symbol.for, symVal: String(Symbol.for('react.element')), elemType: typeof pe.$$typeof, elemTypeStr: String(pe.$$typeof), eq: pe.$$typeof === Symbol.for('react.element'), json: JSON.stringify(pe).slice(0, 200), tag: Object.prototype.toString.call(pe) };
    } catch (e) { out.reactElemProbeError = String(e && e.stack || e); }
    try {
      var origReactCreate = window.React.createElement;
      window.h = function (type) {
        for (var ai = 2; ai < arguments.length; ai++) {
          var c = arguments[ai];
          if (c && typeof c === 'object' && !Array.isArray(c)) {
            var accepted = c.$$typeof === Symbol.for('react.element') || c.$$typeof === Symbol.for('react.portal');
            if (!accepted) (out.badHChildren = out.badHChildren || []).push({ t: typeof c.$$typeof, ts: String(c.$$typeof).slice(0, 80), keys: Object.keys(c).slice(0, 12), ctype: typeof c.type, stack: (new Error()).stack.split('\n').slice(0, 8).join(' | ').slice(0, 800) });
          }
        }
        return origReactCreate.apply(window.React, arguments);
      };
      window.f = window.React.Fragment;
    } catch (e) { out.hSpyError = String(e); }
    try {
      var rtRoot = document.createElement('div');
      var rtPortalHost = document.createElement('div');
      var rtEl = window.h(window.f, null, 'a', window.h('span', null, 'b'), window.ReactDOM.createPortal(window.h('div', null, 'portal'), rtPortalHost));
      window.ReactDOM.render(rtEl, rtRoot);
      out.reactRenderTest = { ok: true, html: rtRoot.innerHTML.slice(0, 300) };
    } catch (e) { out.reactRenderTest = { error: String(e && e.stack || e).slice(0, 1500) }; }
    if (!window.APP_CONF) { try { window.APP_CONF = { appver: input.clientVersion || '3.1.44.205670', version: input.clientVersion || '3.1.44.205670', buildver: String(input.clientVersion || '').split('.').slice(-1)[0] || '' }; } catch (e) {} }
    var pluginEnv = Object.freeze({
      framework: 'extrancm',
      frameworkVersion: input.adapterVersion || null,
      host: 'open-orpheus',
      hostVersion: input.hostVersion || null,
      adapterVersion: input.adapterVersion || null
    });
    var betterncm = { version: 'bnm-compat-poc', ncm: ncm, app: app, utils: utils, env: pluginEnv };
    betterncm.fs = fileSystem;
    betterncm.host = { net: { fetch: hostNetFetch } };
    window.betterncm = betterncm;
    try {
      window.betterncm_native = {
        fs: {
          readFileText: function (p) { var t = bridgeRequestSync('readFileText', [String(p)]); out.nativeReads.push({ path: String(p), length: typeof t === 'string' ? t.length : 0 }); return t; },
          exists: function (p) { return bridgeRequestSync('exists', [String(p)]); },
          readDir: function (p) { return bridgeRequestSync('readDir', [String(p)]); },
          writeFileText: function (p, t) { return bridgeRequestSync('writeFileText', [String(p), t == null ? '' : String(t)]); },
          mkdir: function (p) { return bridgeRequestSync('mkdir', [String(p)]); },
          remove: function (p) { return bridgeRequestSync('remove', [String(p)]); },
          rename: function (p, d) { return bridgeRequestSync('rename', [String(p), String(d)]); }
        },
        app: { version: function () { return 'bnm-compat-poc'; }, datapath: function () { return input.dataPath || ''; }, ncmpath: function () { return ''; } }
      };
      out.betterncmNativeInstalled = true;
    } catch (e) { out.betterncmNativeError = String(e && e.stack || e); }
    window.betterncmFetch = window.betterncmFetch || function () { return window.fetch.apply(window, arguments); };
    out.betterncmInstalled = true;
    try {
      if (!out.bridgePresent) throw new Error('__bnmCompatBridge missing');
      var stDir = String(input.dataPath || '').replace(/[\\/]+$/, '') + '/bnm-compat-selftest-' + Date.now();
      var stFile = stDir + '/probe.txt';
      var stBefore = await bridgeRequest('exists', [stDir]);
      await bridgeRequest('mkdir', [stDir]);
      await bridgeRequest('writeFileText', [stFile, 'hello-from-bridge']);
      var stAfter = await bridgeRequest('exists', [stDir]);
      var stText = await bridgeRequest('readFileText', [stFile]);
      await bridgeRequest('remove', [stDir]);
      out.fsBridgeSelfTest = { before: stBefore, after: stAfter, text: stText, removed: !(await bridgeRequest('exists', [stDir])) };
    } catch (e) { out.fsBridgeSelfTestError = String(e && e.stack || e); }
    try {
      var mf = await bridgeRequest('mountFile', [String(input.pluginPath || '') + '/index.css']);
      out.mountFileTest = { isString: typeof mf === 'string', prefix: String(mf).slice(0, 60), length: String(mf).length };
    } catch (e) { out.mountFileTestError = String(e && e.stack || e); }
    var pluginInputs = Array.isArray(input.plugins) ? input.plugins : (input.slug ? [input] : []);
    out.pluginCount = pluginInputs.length;
    var bootMask = window.__OO_BOOT_MASK__ || null;
    function bootMaskProgress(done) { try { if (bootMask) bootMask.progress(done, pluginInputs.length); } catch (e) {} }
    bootMaskProgress(0);
    out.preloadErrors = input.loadErrors || [];
    out.loadOrderInfo = input.loadOrderInfo || null;
    var loadedPlugins = window.loadedPlugins = window.loadedPlugins || Object.create(null);
    out.loadedPluginsBefore = Object.keys(loadedPlugins);
    out.styleCountBefore = document.querySelectorAll('style').length;
    var compat = window.__bnmCompat = window.__bnmCompat || {};
    compat.version = 'bnm-compat-poc-multi-1';
    compat.loadedPlugins = loadedPlugins;
    compat.loadOrder = [];
    compat.records = {};
    var disabledKey = 'bnm-compat.disabledPlugins.v1';
    function disabledList() { try { var v = JSON.parse(localStorage.getItem(disabledKey) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
    function setDisabledState(slug, disabled) { var v = disabledList(); var i = v.indexOf(slug); if (disabled && i < 0) v.push(slug); if (!disabled && i >= 0) v.splice(i, 1); try { localStorage.setItem(disabledKey, JSON.stringify(v)); } catch (e) {} return v; }
    out.disabledPluginsAtStart = disabledList();
    var storageBaselineKey = 'bnm-compat.storageBaselines.v1';
    function readStorageBaselines() { try { var v = JSON.parse(localStorage.getItem(storageBaselineKey) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }
    function writeStorageBaselines(map) { try { localStorage.setItem(storageBaselineKey, JSON.stringify(map)); return true; } catch (e) { return false; } }
    function isStorageNoiseKey(k) {
      if (k.indexOf('bnm-compat.') === 0 || k.indexOf('config.betterncm.') === 0) return true;
      return /^(WM_|NM_|config\.|config$|app[A-Z]|app$|abtest|currentTime_|playingInfo|lastPlaying|lastSessid|autoLoginCookies@|anonimousCookies@|anonimousHost@|stateHost|ncmcore\.|smtc|tutorial|lyric|search|vinyl|volumeDignose|pushNotify|musicDesk|cloudShell|download360|keepAwake|radioOrderMap|latestPlayVoiceMap|fmPlayCacheConfig|zeroCooperation|wpsCooperation|default:wm_|_mwapm_uid)/.test(k);
    }
    function captureStorageBaseline(slug) {
      try {
        var all = readStorageBaselines();
        if (Array.isArray(all[slug])) return false;
        all[slug] = Object.keys(localStorage).filter(function (k) { return k !== storageBaselineKey; }).slice(0, 5000);
        writeStorageBaselines(all);
        return true;
      } catch (e) { return false; }
    }

    function createCleanupTracker(slug) {
      var timers = [], intervals = [], rafs = [], listeners = [], nativeSubs = [], nodes = new Set();
      var active = false, ran = false, observer = null, saved = {};
      function captureRecords(ms) { if (!ms) return; ms.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) { var n = m.addedNodes[i]; if (n && n.nodeType === 1 && nodes.size < 500) nodes.add(n); } }); }
      function begin() {
        if (active) return;
        active = true;
        try {
          saved.setTimeout = window.setTimeout; saved.setInterval = window.setInterval;
          saved.clearTimeout = window.clearTimeout; saved.clearInterval = window.clearInterval; saved.cancelAnimationFrame = window.cancelAnimationFrame;
          window.setTimeout = function (fn, ms) { var id = saved.setTimeout.apply(window, arguments); try { if (active) timers.push(id); } catch (e) {} return id; };
          window.setInterval = function (fn, ms) { var id = saved.setInterval.apply(window, arguments); try { if (active) intervals.push(id); } catch (e) {} return id; };
          if (typeof window.requestAnimationFrame === 'function') { saved.requestAnimationFrame = window.requestAnimationFrame; window.requestAnimationFrame = function (fn) { var id = saved.requestAnimationFrame.apply(window, arguments); try { if (active) rafs.push(id); } catch (e) {} return id; }; }
        } catch (e) {}
        try {
          var proto = window.EventTarget && window.EventTarget.prototype;
          if (proto && proto.addEventListener) { if (!saved.addEventListener) saved.addEventListener = proto.addEventListener; proto.addEventListener = function (type, fn, opts) { try { if (active) listeners.push([this, type, fn, opts]); } catch (e) {} return saved.addEventListener.call(this, type, fn, opts); }; }
        } catch (e) {}
        try {
          var c = window.legacyNativeCmder;
          if (c && typeof c.appendRegisterCall === 'function') { if (!saved.appendRegisterCall) saved.appendRegisterCall = c.appendRegisterCall; c.appendRegisterCall = function (ev, ns, cb) { var r = saved.appendRegisterCall.apply(c, arguments); try { if (active) nativeSubs.push([ev, ns, cb]); } catch (e) {} return r; }; }
        } catch (e) {}
        try {
          if (window.MutationObserver) {
            observer = new MutationObserver(function (ms) { if (active) captureRecords(ms); });
            observer.observe(document.head || document.documentElement, { childList: true, subtree: true });
          }
        } catch (e) { observer = null; }
      }
      function end() {
        if (!active) return;
        active = false;
        try { if (saved.setTimeout) window.setTimeout = saved.setTimeout; } catch (e) {}
        try { if (saved.setInterval) window.setInterval = saved.setInterval; } catch (e) {}
        try { if (saved.requestAnimationFrame) window.requestAnimationFrame = saved.requestAnimationFrame; } catch (e) {}
        try { var proto = window.EventTarget && window.EventTarget.prototype; if (proto && saved.addEventListener) proto.addEventListener = saved.addEventListener; } catch (e) {}
        try { var c = window.legacyNativeCmder; if (c && saved.appendRegisterCall) c.appendRegisterCall = saved.appendRegisterCall; } catch (e) {}
        try { if (observer) { captureRecords(observer.takeRecords()); observer.disconnect(); } } catch (e) {}
        observer = null;
      }
      function stats() { return { ran: ran, timers: timers.length, intervals: intervals.length, rafs: rafs.length, listeners: listeners.length, nativeSubs: nativeSubs.length, nodes: nodes.size }; }
      function run() {
        if (ran) return stats();
        ran = true;
        var result = stats();
        try { if (observer) observer.disconnect(); } catch (e) {} observer = null;
        timers.forEach(function (id) { try { (saved.clearTimeout || window.clearTimeout)(id); } catch (e) {} });
        intervals.forEach(function (id) { try { (saved.clearInterval || window.clearInterval)(id); } catch (e) {} });
        rafs.forEach(function (id) { try { (saved.cancelAnimationFrame || window.cancelAnimationFrame)(id); } catch (e) {} });
        listeners.forEach(function (l) { try { l[0].removeEventListener(l[1], l[2], l[3]); } catch (e) {} });
        nativeSubs.forEach(function (n) { try { var c = window.legacyNativeCmder; if (c && typeof c.removeRegisterCall === 'function') c.removeRegisterCall(n[0], n[1], n[2]); } catch (e) {} });
        nodes.forEach(function (n) { try { if (n.parentNode) n.parentNode.removeChild(n); } catch (e) {} });
        timers.length = 0; intervals.length = 0; rafs.length = 0; listeners.length = 0; nativeSubs.length = 0; nodes.clear();
        return result;
      }
      return { begin: begin, end: end, run: run, stats: stats, slug: slug };
    }

    function makePluginRecord(pinput, index) {
      var slug = String(pinput.slug || ('plugin-' + index));
      var hooks = { load: [], allLoaded: [], unload: [], uninstall: [], config: null, configChanged: [] };
      var plugin = new EventTarget();
      plugin.slug = slug;
      plugin.target = pageTarget;
      plugin.name = pinput.name || slug;
      plugin.version = pinput.version;
      plugin.apiVersion = 1;
      plugin.manifest = Object.assign({}, pinput.manifest || {}, { name: plugin.name, version: plugin.version, slug: slug, manifest_version: 1, api_version: '1.0' });
      plugin.mainPlugin = plugin;
      plugin.path = pinput.pluginPath || '';
      plugin.pluginPath = pinput.pluginPath || '';
      function readStore(prefix) { try { return JSON.parse(localStorage.getItem(prefix + slug) || '{}') || {}; } catch (e) { return {}; } }
      function writeStore(prefix, obj) { try { localStorage.setItem(prefix + slug, JSON.stringify(obj)); return true; } catch (e) { return false; } }
      plugin.config = readStore('config.betterncm.');
      plugin.logger = { debug: function () { console.debug.apply(console, ['[' + slug + ']'].concat(Array.prototype.slice.call(arguments))); }, info: function () { console.info.apply(console, ['[' + slug + ']'].concat(Array.prototype.slice.call(arguments))); }, warn: function () { console.warn.apply(console, ['[' + slug + ']'].concat(Array.prototype.slice.call(arguments))); }, error: function () { console.error.apply(console, ['[' + slug + ']'].concat(Array.prototype.slice.call(arguments))); } };
      plugin.onLoad = function (fn) { if (typeof fn === 'function') hooks.load.push(fn); };
      plugin.onAllPluginsLoaded = function (fn) { if (typeof fn === 'function') hooks.allLoaded.push(fn); };
      plugin.onConfig = function (fn) { if (typeof fn === 'function') hooks.config = fn; };
      plugin.onConfigChange = function (fn) { if (typeof fn === 'function') hooks.configChanged.push(fn); };
      plugin.onUnload = function (fn) { if (typeof fn === 'function') hooks.unload.push(fn); };
      plugin.onDisable = plugin.onUnload;
      plugin.onUninstall = function (fn) { if (typeof fn === 'function') hooks.uninstall.push(fn); };
      plugin.dispose = function (fn) { if (typeof fn === 'function') hooks.unload.push(fn); };
      plugin.getConfig = function (key, def) { var s = readStore('config.betterncm.'); return Object.prototype.hasOwnProperty.call(s, key) ? s[key] : def; };
      plugin.setConfig = function (key, val) { var s = readStore('config.betterncm.'); s[key] = val; return writeStore('config.betterncm.', s); };
      plugin.saveConfig = function (next) { return writeStore('config.betterncm.', next || {}); };
      plugin.storage = { get: function (key, def) { var s = readStore('storage.betterncm.'); return Object.prototype.hasOwnProperty.call(s, key) ? s[key] : def; }, set: function (key, val) { var s = readStore('storage.betterncm.'); s[key] = val; return writeStore('storage.betterncm.', s); }, remove: function (key) { var s = readStore('storage.betterncm.'); delete s[key]; return writeStore('storage.betterncm.', s); } };
      plugin.unload = function () { return compat.unloadPlugin(slug); };
      var summary = { index: index, slug: slug, name: plugin.name, version: plugin.version, sourceEvaluated: false, onLoadInvoked: false, onLoadCount: 0, onAllLoadedInvoked: false, onConfigInvoked: false };
      return { slug: slug, index: index, plugin: plugin, hooks: hooks, summary: summary, input: pinput };
    }

    try { await Promise.all(coverCorsPending); } catch (e) { out.coverCorsAwaitError = String(e && e.stack || e); }
    var records = [];
    var summaries = out.pluginResults = [];
    var disabledNow = disabledList();
    for (var pbi = 0; pbi < pluginInputs.length; pbi++) { try { captureStorageBaseline(String(pluginInputs[pbi].slug || ('plugin-' + pbi))); } catch (e) {} }
    for (var pi = 0; pi < pluginInputs.length; pi++) {
      var pinput = pluginInputs[pi];
      var pslug = String(pinput.slug || ('plugin-' + pi));
      if (disabledNow.indexOf(pslug) >= 0) { summaries.push({ index: pi, slug: pslug, name: pinput.name || pslug, version: pinput.version, skipped: 'disabled' }); bootMaskProgress(pi + 1); continue; }
      if (Object.prototype.hasOwnProperty.call(loadedPlugins, pslug)) { summaries.push({ index: pi, slug: pslug, name: pinput.name || pslug, version: pinput.version, skipped: 'duplicate-slug' }); bootMaskProgress(pi + 1); continue; }
      var rec = makePluginRecord(pinput, pi); rec.tracker = createCleanupTracker(pslug);
      records.push(rec); summaries.push(rec.summary); compat.records[pslug] = rec;
      try {
        var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
        var requireFn = function (name) { if (name === 'betterncm') return betterncm; throw new Error('require only supports betterncm in this PoC: ' + name); };
        window.plugin = rec.plugin;
        rec.tracker.begin();
        try { await new AsyncFunction('plugin', 'require', 'betterncm', pinput.code).call(rec.plugin, rec.plugin, requireFn, betterncm); } finally { rec.tracker.end(); }
        rec.summary.sourceEvaluated = true;
        try { loadedPlugins[pslug] = rec.plugin; } catch (regErr) { try { Object.defineProperty(loadedPlugins, pslug, { value: rec.plugin, configurable: true, enumerable: true, writable: true }); rec.summary.loadedPluginsRedefine = true; } catch (regErr2) { rec.summary.loadedPluginsError = String(regErr2 && regErr2.stack || regErr2); } }
        rec.summary.loadedPluginsRegistered = loadedPlugins[pslug] === rec.plugin;
        if (rec.summary.loadedPluginsRegistered) compat.loadOrder.push(pslug);
        mark('source-evaluated', { slug: pslug });
      } catch (e) { rec.summary.sourceError = String(e && e.stack || e); }
      bootMaskProgress(pi + 1);
    }

    var loadPromises = [];
    for (var ri = 0; ri < records.length; ri++) {
      var rec = records[ri]; if (!rec.summary.sourceEvaluated) continue;
      window.plugin = rec.plugin;
      for (var hi = 0; hi < rec.hooks.load.length; hi++) {
        rec.tracker.begin();
        try {
          var loadRet = rec.hooks.load[hi].call(rec.plugin, rec.plugin);
          rec.summary.onLoadInvoked = true; rec.summary.onLoadCount++;
          mark('onLoad', { slug: rec.slug });
          if (loadRet && typeof loadRet.then === 'function') loadPromises.push(loadRet.then(function () {}, function (err) { rec.summary.onLoadErrors = (rec.summary.onLoadErrors || []).concat([String(err && err.stack || err)]); }));
        } catch (e) { rec.summary.onLoadError = String(e && e.stack || e); } finally { rec.tracker.end(); }
      }
    }
    for (var rai = 0; rai < records.length; rai++) {
      var reca = records[rai]; if (!reca.summary.sourceEvaluated) continue;
      window.plugin = reca.plugin;
      for (var ahi = 0; ahi < reca.hooks.allLoaded.length; ahi++) {
        reca.tracker.begin();
        try {
          var alRet = reca.hooks.allLoaded[ahi].call(reca.plugin, reca.plugin);
          reca.summary.onAllLoadedInvoked = true;
          mark('onAllPluginsLoaded', { slug: reca.slug });
          if (alRet && typeof alRet.then === 'function') alRet.then(function () {}, function (err) { reca.summary.onAllLoadedError = String(err && err.stack || err); });
        } catch (e2) { reca.summary.onAllLoadedError = String(e2 && e2.stack || e2); } finally { reca.tracker.end(); }
      }
    }
    try { await Promise.race([Promise.all(loadPromises), new Promise(function (r) { setTimeout(r, 3000); })]); } catch (e3) {}
    for (var ci = 0; ci < records.length; ci++) {
      var recc = records[ci]; if (!recc.summary.sourceEvaluated) continue;
      recc.summary.onConfigDeclared = !!recc.hooks.config;
    }
    for (var di = 0; di < records.length; di++) {
      var recd = records[di]; if (!recd.summary.sourceEvaluated) continue;
      window.plugin = recd.plugin;
      try { recd.plugin.dispatchEvent(new Event('load')); recd.summary.loadEventDispatched = true; } catch (e6) { recd.summary.loadEventError = String(e6 && e6.stack || e6); }
    }
    out.loadedPluginsAfter = Object.keys(loadedPlugins);
    out.multiLoadOrder = compat.loadOrder.slice();
    try { out.orderProbe = window.__bnmOrderProbe || null; } catch (e) {}
    out.lastLoadedPlugin = window.plugin && window.plugin.slug || null;

    function summarizeDom() {
      return {
        styleCount: document.querySelectorAll('style').length,
        bodyClass: document.body && document.body.className || '',
        htmlClass: document.documentElement && document.documentElement.className || '',
        mdTokenOverride: !!document.getElementById('md-token-override'),
        mdThemeType: window.mdThemeType == null ? null : String(window.mdThemeType),
        mdScheme: window.mdScheme == null ? null : String(window.mdScheme),
        styleIds: Array.prototype.map.call(document.querySelectorAll('style[id]'), function (s) { return s.id; }).slice(0, 40),
        advancedPlayBar: !!window.__advancedPlayBar,
        advancedPlayBarStyle: !!document.getElementById('apb-style'),
        commentFilterStyle: !!document.getElementById('ncmcf-comment-filter-style'),
        commentFilterGlobal: !!window.NCMCommentFilter,
        materialYouBody: document.body.classList.contains('material-you-theme'),
        bgEnhancedBody: document.body.classList.contains('BGEnhanced'),
        bgEnhancedDom: !!document.querySelector('.BGEnhanced-BackgoundDom'),
        bgEnhancedStyleCount: document.querySelectorAll('.BGEnhanced-BackgoundDom').length,
        appleReplaceNativeBody: document.body.classList.contains('apple-now-playing-replace-native'),
        appleLaunch: !!document.getElementById('apple-now-playing-launch'),
        applePage: !!document.getElementById('apple-now-playing-page'),
        applePageClass: document.getElementById('apple-now-playing-page') ? String(document.getElementById('apple-now-playing-page').className || '').slice(0, 200) : null,
        dailyHistoryNote: !!document.getElementById('bncm-daily-history-note'),
        globalKeys: Object.keys(window).filter(function (k) { return /^(__advancedPlayBar|TinyNCM|tinyncm|BGEnhanced|__BG|ncmCommentFilter|NCMCommentFilter|__bnm)/i.test(k); }).slice(0, 30)
      };
    }
    try { out.domAfter = summarizeDom(); } catch (e7) { out.domAfterError = String(e7 && e7.stack || e7); }

    compat.unloadPlugin = async function (slug) {
      var r = compat.records[slug]; if (!r || r.summary.unloaded) return { ok: false, slug: slug, reason: !r ? 'not-found' : 'already-unloaded' };
      var results = [];
      var cleanupBefore = null; try { cleanupBefore = r.tracker ? r.tracker.stats() : null; } catch (e7) {}
      try { r.plugin.dispatchEvent(new Event('unload')); } catch (e8) {}
      for (var ui = 0; ui < r.hooks.unload.length; ui++) {
        try { await r.hooks.unload[ui].call(r.plugin, r.plugin); results.push({ ok: true }); } catch (e9) { results.push({ ok: false, error: String(e9 && e9.message || e9) }); }
      }
      var cleanupResult = null; try { cleanupResult = r.tracker ? r.tracker.run() : null; } catch (e12) {}
      try { delete loadedPlugins[slug]; } catch (e10) { try { loadedPlugins[slug] = undefined; } catch (e11) {} }
      for (var li = compat.loadOrder.length - 1; li >= 0; li--) { if (compat.loadOrder[li] === slug) compat.loadOrder.splice(li, 1); }
      r.summary.unloaded = true; r.summary.unloadInvoked = r.hooks.unload.length > 0; r.summary.unloadHookCount = r.hooks.unload.length; r.summary.unloadResults = results; r.summary.cleanupBeforeUnload = cleanupBefore; r.summary.cleanup = cleanupResult;
      return { ok: true, slug: slug, unloadHookCount: r.hooks.unload.length, unloadResults: results, cleanupBefore: cleanupBefore, cleanup: cleanupResult, remaining: Object.keys(loadedPlugins) };
    };
    compat.disablePlugin = async function (slug) {
      var u = await compat.unloadPlugin(slug); setDisabledState(slug, true); return { ok: u.ok, slug: slug, unload: u, disabled: disabledList() };
    };
    compat.enablePlugin = function (slug) { return setDisabledState(slug, false); };
    compat.uninstallPlugin = async function (slug, keepData) {
      // Manager calls this BEFORE removing the .plugin file: run the plugin's own
      // (async-aware) uninstall hooks while its code is still loaded, unload it, then
      // clear framework-managed per-plugin state unless keepData was requested.
      keepData = keepData === true;
      var rec = compat.records[slug] || null;
      var hookResults = [];
      if (!keepData && rec && rec.hooks && Array.isArray(rec.hooks.uninstall)) {
        for (var uhi = 0; uhi < rec.hooks.uninstall.length; uhi++) {
          try { await rec.hooks.uninstall[uhi].call(rec.plugin, rec.plugin); hookResults.push({ ok: true }); }
          catch (e) { hookResults.push({ ok: false, error: String(e && e.message || e) }); }
        }
      }
      var unloaded = false;
      if (rec) { try { var un = await compat.unloadPlugin(slug); unloaded = !!(un && un.ok); } catch (e) {} }
      try { delete compat.records[slug]; } catch (e) {}
      try { setDisabledState(slug, false); } catch (e) {}
      var removedKeys = [];
      var standardKeys = ['config.betterncm.' + slug, 'storage.betterncm.' + slug];
      if (!keepData) {
        for (var ski = 0; ski < standardKeys.length; ski++) {
          try { if (localStorage.getItem(standardKeys[ski]) !== null) { localStorage.removeItem(standardKeys[ski]); removedKeys.push(standardKeys[ski]); } } catch (e) {}
        }
      }
      var baselines = readStorageBaselines();
      var baseline = Array.isArray(baselines[slug]) ? baselines[slug] : null;
      var residueKeys = [];
      if (!keepData && baseline) {
        var baselineSet = {};
        for (var bi = 0; bi < baseline.length; bi++) baselineSet[String(baseline[bi])] = true;
        try {
          residueKeys = Object.keys(localStorage).filter(function (k) {
            return !baselineSet[k] && k !== storageBaselineKey && !isStorageNoiseKey(k) && standardKeys.indexOf(k) < 0;
          }).slice(0, 500);
        } catch (e) {}
      }
      try { delete baselines[slug]; writeStorageBaselines(baselines); } catch (e) {}
      return { ok: true, slug: slug, keepData: keepData, uninstallHookCount: hookResults.length, uninstallHookResults: hookResults, unloaded: unloaded, removedKeys: removedKeys, residueKeys: residueKeys, baselineKnown: !!baseline };
    };
    compat.getDisabledPlugins = disabledList;
    compat.reload = function () { try { location.reload(); return true; } catch (e12) { return false; } };

    /* ---------- official-style single-plugin onConfig page ---------- */
    function colorLuma(value) {
      try { var m = String(value || '').match(/rgba?\((\d+)\D+(\d+)\D+(\d+)(?:\D+([\d.]+))?\)/); if (!m) return null; var a = m[4] == null ? 1 : Number(m[4]); if (!(a > 0)) return null; return 0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3]); } catch (e) { return null; }
    }
    function clientTheme() {
      var prefersDark = null;
      try { prefersDark = matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
      if (prefersDark === true) return { bg: '#1b1c21', fg: '#e8e8ea', light: false };
      if (prefersDark === false) return { bg: '#f7f9fc', fg: '#283248', light: true };
      var bg = '#1b1c21';
      var fg = '#e8e8ea';
      var bodyBg = '';
      try { var bs = getComputedStyle(document.body); bodyBg = bs.backgroundColor || ''; if (bs.color) fg = bs.color; } catch (e) {}
      var bgLuma = colorLuma(bodyBg);
      var fgLuma = colorLuma(fg);
      var light = false;
      if (bgLuma != null) { bg = bodyBg; light = bgLuma > 150; }
      else if (fgLuma != null) { light = fgLuma < 120; bg = light ? '#f7f9fc' : '#1b1c21'; }
      if (light && fgLuma != null && fgLuma < 20) fg = '#283248';
      if (!light && fgLuma != null && fgLuma > 220) fg = '#e8e8ea';
      return { bg: bg, fg: fg, light: light };
    }
    var configHostEl = null;
    var configHostState = { open: false, slug: null, token: 0, addedLightClass: false, status: '', error: '' };
    function configHostKeydown(e) { if (e && e.key === 'Escape') closeConfigHost(); }
    function closeConfigHost(slug) {
      if (slug && configHostState.slug && String(slug) !== configHostState.slug) return false;
      configHostState.token = (configHostState.token || 0) + 1;
      try { if (configHostEl && configHostEl.parentNode) configHostEl.parentNode.removeChild(configHostEl); } catch (e) {}
      configHostEl = null;
      configHostState.open = false; configHostState.slug = null; configHostState.status = ''; configHostState.error = '';
      try { if (configHostState.addedLightClass) document.body.classList.remove('ncm-light-theme'); } catch (e) {}
      configHostState.addedLightClass = false;
      try { document.removeEventListener('keydown', configHostKeydown); } catch (e) {}
      return true;
    }
    function ensureConfigHost() {
      if (configHostEl) return configHostEl;
      var theme = clientTheme();
      var hostEl = document.createElement('div');
      hostEl.id = '__ncm_core_config_page__';
      hostEl.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;';
      hostEl.style.colorScheme = theme.light ? 'light' : 'dark';
      try {
        if (theme.light && document.body && !document.body.classList.contains('ncm-light-theme')) {
          document.body.classList.add('ncm-light-theme');
          configHostState.addedLightClass = true;
        }
      } catch (e) {}
      var panel = document.createElement('div');
      panel.style.cssText = 'width:640px;max-width:calc(100vw - 60px);max-height:calc(100vh - 90px);display:flex;flex-direction:column;background:' + theme.bg + ';color:' + theme.fg + ';border:1px solid rgba(127,127,127,.28);border-radius:8px;box-shadow:0 12px 48px rgba(0,0,0,.5);font-family:"Microsoft YaHei UI",system-ui,sans-serif;';
      panel.style.colorScheme = theme.light ? 'light' : 'dark';
      var head = document.createElement('div');
      head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid rgba(127,127,127,.28);font-size:14px;font-weight:600;flex-shrink:0;';
      var title = document.createElement('span'); title.textContent = '插件设置';
      var btn = document.createElement('button');
      btn.textContent = '×';
      btn.style.cssText = 'cursor:pointer;border:none;background:transparent;color:inherit;opacity:.65;font-size:20px;line-height:1;padding:0 4px;';
      btn.addEventListener('click', function () { closeConfigHost(); });
      head.appendChild(title); head.appendChild(btn);
      var body = document.createElement('div');
      body.style.cssText = 'padding:16px;overflow:auto;font-size:13px;color:inherit;';
      panel.appendChild(head); panel.appendChild(body); hostEl.appendChild(panel);
      hostEl.__body = body; hostEl.__title = title;
      (document.body || document.documentElement).appendChild(hostEl);
      try { document.addEventListener('keydown', configHostKeydown); } catch (e) {}
      configHostEl = hostEl;
      return hostEl;
    }
    function showConfigHostMessage(text) {
      if (!configHostEl) return;
      var e = document.createElement('div');
      e.style.cssText = 'color:#9aa0a6;padding:24px 0;text-align:center;';
      e.textContent = text;
      configHostEl.__body.textContent = '';
      configHostEl.__body.appendChild(e);
    }
    function openConfigHost(slug) {
      var wanted = String(slug || '');
      if (configHostState.open) closeConfigHost();
      configHostState.token = (configHostState.token || 0) + 1;
      var token = configHostState.token;
      var rec = wanted ? (compat.records[wanted] || null) : null;
      var pinfo = null; if (wanted) { for (var cpi = 0; cpi < pluginInputs.length; cpi++) { if (String(pluginInputs[cpi].slug || '') === wanted) { pinfo = pluginInputs[cpi]; break; } } }
      if (!rec) {
        var missingHost = ensureConfigHost();
        missingHost.__title.textContent = ((pinfo && pinfo.name) || wanted || '插件设置') + ' · 设置';
        configHostState.open = true; configHostState.slug = wanted || null; configHostState.status = '未加载'; configHostState.error = '';
        showConfigHostMessage('插件尚未加载，无法打开配置页。');
        try { console.warn('[bnm-compat] 插件未加载，无法打开设置:', wanted); } catch (e) {}
        return true;
      }
      var hostEl = ensureConfigHost();
      var name = (rec.plugin && rec.plugin.name) || (rec.plugin && rec.plugin.manifest && rec.plugin.manifest.name) || (pinfo && pinfo.name) || wanted;
      hostEl.__title.textContent = name + ' · 设置';
      configHostState.open = true; configHostState.slug = wanted; configHostState.status = '正在加载配置…'; configHostState.error = '';
      showConfigHostMessage('正在加载配置…');
      if (rec.plugin && Number(rec.plugin.apiVersion) === 2) {
        configHostState.status = 'v2 不支持旧版配置页';
        showConfigHostMessage('该插件为 v2，旧版应用内配置页（onConfig）已禁用；请使用 config.schema 或 config.page。');
        return true;
      }
      var hook = rec.hooks && rec.hooks.config;
      if (typeof hook !== 'function') {
        configHostState.status = '无 onConfig';
        showConfigHostMessage('该插件没有提供 onConfig 配置页。');
        return true;
      }
      (async function () {
        try {
          rec.summary.onConfigInvoked = true; rec.summary.onConfigCount = (rec.summary.onConfigCount || 0) + 1;
          window.plugin = rec.plugin;
          rec.tracker.begin();
          var result;
          try { result = await hook.call(rec.plugin, rec.plugin); } finally { rec.tracker.end(); }
          if (token !== configHostState.token || !configHostState.open || configHostState.slug !== wanted) return;
          configHostEl.__body.textContent = '';
          if (result && typeof result === 'object' && result.nodeType) {
            if (result.nodeType === 1) {
              configHostEl.__body.appendChild(result);
              rec.summary.configElementTag = result.tagName || null;
              rec.summary.configElementId = result.id || null;
              rec.summary.configHtml = String(result.outerHTML || '').slice(0, 1200);
              try { rec.summary.configButtons = Array.prototype.slice.call(result.querySelectorAll ? result.querySelectorAll('button') : []).map(function (b) { return String(b.textContent || b.innerText || '').trim().slice(0, 80); }).slice(0, 20); } catch (e4) {}
            } else {
              var td = document.createElement('div'); td.textContent = String(result);
              configHostEl.__body.appendChild(td);
            }
          } else if (typeof result === 'string') {
            var sd = document.createElement('div'); sd.textContent = result;
            configHostEl.__body.appendChild(sd);
            rec.summary.configReturnValue = result.slice(0, 500);
          } else if (result == null) {
            configHostState.status = 'onConfig 返回空'; showConfigHostMessage('该插件没有返回配置页面内容。');
            mark('onConfigEmpty', { slug: wanted }); return;
          } else {
            var td2 = document.createElement('div'); td2.textContent = String(result);
            configHostEl.__body.appendChild(td2);
          }
          rec.summary.onConfigError = undefined;
          configHostState.status = '已加载 · 配置界面已挂载';
          configHostState.error = '';
          mark('onConfigUi', { slug: wanted });
        } catch (e5) {
          if (token !== configHostState.token || !configHostState.open) return;
          rec.summary.onConfigError = String(e5 && e5.stack || e5);
          configHostState.status = 'onConfig 失败';
          configHostState.error = String(e5 && e5.message || e5);
          showConfigHostMessage('onConfig 执行失败：' + configHostState.error);
        }
      })();
      return true;
    }
    function configHostSnapshot() {
      if (!configHostEl) return { installed: false, open: false };
      var rect = configHostEl.firstElementChild ? configHostEl.firstElementChild.getBoundingClientRect() : configHostEl.getBoundingClientRect();
      return { installed: true, open: configHostState.open, selected: configHostState.slug, title: configHostEl.__title ? configHostEl.__title.textContent || '' : '', state: configHostState.status || '', status: configHostState.status || '', error: configHostState.error || '', modal: { width: Math.round(rect.width), height: Math.round(rect.height) }, navCount: 0, navNames: [] };
    }
    compat.configHost = { open: openConfigHost, close: closeConfigHost, select: openConfigHost, isOpen: function () { return configHostState.open; }, getSnapshot: configHostSnapshot };
    out.configHostInstalled = true;
    function sleepMs(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

    try { var wj = window.webpackJsonp || []; var wrSeen = 0, wmSeen = 0, wex = []; for (var wi = 0; wi < wj.length; wi++) { var mm = wj[wi] && wj[wi][1]; if (mm && typeof mm === 'object') { var kk = Object.keys(mm); wmSeen += kk.length; for (var wj2 = 0; wj2 < kk.length; wj2++) { if (mm[kk[wj2]] && mm[kk[wj2]].__ooWrapped) { wrSeen++; if (wex.length < 8) wex.push([wi, kk[wj2]]); } } } } out.webpackWrappedRemaining = wrSeen; out.webpackModulesRemaining = wmSeen; out.webpackWrappedExamples = wex; out.hijackModuleProbeEnd = window.__OO_HIJACK_MODULE_PROBE__ === undefined ? null : window.__OO_HIJACK_MODULE_PROBE__; out.hijackRuleAppliedEnd = window.__OO_HIJACK_RULE_APPLIED__ === undefined ? null : window.__OO_HIJACK_RULE_APPLIED__; out.hijackActionFlagsEnd = { prepend: window.__OO_ACTION_PREPEND__ === undefined ? null : window.__OO_ACTION_PREPEND__, append: window.__OO_ACTION_APPEND__ === undefined ? null : window.__OO_ACTION_APPEND__, regex: window.__OO_ACTION_REGEX__ === undefined ? null : window.__OO_ACTION_REGEX__, replace: window.__OO_ACTION_REPLACE__ === undefined ? null : window.__OO_ACTION_REPLACE__ }; } catch (e) { out.webpackInspectError = String(e && e.stack || e); }
    await sleepMs(1500);
    try { var mb = document.querySelector('#page_pc_mini_bar'); out.minibarFound = !!mb; out.minibarHtml = mb ? String(mb.outerHTML || '').slice(0, 10000) : null; var ept = document.elementsFromPoint(55, window.innerHeight - 70) || []; out.elementsAtBottomLeft = ept.slice(0, 15).map(function (x) { var r2 = x.getBoundingClientRect(); return { tag: x.tagName, id: x.id || '', cls: String(x.className || '').slice(0, 100), text: String(x.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80), x: Math.round(r2.x), y: Math.round(r2.y), w: Math.round(r2.width), h: Math.round(r2.height) }; }); } catch (eMb) { out.minibarError = String(eMb && eMb.stack || eMb); }
    try { var qtxt = 'Love (Nu Jazz Mix)'; var thits = []; var tha = document.querySelectorAll('body *'); for (var ti = 0; ti < tha.length; ti++) { var tel = tha[ti]; var tt = String(tel.innerText || ''); if (tt.indexOf(qtxt) >= 0 && tt.length < 650) { var tr = tel.getBoundingClientRect(); thits.push({ tag: tel.tagName, id: tel.id || '', cls: String(tel.className || '').slice(0, 120), textLen: tt.length, text: tt.replace(/\s+/g, ' ').trim().slice(0, 80), testid: tel.getAttribute('data-testid') || '', x: Math.round(tr.x), y: Math.round(tr.y), w: Math.round(tr.width), h: Math.round(tr.height) }); } } thits.sort(function (a, b) { return (a.w * a.h) - (b.w * b.h); }); out.trackTextHits = thits.slice(0, 40); out.apbClassSample = Array.prototype.map.call(document.querySelectorAll('[class*=apb], [class*=APB]'), function (x) { return String(x.className || '').slice(0, 80); }).slice(0, 20); } catch (eTh) { out.trackTextHitsError = String(eTh && eTh.stack || eTh); }
    try { var fr = []; for (var fi = 0; fi < window.frames.length; fi++) { try { fr.push(String(window.frames[fi].location.href).slice(0, 200)); } catch (eFr) { fr.push('blocked'); } } var sh = []; var sa = document.querySelectorAll('*'); for (var si = 0; si < sa.length; si++) { if (sa[si].shadowRoot) { sh.push({ tag: sa[si].tagName, id: sa[si].id || '', cls: String(sa[si].className || '').slice(0, 80), len: String(sa[si].shadowRoot.innerText || '').length, sample: String(sa[si].shadowRoot.innerText || '').replace(/\s+/g, ' ').slice(0, 200) }); } } out.frameInfo = { frameCount: window.frames.length, frames: fr, iframeCount: document.querySelectorAll('iframe').length, webviewCount: document.querySelectorAll('webview').length, shadowCount: sh.length, shadowHosts: sh.slice(0, 20), htmlLength: document.documentElement.outerHTML.length, bodyChildTags: Array.prototype.map.call(document.body.children, function (x) { return x.tagName + '#' + (x.id || '') + '.' + String(x.className || '').slice(0, 60); }).slice(0, 30) }; } catch (eFr) { out.frameInfoError = String(eFr && eFr.stack || eFr); }
    try {
      var rnpEls = document.querySelectorAll('[class*="rnp-"], [id^="refined-now-playing"]');
      var rc = {}; for (var ri = 0; ri < rnpEls.length && ri < 30; ri++) { var rk = rnpEls[ri].tagName + '.' + String(rnpEls[ri].className || '').slice(0, 60); rc[rk] = (rc[rk] || 0) + 1; }
      var clickables = []; var ccs = document.querySelectorAll('button, a, [role="button"], [class*="player"], [class*="Player"], [class*="cover"], [class*="Cover"]');
      for (var ci = 0; ci < ccs.length && clickables.length < 80; ci++) { var cel = ccs[ci]; var ctxt = String((cel.innerText || cel.getAttribute('aria-label') || cel.getAttribute('title') || '')).replace(/\s+/g, ' ').trim(); if (ctxt.length > 80) ctxt = ctxt.slice(0, 80); clickables.push({ tag: cel.tagName, cls: String(cel.className || '').slice(0, 80), text: ctxt, title: cel.getAttribute('title') || '', aria: cel.getAttribute('aria-label') || '' }); }
      out.rnpDiag = { rnpNodeCount: rnpEls.length, rnpView: document.querySelectorAll('.rnp-view').length, rnpLyrics: document.querySelectorAll('.rnp-lyrics').length, wizard: !!document.querySelector('#refined-now-playing-wizard'), failure: !!document.querySelector('#refined-now-playing-hijack-failure-notice'), hookType: typeof window.rnpDispatchHook, hookLen: String(window.rnpDispatchHook).length, onProcessLyricsType: typeof window.onProcessLyrics, bodyClass: document.body.className, bodyTextLen: document.body.innerText.length, bodyTextSample: document.body.innerText.slice(0, 1200), clickables: clickables, rnpClassTop: rc };
      out.rnpViewport = { width: window.innerWidth, height: window.innerHeight };
      out.rnpBodyTail = document.body.innerText.slice(-1200);
      var rnpBottom = []; var allEl = document.querySelectorAll('body *');
      for (var bi2 = 0; bi2 < allEl.length && rnpBottom.length < 80; bi2++) { var bel = allEl[bi2]; var bbr = bel.getBoundingClientRect(); if (bbr.width > 0 && bbr.height > 0 && bbr.bottom > window.innerHeight - 230 && bbr.top < window.innerHeight + 5) { rnpBottom.push({ tag: bel.tagName, id: bel.id || '', cls: String(bel.className || '').slice(0, 100), text: String(bel.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120), title: bel.getAttribute('title') || '', aria: bel.getAttribute('aria-label') || '', x: Math.round(bbr.x), y: Math.round(bbr.y), w: Math.round(bbr.width), h: Math.round(bbr.height) }); } }
      out.rnpBottom = rnpBottom;
      var playish = []; var piEls = document.querySelectorAll('[title*="播放"], [aria-label*="播放"], [title*="正在"], [aria-label*="正在"], [class*="now-playing"], [class*="nowPlaying"], [class*="NowPlaying"]'); for (var pi2 = 0; pi2 < piEls.length && playish.length < 60; pi2++) { var pel = piEls[pi2]; var pbr = pel.getBoundingClientRect(); playish.push({ tag: pel.tagName, cls: String(pel.className || '').slice(0, 100), text: String(pel.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 180), title: pel.getAttribute('title') || '', aria: pel.getAttribute('aria-label') || '', x: Math.round(pbr.x), y: Math.round(pbr.y), w: Math.round(pbr.width), h: Math.round(pbr.height) }); }
      out.rnpPlayish = playish;
    } catch (eDiag) { out.rnpDiagError = String(eDiag && eDiag.stack || eDiag); }
    /* ---------- official-style default-off 插件 troubleshooting panel ---------- */
    function installClientPanel() {
      if (!input.showClientPanel) { out.clientPanelInstalled = false; return; }
      if (document.getElementById('__oo_client_panel_host__')) { out.clientPanelInstalled = true; return; }
      var css = [
        ':host{all:initial}',
        '.ncm-btn{position:fixed;right:18px;bottom:88px;z-index:2147483646;display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:18px;background:#1db954;color:#07240f;border:none;cursor:pointer;font:600 12px/1.2 -apple-system,BlinkMacSystemFont,Segoe UI,Microsoft YaHei,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35)}',
        '.ncm-btn:hover{filter:brightness(1.05)}',
        '.ncm-panel{position:fixed;right:18px;bottom:134px;width:340px;max-height:60vh;overflow:auto;z-index:2147483647;background:#17181b;color:#e8e8ea;border:1px solid #2c2d33;border-radius:12px;box-shadow:0 16px 48px rgba(0,0,0,.5);font:12px/1.6 -apple-system,BlinkMacSystemFont,Segoe UI,Microsoft YaHei,sans-serif}',
        '.ncm-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #2c2d33}',
        '.ncm-title{font-weight:700;font-size:13px}',
        '.ncm-x{background:none;border:none;color:#9aa0a6;cursor:pointer;font-size:14px;padding:2px 6px}',
        '.ncm-body{padding:12px 14px}',
        '.ncm-row{display:flex;justify-content:space-between;gap:10px;padding:3px 0}',
        '.ncm-k{color:#9aa0a6}',
        '.ncm-v{color:#e8e8ea;text-align:right;word-break:break-all}',
        '.ncm-ok{color:#1db954}',
        '.ncm-bad{color:#ff6b6b}',
        '.ncm-note{margin-top:10px;padding:8px 10px;border-radius:8px;background:#202127;color:#9aa0a6}',
        '.ncm-actions{display:flex;gap:8px;margin-top:12px}',
        '.ncm-act{flex:1;padding:7px 10px;border-radius:8px;border:1px solid #34363d;background:#232429;color:#e8e8ea;cursor:pointer}',
        '.ncm-act:hover{background:#2b2d33}',
        '.ncm-list{margin:6px 0 0;padding:0;list-style:none}',
        '.ncm-list li{padding:4px 0;border-bottom:1px dashed #26272c;color:#c9cdd4}',
        '.ncm-pname{color:#e8e8ea;font-weight:600}',
        '.ncm-pver{color:#9aa0a6;margin-left:6px}',
        '.ncm-pmeta{color:#9aa0a6;font-size:11px;margin:1px 0 6px}'
      ].join('');
      var host = document.createElement('div');
      host.id = '__oo_client_panel_host__';
      host.style.position = 'fixed'; host.style.left = '0'; host.style.top = '0'; host.style.width = '0'; host.style.height = '0'; host.style.zIndex = '2147483646';
      document.body.appendChild(host);
      var shadow = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
      function el(tag, attrs, text) { var n = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); if (text !== undefined && text !== null) n.textContent = String(text); return n; }
      var style = el('style'); style.textContent = css; shadow.appendChild(style);
      var btn = el('button', { class: 'ncm-btn', title: 'NCM Core 插件管理器（骨架）' }); btn.textContent = '插件';
      var panel = el('div', { class: 'ncm-panel' }); panel.style.display = 'none';
      var head = el('div', { class: 'ncm-head' });
      var title = el('div', { class: 'ncm-title' }, '插件管理器');
      var x = el('button', { class: 'ncm-x', title: '关闭' }, '×');
      head.appendChild(title); head.appendChild(x);
      var body = el('div', { class: 'ncm-body' });
      panel.appendChild(head); panel.appendChild(body);
      shadow.appendChild(panel); shadow.appendChild(btn);
      function row(parent, k, v, cls) { var r = el('div', { class: 'ncm-row' }); r.appendChild(el('span', { class: 'ncm-k' }, k)); r.appendChild(el('span', { class: 'ncm-v' + (cls ? ' ' + cls : '') }, v)); parent.appendChild(r); }
      function pluginState(p) {
        var rec = compat.records[p.slug] || null;
        var disabled = disabledList().indexOf(p.slug) >= 0;
        if (disabled) return { state: 'disabled' };
        if (loadedPlugins[p.slug]) return { state: 'loaded' };
        if (rec && (rec.summary.sourceError || rec.summary.onLoadError || (Array.isArray(rec.summary.onLoadErrors) && rec.summary.onLoadErrors.length))) return { state: 'failed', error: rec.summary.sourceError || rec.summary.onLoadError || rec.summary.onLoadErrors[0] };
        return null;
      }
      function render() {
        body.textContent = '';
        row(body, '客户端版本', input.clientVersion || '未知');
        row(body, '注入状态', '已注入', 'ncm-ok');
        row(body, '运行时版本', input.adapterVersion || '未知');
        row(body, '本地服务', input.managerHostUrl || '未连接');
        row(body, '插件目录', input.pluginDirectory || '-');
        row(body, '已发现插件', pluginInputs.length + ' 个（有效 ' + pluginInputs.length + '）');
        row(body, '已加载插件', Object.keys(loadedPlugins).length + ' 个');
        var ul = el('ul', { class: 'ncm-list' });
        pluginInputs.forEach(function (p) {
          var li = el('li');
          var line = el('div');
          line.appendChild(el('span', { class: 'ncm-pname' }, p.name || p.slug || '?'));
          line.appendChild(el('span', { class: 'ncm-pver' }, 'v' + String(p.version || '?').replace(/^v/i, '')));
          var st = pluginState(p); var label = '  ● 已识别'; var cls = 'ncm-ok';
          if (st && st.state === 'loaded') label = '  ● 已加载';
          else if (st && st.state === 'failed') { label = '  ✕ 加载失败'; cls = 'ncm-bad'; }
          else if (st && st.state === 'disabled') { label = '  ○ 已禁用'; cls = 'ncm-bad'; }
          line.appendChild(el('span', { class: cls }, label));
          li.appendChild(line);
          var meta = ((p.manifest && p.manifest.author) || 'unknown') + ' · 插件包';
          if (st && st.error) meta += ' · ' + st.error;
          li.appendChild(el('div', { class: 'ncm-pmeta' }, meta));
          ul.appendChild(li);
        });
        body.appendChild(ul);
        body.appendChild(el('div', { class: 'ncm-note' }, '这里用于快速查看注入状态和插件列表；插件启用/禁用、市场安装、配置页和诊断请在「管理器窗口」中操作。'));
        var actions = el('div', { class: 'ncm-actions' });
        var refresh = el('button', { class: 'ncm-act' }, '刷新');
        var openMgr = el('button', { class: 'ncm-act' }, '管理器窗口');
        var reload = el('button', { class: 'ncm-act' }, '重载页面');
        actions.appendChild(refresh); actions.appendChild(openMgr); actions.appendChild(reload);
        body.appendChild(actions);
        refresh.addEventListener('click', function () { render(); });
        openMgr.addEventListener('click', function () {
          try {
            if (window.__ooBridge && typeof window.__ooBridge.request === 'function') window.__ooBridge.request('extrancmOpenOrpheus.runAction', ['open-manager']).catch(function () {});
            else if (window.__bnmCompatBridge && typeof window.__bnmCompatBridge.request === 'function') window.__bnmCompatBridge.request('openManager', []).catch(function () {});
          } catch (e) {}
        });
        reload.addEventListener('click', function () { try { location.reload(); } catch (e) {} });
      }
      btn.addEventListener('click', function () { var show = panel.style.display === 'none'; panel.style.display = show ? 'block' : 'none'; if (show) render(); });
      x.addEventListener('click', function () { panel.style.display = 'none'; });
      out.clientPanelInstalled = true;
      try { window.__ooClientPanel = { open: function () { panel.style.display = 'block'; render(); }, close: function () { panel.style.display = 'none'; }, getSnapshot: function () { return { installed: true, visible: panel.style.display !== 'none', button: btn.textContent, title: title.textContent, rowCount: body.querySelectorAll('.ncm-row').length, pluginCount: body.querySelectorAll('.ncm-list li').length, actions: Array.prototype.map.call(body.querySelectorAll('.ncm-act'), function (e) { return e.textContent; }) }; } }; } catch (e) {}
      render();
    }
    try { installClientPanel(); } catch (e) { out.clientPanelError = String(e && e.stack || e); }
    out.completedAt = Date.now();
    return JSON.stringify(out);
  } catch (e) {
    out.fatal = String(e && e.stack || e);
    return JSON.stringify(out);
  }
})()
