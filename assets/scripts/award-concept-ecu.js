/*
 * award-concept — ECU page (mirror of staging /system-ecu/:id, /functions, /real-time-data).
 * Tabs: DTC (read / clear), Functions (list + detail, start → function dialog page),
 * Live data (parameter selection, readout with grid / list / graph views). ECU info sheet.
 */
(function () {
  var AC = window.AC; if (!AC) return;
  var D = AC.data, esc = AC.esc, icon = AC.icon;
  var params = new URLSearchParams(location.search);
  var system = AC.systemsById[params.get('id')] || AC.visibleSystems()[0];
  var group = AC.groupsById[system.group];
  var root = document.getElementById('ac-ecu');
  var panel = root.querySelector('[data-ecu-panel]');
  var tab = params.get('tab') || 'dtc';

  // App bar: "B48B20A 2.0L - Petrol" for engines, the system name otherwise.
  var engine = system.engine ? (system.id === D.vehicle.engineDetected.id ? D.vehicle.engineDetected : D.vehicle.engineSelected) : null;
  var title = engine ? engine.name + ' ' + engine.sizeLong + ' - ' + system.type : system.name;
  document.querySelector('[data-ac-appbar-title]').textContent = title;
  document.title = 'Online Diagnosis';

  function setUrl() {
    var p = new URLSearchParams({ id: system.id });
    if (tab !== 'dtc') p.set('tab', tab);
    if (tab === 'functions' && fn.selected) p.set('fn', fn.selected);
    history.replaceState(null, '', '?' + p.toString());
  }

  /* ---------- DTC tab ---------- */
  function ecuState() { return (AC.state.ecu || {})[system.id] || {}; }
  function setEcuState(patch) {
    var all = AC.state.ecu || {}; var cur = all[system.id] || {};
    Object.keys(patch).forEach(function (k) { cur[k] = patch[k]; });
    all[system.id] = cur; AC.setState({ ecu: all });
  }
  function ecuCodes() {
    var st = ecuState();
    var r = AC.resultFor(system.id);
    var codes = null;
    if (r) codes = r.dtcs;
    else if (st.read) {
      var id = system.id === D.vehicle.engineSelected.id ? D.vehicle.engineDetected.id : system.id;
      codes = (D.scanResult[id] || { dtcs: [] }).dtcs;
    }
    if (codes && st.cleared) codes = codes.filter(function (d) { return d.status === 'ACTIVE'; });
    return codes;
  }
  function renderDtc() {
    var codes = ecuCodes();
    var list;
    if (!codes) {
      list = '<div class="ac-empty h-full">' + icon('erase-codes', 'w-14 h-14') + '<span class="ac-empty__title">No trouble codes read</span><span class="ac-body-m">Press Read to read the trouble codes of this ECU.</span></div>';
    } else if (!codes.length) {
      list = '<div class="ac-empty h-full">' + icon('check-outline', 'w-14 h-14') + '<span class="ac-empty__title">No trouble codes</span><span class="ac-body-m">This ECU reported no trouble codes.</span></div>';
    } else {
      list = '<div class="ac-ecu-dtcs">' + codes.map(function (d) {
        return AC.dtcItemHtml({ dtc: d, system: system }, 'data-dtc="' + esc(d.code) + '"');
      }).join('') + '</div>';
    }
    panel.innerHTML =
      '<div class="h-full flex flex-col">' +
        '<span class="ac-section-title pb-3 ac-ecu-panel-title">DTC' + (codes ? ' (' + codes.length + ')' : '') + '</span>' +
        '<div class="flex-1 min-h-0 ac-scroll mt-3 pb-2" data-dtc-list>' + list + '</div>' +
        '<footer class="flex items-center justify-between gap-6 pt-[var(--ac-space-major)]">' +
          '<button type="button" class="ac-btn ac-btn--danger ac-btn--narrow-icon w-[230px]" aria-label="Clear" data-clear' + (codes && codes.length ? '' : ' disabled') + '>' + icon('erase-codes') + '<span class="ac-btn__text">Clear</span></button>' +
          '<button type="button" class="ac-btn ac-btn--filled w-[230px]" data-read>Read</button>' +
        '</footer>' +
      '</div>';
  }
  function readCodes() {
    AC.dialog({ body: '<div class="flex flex-col items-center gap-5 py-4"><span class="ac-spinner ac-spinner--lg"></span><p class="ac-body-m">Reading trouble codes ...</p></div>', dismissible: false });
    setTimeout(function () { AC.closeOverlay(); setEcuState({ read: true, cleared: false }); renderDtc(); }, 1500);
  }
  function clearCodes() {
    AC.dialog({
      title: 'Clear trouble codes?', wide: true,
      body: '<p class="ac-body-m">This will clear all stored and pending DTCs of ' + esc(system.name) + ' and read the codes again afterward.</p>',
      actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }, { id: 'clear', label: 'Clear', variant: 'danger-filled' }],
    }).then(function (v) {
      if (v !== 'clear') return;
      AC.dialog({ body: '<div class="flex flex-col items-center gap-5 py-4"><span class="ac-spinner ac-spinner--lg"></span><p class="ac-body-m">Clearing trouble codes ...</p></div>', dismissible: false });
      setTimeout(function () { AC.closeOverlay(); setEcuState({ read: true, cleared: true }); renderDtc(); }, 1800);
    });
  }

  /* ---------- Functions tab ---------- */
  var CAT_ICON = { ADJUSTMENT: 'adjustment', ACTIVATION: 'activation', TEST: 'test' };
  var CAT_LABEL = { ADJUSTMENT: 'Adjustment', ACTIVATION: 'Activation', TEST: 'Test' };
  var fn = { selected: params.get('fn'), cats: [], q: '' };
  function functionList() {
    return D.functions.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).filter(function (f) {
      return (!fn.cats.length || fn.cats.indexOf(f.category) !== -1) && (!fn.q || f.name.toLowerCase().indexOf(fn.q) !== -1);
    });
  }
  // < 840px staging shows the function list full width; a function opens as its own view
  // (tabs hidden, back returns to the list).
  var narrowMq = window.matchMedia('(max-width: 839px)');
  var compactMq = window.matchMedia('(max-width: 599px)');
  function fnDetailOnly() { return tab === 'functions' && narrowMq.matches && !!fn.selected; }
  function renderFunctions() {
    root.querySelector('[data-ecu-toolbar]').classList.toggle('hidden', fnDetailOnly());
    var f = D.functions.filter(function (x) { return x.id === fn.selected; })[0];
    var detail;
    if (!f) {
      detail = '<div class="ac-empty h-full">' + icon('list', 'w-14 h-14') + '<span class="ac-empty__title">No function selected</span><span class="ac-body-m max-w-[220px]">Select a function to view its help text and instructions.</span></div>';
    } else {
      detail = '<div class="h-full flex flex-col">' +
        '<h2 class="ac-label-l" style="font-size:20px;line-height:26px">' + esc(f.name) + '</h2>' +
        '<div class="ac-empty flex-1' + (fnDetailOnly() ? ' justify-start pt-[64px]' : '') + '">' + icon('info', 'w-14 h-14') + '<span class="ac-empty__title">No help text available</span><span class="ac-body-m">There is no help text for this function.</span></div>' +
        '<footer class="flex items-center justify-end gap-6 pt-4 ac-divider-top">' +
          (f.security_method !== 'NONE' ? '<span class="ac-icon-btn ac-icon-btn--outlined" title="Protected by Secure Access">' + icon('lock_closed') + '</span>' : '') +
          '<button type="button" class="ac-btn ac-btn--filled min-[840px]:w-[230px]" data-start-fn="' + esc(f.id) + '">Start function</button>' +
        '</footer></div>';
    }
    if (fnDetailOnly()) { panel.innerHTML = '<div class="h-full flex flex-col">' + detail + '</div>'; return; }
    panel.innerHTML =
      '<div class="h-full grid grid-cols-1 min-[840px]:grid-cols-[360px_1fr] gap-[var(--ac-space-major)]">' +
        '<div class="flex flex-col gap-4 min-h-0">' +
          '<label class="ac-search">' + icon('search', 'ac-search__icon') + '<input class="ac-input" type="search" placeholder="Search functions" data-fn-search value="' + esc(fn.q) + '"></label>' +
          '<div class="flex gap-2">' + Object.keys(CAT_ICON).map(function (c) {
            return '<button type="button" class="ac-chip ac-chip--lead' + (fn.cats.indexOf(c) !== -1 ? ' is-selected' : '') + '" data-fn-cat="' + c + '">' + icon(CAT_ICON[c], 'w-4 h-4') + CAT_LABEL[c] + '</button>';
          }).join('') + '</div>' +
          '<div class="flex-1 min-h-0 ac-scroll ac-scroll-fade ac-scroll-fade--bottom-only rounded-[6px]" style="background:var(--ac-elevation-raised)" data-fn-list>' + functionList().map(function (x) {
            var sel = x.id === fn.selected;
            return '<button type="button" class="w-full flex items-center gap-3 px-4 h-[48px] ac-divider-bottom text-left ac-body-l" style="' + (sel ? 'background:var(--ac-elevation-raised-hovered);color:var(--ac-link-default)' : 'color:var(--ac-text-default)') + '" data-fn="' + esc(x.id) + '">' +
              '<span style="color:' + (sel ? 'var(--ac-icon-brand)' : 'var(--ac-icon-subtle)') + '">' + icon(CAT_ICON[x.category], 'w-5 h-5') + '</span>' + esc(x.name) + '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="ac-panel p-4 min-h-0 max-[839px]:hidden">' + detail + '</div>' +
      '</div>';
  }

  /* ---------- Live data tab ---------- */
  var MAX_PARAMS = 5;
  var COLORS = ['var(--ac-chart-4)', 'var(--ac-chart-3)', 'var(--ac-icon-brand)', 'var(--ac-chart-2)', 'var(--ac-chart-1)'];
  var live = {
    sel: (params.get('param') ? [params.get('param')] : []).concat((AC.state.liveSel || [])).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, MAX_PARAMS),
    q: '', view: 'grid', status: 'idle', // idle | connecting | running | paused
    t0: 0, elapsed: 0, timer: null, series: {}, stats: {},
    walk: {},
  };
  var paramBySlug = {};
  D.liveParams.forEach(function (p) { paramBySlug[p.slug] = p; });
  function persistSel() { AC.setState({ liveSel: live.sel }); }

  function sample(p, t) {
    var g = p.generator || {}, period = g.periodMs || 10000, phase = g.phase || 0;
    var cyc = ((t / period) + phase) % 1;
    var jitter = function (v) { return g.jitter ? v * (1 + (Math.random() - 0.5) * 2 * g.jitter) : v; };
    switch (g.kind) {
      case 'sine': return jitter(g.min + (g.max - g.min) * (0.5 + 0.5 * Math.sin(2 * Math.PI * cyc)));
      case 'square': return jitter(cyc < (g.duty || 0.5) ? g.max : g.min) || 0;
      case 'noise':
        var prev = live.walk[p.slug]; if (prev == null) prev = (g.min + g.max) / 2;
        var next = prev + (Math.random() - 0.5) * (g.max - g.min) * 0.22;
        next = Math.min(g.max, Math.max(g.min, next)); live.walk[p.slug] = next; return next;
      case 'toggle': return cyc < (g.duty || 0.5) ? 'On' : 'Off';
      case 'enum': return g.values[Math.floor(cyc * g.values.length) % g.values.length];
      default: return g.value != null ? g.value : '–';
    }
  }
  function fmt(p, v) {
    if (typeof v !== 'number') return String(v);
    return v.toLocaleString('en-US', { minimumFractionDigits: p.decimals || 0, maximumFractionDigits: p.decimals || 0 });
  }
  function tick() {
    var t = Date.now() - live.t0;
    live.elapsed = t;
    live.sel.forEach(function (slug) {
      var p = paramBySlug[slug], v = sample(p, t);
      var s = live.series[slug] || (live.series[slug] = []);
      s.push({ t: t, v: v }); if (s.length > 120) s.shift();
      if (typeof v === 'number') {
        var st = live.stats[slug] || (live.stats[slug] = { min: v, max: v });
        st.min = Math.min(st.min, v); st.max = Math.max(st.max, v);
      }
    });
    renderLiveContent();
    renderLiveFooter();
  }
  function startReadout() {
    live.status = 'connecting';
    renderLive();
    AC.dialog({
      body: '<div class="flex flex-col items-center gap-5 py-2"><span class="ac-spinner ac-spinner--lg"></span><p class="ac-body-m">Connecting to the vehicle...</p></div>',
      actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }], centerActions: true, dismissible: false,
    }).then(function (v) {
      if (v === 'cancel') { live.status = 'idle'; renderLive(); }
    });
    var overlay = document.getElementById('ac-overlay');
    overlay.querySelector('.ac-dialog').style.maxWidth = '366px';
    setTimeout(function () {
      if (live.status !== 'connecting') return;
      AC.closeOverlay('ok');
      live.status = 'running'; live.t0 = Date.now(); live.series = {}; live.stats = {};
      live.timer = setInterval(tick, 500); tick();
      renderLive();
    }, 2200);
  }
  function pauseResume() {
    if (live.status === 'running') { live.status = 'paused'; clearInterval(live.timer); }
    else if (live.status === 'paused') { live.status = 'running'; live.t0 = Date.now() - live.elapsed; live.timer = setInterval(tick, 500); }
    renderLiveFooter();
  }
  function stopReadout() {
    AC.dialog({
      icon: 'error', title: 'Stop readout?', wide: true,
      body: '<p class="ac-body-m">This ends the live readout and frees the VCI. Your parameter selection is kept for the next readout.</p>',
      actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }, { id: 'stop', label: 'Stop readout', variant: 'filled' }],
    }).then(function (v) {
      if (v !== 'stop') return;
      clearInterval(live.timer); live.status = 'idle'; live.elapsed = 0;
      renderLive();
    });
  }
  function timeLabel(ms) {
    var s = Math.floor(ms / 1000), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(Math.floor(s / 60)) + ':' + p(s % 60);
  }
  function colorOf(slug) { return COLORS[live.sel.indexOf(slug) % COLORS.length]; }
  function last(slug) { var s = live.series[slug]; return s && s.length ? s[s.length - 1].v : null; }

  function chartSvg(slug) {
    var p = paramBySlug[slug], s = live.series[slug] || [], c = colorOf(slug);
    var nums = s.filter(function (x) { return typeof x.v === 'number'; });
    if (nums.length < 2) return '<div class="h-[140px] flex items-center justify-center"><span class="ac-spinner"></span></div>';
    var W = 600, H = 150, pad = { l: 8, r: 44, t: 8, b: 22 };
    var g = p.generator || {};
    var lo = g.min != null ? g.min : Math.min.apply(null, nums.map(function (x) { return x.v; }));
    var hi = g.max != null ? g.max : Math.max.apply(null, nums.map(function (x) { return x.v; }));
    var span = (hi - lo) || 1; lo -= span * 0.1; hi += span * 0.1;
    var tEnd = nums[nums.length - 1].t, tStart = Math.max(0, tEnd - 10000);
    var pts = nums.filter(function (x) { return x.t >= tStart - 500; }).map(function (x) {
      var X = pad.l + (W - pad.l - pad.r) * ((x.t - tStart) / 10000);
      var Y = pad.t + (H - pad.t - pad.b) * (1 - (x.v - lo) / (hi - lo));
      return [Math.max(pad.l, X), Y];
    });
    var line = pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
    var area = pad.l + ',' + (H - pad.b) + ' ' + line + ' ' + pts[pts.length - 1][0].toFixed(1) + ',' + (H - pad.b);
    var grid = '', labels = '';
    for (var i = 0; i <= 3; i++) {
      var y = pad.t + (H - pad.t - pad.b) * i / 3, val = hi - (hi - lo) * i / 3;
      grid += '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + y + '" y2="' + y + '" stroke="var(--ac-border-default)" stroke-width="1"/>';
      labels += '<text x="' + (W - pad.r + 6) + '" y="' + (y + 4) + '" fill="var(--ac-text-subtle)" font-size="11">' + fmt(p, val) + '</text>';
    }
    for (var k = 1; k <= 5; k++) {
      var tt = tStart + k * 2000, X = pad.l + (W - pad.l - pad.r) * (k * 2000 / 10000);
      labels += '<text x="' + X + '" y="' + (H - 6) + '" fill="var(--ac-text-subtle)" font-size="11" text-anchor="middle">' + timeLabel(tt) + '</text>';
    }
    var id = 'ac-grad-' + slug;
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="w-full h-[150px]" preserveAspectRatio="none"><defs><linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="' + c + '" stop-opacity=".35"/><stop offset="100%" stop-color="' + c + '" stop-opacity="0"/></linearGradient></defs>' +
      grid + '<polygon points="' + area + '" fill="url(#' + id + ')"/><polyline points="' + line + '" fill="none" stroke="' + c + '" stroke-width="2"/>' +
      '<circle cx="' + pts[pts.length - 1][0] + '" cy="' + pts[pts.length - 1][1] + '" r="3.5" fill="' + c + '"/>' + labels + '</svg>';
  }
  function minMax(slug) {
    var p = paramBySlug[slug], st = live.stats[slug];
    if (!st) return '';
    var w = compactMq.matches ? ['', ''] : ['Min ', 'Max ']; // phones drop the words (staging)
    return '<span class="flex justify-between ac-body-s ac-text-subtle pt-2 ac-divider-top"><span>▾ ' + w[0] + fmt(p, st.min) + '</span><span>▴ ' + w[1] + fmt(p, st.max) + '</span></span>';
  }
  function renderLiveContent() {
    var box = panel.querySelector('[data-live-content]');
    if (!box) return;
    var running = live.status !== 'idle';
    if (!live.sel.length || !running) {
      box.innerHTML = '<div class="ac-empty h-full">' + icon('area-chart', 'w-14 h-14') + '<span class="ac-empty__title">No parameters selected</span><span class="ac-body-m">Select parameters to view live data.</span></div>';
      if (live.sel.length && !running) box.querySelector('.ac-empty__title').textContent = 'Ready for readout', box.querySelector('.ac-body-m').textContent = 'Press Start readout to view live data.';
      return;
    }
    var html;
    if (live.view === 'grid') {
      html = '<div class="grid grid-cols-2 gap-3 p-0">' + live.sel.map(function (slug) {
        var p = paramBySlug[slug], v = last(slug);
        return '<div class="ac-live-card"><span class="flex items-center justify-between ac-body-m"><span>' + esc(p.name) + '</span><span class="ac-live-dot" style="background:' + colorOf(slug) + '"></span></span>' +
          (v == null ? '<span class="h-[38px] flex items-center justify-center"><span class="ac-spinner"></span></span>'
            : '<span class="flex items-baseline gap-2"><span style="font-size:28px;font-weight:600;line-height:38px">' + esc(fmt(p, v)) + '</span><span class="ac-body-s">' + esc(p.unit || '') + '</span></span>') +
          minMax(slug) + '</div>';
      }).join('') + '</div>';
    } else if (live.view === 'list') {
      html = '<div class="rounded-[6px] overflow-hidden" style="background:var(--ac-elevation-raised)"><div class="grid grid-cols-[1fr_120px_110px] px-3 py-2 ac-body-s ac-text-subtle"><span>Parameter</span><span class="text-right">Value</span><span class="text-right">Min / Max</span></div>' +
        live.sel.map(function (slug) {
          var p = paramBySlug[slug], v = last(slug), st = live.stats[slug];
          return '<div class="grid grid-cols-[1fr_120px_110px] items-center px-3 py-3 ac-divider-top ac-body-s"><span class="flex items-center gap-2"><span class="ac-live-dot" style="background:' + colorOf(slug) + '"></span>' + esc(p.name) + '</span>' +
            '<span class="text-right">' + (v == null ? '–' : esc(fmt(p, v) + (p.unit ? ' ' + p.unit : ''))) + '</span>' +
            '<span class="text-right ac-text-subtle">' + (st ? '▴ ' + fmt(p, st.max) + ' ▾ ' + fmt(p, st.min) : '–') + '</span></div>';
        }).join('') + '</div>';
    } else {
      html = '<div class="flex flex-col gap-3">' + live.sel.map(function (slug) {
        var p = paramBySlug[slug], v = last(slug), st = live.stats[slug];
        return '<div class="ac-live-card"><div class="flex items-start justify-between"><div class="flex flex-col gap-1"><span class="flex items-center gap-2 ac-body-m"><span class="ac-live-dot" style="background:' + colorOf(slug) + '"></span>' + esc(p.name) + '</span>' +
          (st ? '<span class="ac-body-s ac-text-subtle">▴ ' + fmt(p, st.max) + '&nbsp;&nbsp;▾ ' + fmt(p, st.min) + '</span>' : '') + '</div>' +
          '<span class="flex items-start gap-1"><span style="font-size:26px;font-weight:600;line-height:30px">' + (v == null ? '–' : esc(fmt(p, v))) + '</span><span class="ac-body-s">' + esc(p.unit || '') + '</span></span></div>' +
          (typeof v === 'number' ? chartSvg(slug) : '') + '</div>';
      }).join('') + '</div>';
    }
    box.innerHTML = html;
  }
  function renderLiveFooter() {
    var f = panel.querySelector('[data-live-footer]');
    if (!f) return;
    var running = live.status === 'running' || live.status === 'paused';
    if (compactMq.matches) {
      // staging < 600: marker, session timer, stop (icon), pause / resume filling the rest
      f.innerHTML =
        '<button type="button" class="ac-icon-btn ac-icon-btn--outlined" style="color:var(--ac-icon-default)" aria-label="Add marker"' + (running ? '' : ' disabled style="opacity:.4"') + '>' + icon('marker') + '</button>' +
        '<span class="flex flex-col"><span class="ac-body-s ac-text-subtle">Session</span><span style="font-family:Fabrikat;font-weight:700;font-size:20px;line-height:22px">' + timeLabel(live.elapsed) + '</span></span>' +
        '<button type="button" class="ac-icon-btn ac-icon-btn--outlined" style="color:var(--ac-icon-danger)" aria-label="Stop" data-live-stop>' + icon('stop', 'w-4 h-4') + '</button>' +
        '<button type="button" class="ac-btn ac-btn--filled flex-1" data-live-pause' + (running ? '' : ' disabled') + '>' + (live.status === 'paused' ? 'Resume' : 'Pause') + '</button>';
      return;
    }
    f.innerHTML =
      '<span class="flex gap-2">' +
        '<button type="button" class="ac-icon-btn ac-icon-btn--outlined" style="color:var(--ac-icon-default)" aria-label="Toggle parameter list" data-live-collapse>' + icon('left-panel-close') + '</button>' +
        '<button type="button" class="ac-icon-btn ac-icon-btn--outlined" style="color:var(--ac-icon-default)" aria-label="Add marker"' + (running ? '' : ' disabled style="opacity:.4"') + '>' + icon('marker') + '</button>' +
      '</span>' +
      '<span class="ml-auto flex flex-col items-center"><span class="ac-body-s ac-text-subtle">Session</span><span style="font-family:Fabrikat;font-weight:700;font-size:20px;line-height:22px">' + timeLabel(live.elapsed) + '</span></span>' +
      (running
        ? '<button type="button" class="ac-btn ac-btn--danger w-[110px]" data-live-stop>' + icon('stop', 'w-4 h-4') + 'Stop</button>' +
          '<button type="button" class="ac-btn ac-btn--filled w-[116px]" data-live-pause>' + icon(live.status === 'running' ? 'pause' : 'play', 'w-4 h-4') + (live.status === 'running' ? 'Pause' : 'Resume') + '</button>'
        : '<button type="button" class="ac-btn ac-btn--filled w-[150px]" data-live-start' + (live.sel.length ? '' : ' disabled') + '>Start readout</button>');
  }
  var collapsed = false;
  // < 840px: idle shows only the parameter list (footer: Deselect all from 600px, n/5 selected, Start);
  // a readout shows only the live view (staging /real-time-data/live-view/grid).
  function renderLiveNarrow(rows) {
    var views = [['grid', 'grid', 'Grid'], ['list', 'list', 'List'], ['graph', 'area-chart', 'Graph']];
    if (live.status === 'idle' || live.status === 'connecting') {
      panel.innerHTML =
        '<div class="h-full flex flex-col gap-4">' +
          '<label class="ac-search">' + icon('search', 'ac-search__icon') + '<input class="ac-input" type="search" placeholder="Search parameters..." data-live-search value="' + esc(live.q) + '"></label>' +
          '<div class="ac-param-table flex-1 min-h-0 flex flex-col"><div class="ac-param-table__head ac-body-s"><span>Parameter</span><span>Unit</span></div><div class="ac-scroll flex-1 min-h-0">' + rows + '</div></div>' +
          '<div class="flex items-center gap-4">' +
            '<button type="button" class="ac-btn ac-btn--text max-[599px]:hidden"' + (live.sel.length ? '' : ' disabled style="background:transparent;border-color:transparent"') + ' data-live-deselect>Deselect all</button>' +
            '<span class="ac-body-s ac-text-subtle min-[600px]:ml-auto">' + live.sel.length + '/' + MAX_PARAMS + ' selected</span>' +
            '<button type="button" class="ac-btn ac-btn--filled max-[599px]:ml-auto" data-live-start' + (live.sel.length && live.status === 'idle' ? '' : ' disabled') + '>Start</button>' +
          '</div>' +
        '</div>';
      return;
    }
    panel.innerHTML =
      '<div class="h-full flex flex-col">' +
        '<div class="flex items-center gap-2 pb-4 ac-divider-bottom">' +
          '<div class="ac-segmented ac-segmented--small ac-segmented--outlined">' + views.map(function (v) {
            return '<button type="button" class="ac-segmented__opt min-w-[80px]' + (live.view === v[0] ? ' is-selected' : '') + '" data-live-view="' + v[0] + '" aria-label="' + v[2] + '">' + icon(v[1]) + '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="flex-1 min-h-0 ac-scroll pt-4 pr-1" data-live-content></div>' +
        '<div class="flex items-center gap-[var(--ac-space-s)] pt-4 ac-divider-top" data-live-footer></div>' +
      '</div>';
    renderLiveContent();
    renderLiveFooter();
  }
  function renderLive() {
    var q = live.q.toLowerCase();
    var rows = D.liveParams.filter(function (p) { return !q || p.name.toLowerCase().indexOf(q) !== -1; }).map(function (p) {
      var on = live.sel.indexOf(p.slug) !== -1;
      return '<label class="ac-param-row' + (on ? ' is-selected' : '') + '"><input type="checkbox" class="ac-checkbox" data-param="' + esc(p.slug) + '"' + (on ? ' checked' : '') + (!on && live.sel.length >= MAX_PARAMS ? ' disabled' : '') + '>' +
        '<span class="ac-body-l">' + esc(p.name) + '</span><span class="ac-param-row__unit ac-body-m">' + esc(p.unit || '') + '</span></label>';
    }).join('');
    var idle = live.status === 'idle' || live.status === 'connecting';
    if (compactMq.matches || (narrowMq.matches && idle)) { renderLiveNarrow(rows); return; }
    // 600–839: a running readout uses the tablet layout with the parameter list collapsed
    if (narrowMq.matches && !idle) collapsed = true;
    var running = live.status === 'running' || live.status === 'paused';
    var views = [['grid', 'grid', 'Grid'], ['list', 'list', 'List'], ['graph', 'area-chart', 'Graph']];
    panel.innerHTML =
      '<div class="h-full grid ' + (collapsed ? 'grid-cols-[0_1fr] gap-0' : 'grid-cols-[360px_1fr] gap-[var(--ac-space-major)]') + ' grid-rows-[1fr_auto]">' +
        '<div class="flex flex-col gap-3 min-h-0 overflow-hidden">' +
          '<label class="ac-search">' + icon('search', 'ac-search__icon') + '<input class="ac-input" type="search" placeholder="Search parameters..." data-live-search value="' + esc(live.q) + '"></label>' +
          '<div class="ac-param-table flex-1 min-h-0 flex flex-col"><div class="ac-param-table__head ac-body-s"><span>Parameter</span><span>Unit</span></div><div class="ac-scroll flex-1 min-h-0">' + rows + '</div></div>' +
        '</div>' +
        '<div class="flex flex-col min-h-0">' +
          '<div class="flex items-center gap-2 pb-4 ac-divider-bottom">' +
            '<div class="ac-segmented ac-segmented--small ac-segmented--outlined' + (running ? '' : ' is-disabled') + '">' + views.map(function (v) {
              return '<button type="button" class="ac-segmented__opt' + (live.view === v[0] ? ' is-selected' : '') + '" data-live-view="' + v[0] + '">' + icon(v[1]) + v[2] + '</button>';
            }).join('') + '</div>' +
            (live.view === 'graph' && running ? '<span class="ml-auto flex gap-2"><button type="button" class="ac-chip ac-chip--lead">' + icon('merge', 'w-4 h-4') + 'Merge</button><span class="ac-chip">10 sec ' + icon('chevron-down', 'w-3 h-3') + '</span></span>' : '') +
          '</div>' +
          '<div class="flex-1 min-h-0 ac-scroll pt-4 pr-1" data-live-content></div>' +
        '</div>' +
        '<div class="flex items-center justify-between pt-4 ac-divider-top' + (collapsed ? ' hidden' : '') + '"><button type="button" class="ac-btn ac-btn--text"' + (live.sel.length ? '' : ' disabled style="background:transparent;border-color:transparent"') + ' data-live-deselect>Deselect all</button><span class="ac-body-s ac-text-subtle">' + live.sel.length + '/' + MAX_PARAMS + ' selected</span></div>' +
        '<div class="flex items-center gap-4 pt-4 ac-divider-top col-start-2" data-live-footer></div>' +
      '</div>';
    renderLiveContent();
    renderLiveFooter();
  }

  /* ---------- Tabs ---------- */
  function render() {
    root.querySelectorAll('[data-tab]').forEach(function (b) { b.classList.toggle('is-selected', b.getAttribute('data-tab') === tab); });
    if (tab !== 'live' && live.status !== 'idle') { clearInterval(live.timer); live.status = 'idle'; }
    root.querySelector('[data-ecu-toolbar]').classList.toggle('hidden', fnDetailOnly());
    if (tab === 'dtc') renderDtc(); else if (tab === 'functions') renderFunctions(); else renderLive();
    setUrl();
  }
  function ecuInfo() {
    var body =
      '<div class="ac-card-list" style="background:transparent">' +
        '<div class="ac-card-list__row" style="padding-left:0;padding-right:0"><span class="ac-card-list__key">Name</span><span class="ac-card-list__val">' + esc(system.name) + '</span></div>' +
        '<div class="ac-card-list__row" style="padding-left:0;padding-right:0"><span class="ac-card-list__key">System Type</span><span class="ac-card-list__val">' + esc(system.type) + '</span></div>' +
        '<div class="ac-card-list__row" style="padding-left:0;padding-right:0"><span class="ac-card-list__key">System Group</span><span class="ac-card-list__val">' + icon(group.icon) + esc(group.short) + '</span></div>' +
      '</div>' +
      '<h3 class="ac-section-title mt-6 mb-3">System technical data</h3>' +
      '<div class="ac-card-list">' + [['search', 'Diagnostic trouble code'], ['checklist', 'Maintenance plans'], ['scheme', 'Wiring diagrams']].map(function (r) {
        return '<a class="ac-card-list__row ac-card-list__row--link" style="justify-content:flex-start;gap:12px" href="' + AC.base + 'tech-data/">' + icon(r[0]) + '<span class="ac-body-m" style="color:var(--ac-text-default)">' + r[1] + '</span></a>';
      }).join('') + '</div>';
    AC.sheet({ title: 'ECU Information', body: body });
  }

  // App bar back: on narrow screens a function detail goes back to the function list first.
  var backBtn = document.querySelector('[data-ac-back]');
  if (backBtn) backBtn.addEventListener('click', function (e) {
    if (fnDetailOnly()) { e.preventDefault(); fn.selected = null; renderFunctions(); setUrl(); return; }
    if (tab === 'live' && compactMq.matches && (live.status === 'running' || live.status === 'paused')) {
      e.preventDefault(); clearInterval(live.timer); live.status = 'idle'; live.elapsed = 0; renderLive();
    }
  });
  function onBp() { if (tab === 'functions') renderFunctions(); else if (tab === 'live') renderLive(); }
  if (narrowMq.addEventListener) { narrowMq.addEventListener('change', onBp); compactMq.addEventListener('change', onBp); }
  root.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-tab]'))) { tab = t.getAttribute('data-tab'); render(); return; }
    if (e.target.closest('[data-ecu-info]')) { ecuInfo(); return; }
    if ((t = e.target.closest('[data-dtc]'))) {
      var d = ecuCodes().filter(function (x) { return x.code === t.getAttribute('data-dtc'); })[0];
      AC.dtcDetail({ dtc: d, system: system }, { hideEcuLink: true }); return;
    }
    if (e.target.closest('[data-read]')) { readCodes(); return; }
    if (e.target.closest('[data-clear]')) { clearCodes(); return; }
    if ((t = e.target.closest('[data-fn-cat]'))) {
      var c = t.getAttribute('data-fn-cat'), i = fn.cats.indexOf(c);
      if (i === -1) fn.cats.push(c); else fn.cats.splice(i, 1);
      renderFunctions(); return;
    }
    if ((t = e.target.closest('[data-fn]'))) { fn.selected = t.getAttribute('data-fn'); renderFunctions(); setUrl(); return; }
    if ((t = e.target.closest('[data-start-fn]'))) {
      location.href = AC.base + 'system-ecu/function/?id=' + encodeURIComponent(system.id) + '&fn=' + encodeURIComponent(t.getAttribute('data-start-fn'));
      return;
    }
    if ((t = e.target.closest('[data-live-view]'))) { live.view = t.getAttribute('data-live-view'); renderLive(); return; }
    if (e.target.closest('[data-live-start]')) { startReadout(); return; }
    if (e.target.closest('[data-live-stop]')) { stopReadout(); return; }
    if (e.target.closest('[data-live-pause]')) { pauseResume(); return; }
    if (e.target.closest('[data-live-deselect]')) { live.sel = []; persistSel(); renderLive(); return; }
    if (e.target.closest('[data-live-collapse]')) { collapsed = !collapsed; renderLive(); return; }
  });
  root.addEventListener('change', function (e) {
    var t = e.target.closest('[data-param]');
    if (!t) return;
    var slug = t.getAttribute('data-param'), i = live.sel.indexOf(slug);
    if (t.checked && i === -1 && live.sel.length < MAX_PARAMS) live.sel.push(slug);
    if (!t.checked && i !== -1) live.sel.splice(i, 1);
    persistSel(); renderLive();
  });
  root.addEventListener('input', function (e) {
    if (e.target.matches('[data-fn-search]')) {
      fn.q = e.target.value.trim().toLowerCase();
      var pos = e.target.selectionStart; renderFunctions();
      var inp = panel.querySelector('[data-fn-search]'); inp.focus(); inp.setSelectionRange(pos, pos);
    }
    if (e.target.matches('[data-live-search]')) {
      live.q = e.target.value;
      var p2 = e.target.selectionStart; renderLive();
      var inp2 = panel.querySelector('[data-live-search]'); inp2.focus(); inp2.setSelectionRange(p2, p2);
    }
  });

  render();
})();
