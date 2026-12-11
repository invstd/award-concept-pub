/*
 * award-concept uplift — Diagnostics (Figma Award Approach "Diagnostic - Start" 01 / 02 / 03).
 * Same flows as award-concept-system-scan.js (preconditions → preparing → per-system progress →
 * engine mismatch → scan complete, ECU/DTC views, Group / Only errors, sort, clear DTCs, DTC
 * detail, search), rendered with the acu- components (award-concept-uplift-ui.js):
 *   01 initial: DTC pane shows the empty card; action bar Scan all systems | Generate report, Clear DTCs
 *   02 selection: the scan selection menu next to Scan (All systems / Custom); Custom turns on checkboxes
 *   03 scanning: spinner + green border on the scanning category, skeleton DTC cards that are
 *      replaced by DTC cards as systems finish, car scan sweep, Cancel + progress bar + counters.
 */
(function () {
  var AC = window.AC, ACU = window.ACU; if (!AC || !ACU) return;
  // No active vehicle → Quick Connect (same as the prototype page).
  if (AC.state.noVehicle) { location.replace(AC.base + 'quick-connect/'); return; }
  var D = AC.data, esc = AC.esc, icon = AC.icon;
  var pageEl = document.getElementById('ac-diagnostics');
  var root = document.getElementById('ac-system-scan');
  var headEl = root.querySelector('[data-acu-head]');
  var sysHeadEl = root.querySelector('[data-acu-systems-head]');
  var sysEl = root.querySelector('[data-acu-systems]');
  var dtcHeadEl = root.querySelector('[data-acu-dtc-head]');
  var dtcEl = root.querySelector('[data-acu-dtc]');
  var footerEl = root.querySelector('[data-acu-footer]');
  var tasksEl = document.getElementById('ac-vehicle-tasks');
  var carEl = document.getElementById('ac-car');

  var SCAN_ORDER = ['@engine', 'brake-dsc', 'brake-parking', 'airbag-acsm', 'gearbox-egs', 'gearbox-gws', 'gearbox-vtg',
    'instrument-cluster', 'immobilizer-cas', 'airconditioning-ihka', 'tpms-bosch', 'multifunction-zgm', 'multifunction-icm', 'multifunction-lights'];
  var STEP_MS = 650;
  var SKELETON_SLOTS = 9;      // Figma 03: nine skeleton cards fill the DTC pane
  var SKELETON_STAGGER = 115.15; // ms between cards (2.35% of the 4.9s loop)

  var run = null; // { phase: 'preparing'|'scanning', order: [], index, done: {}, timer, t0, last }
  var ui = {
    view: AC.state.view || 'ecu',
    group: AC.state.groupView !== false,
    onlyErrors: !!AC.state.onlyErrors,
    open: null,
    sort: 'scan',
    scanMode: AC.state.scanMode || 'all', // 'custom' = selection mode (Figma 02)
    customSel: AC.state.customSel || [],
  };
  function persistUi() {
    AC.setState({ view: ui.view, groupView: ui.group, onlyErrors: ui.onlyErrors, scanMode: ui.scanMode, customSel: ui.customSel });
  }

  function hasScan() { return !!(AC.state.scan && AC.state.scan.status === 'done'); }
  function scanned() { return hasScan() || !!run; }
  function selecting() { return ui.scanMode === 'custom'; }
  function scanOrderIds() {
    var engineId = AC.currentEngine().id;
    var ids = SCAN_ORDER.map(function (id) { return id === '@engine' ? engineId : id; });
    if (selecting()) ids = ids.filter(function (id) { return ui.customSel.indexOf(id) !== -1; });
    return ids;
  }
  // Keeps looping animations (spinner, skeleton ripple) in phase across re-renders.
  function phaseDelay(offsetMs) { return 'animation-delay:' + Math.round(offsetMs - (Date.now() - (run ? run.t0 : 0))) + 'ms'; }

  /* ---------- Status of a system / group (prototype) ---------- */
  function systemStatus(s) {
    if (run) {
      if (run.order.indexOf(s.id) === -1) return { kind: 'skip' };
      if (run.phase === 'preparing') return { kind: 'waiting' };
      if (run.done[s.id]) return resultStatus(liveResult(s.id));
      if (run.order[run.index] === s.id) return { kind: 'running' };
      return { kind: 'waiting' };
    }
    var r = AC.resultFor(s.id);
    return r ? resultStatus(r) : { kind: 'none' };
  }
  function liveResult(id) {
    var sys = AC.systemsById[id];
    if (sys && sys.engine) id = D.vehicle.engineDetected.id;
    return D.scanResult[id] || { status: 'FINISHED', dtcs: [] };
  }
  function resultStatus(r) {
    if (r.dtcs && r.dtcs.length) return { kind: 'dtc', counts: AC.dtcCounts(r.dtcs) };
    if (r.status === 'FAILED') return { kind: 'failed' };
    return { kind: 'ok' };
  }
  function groupStatus(g) {
    var list = AC.systemsInGroup(g.id).map(systemStatus);
    if (list.some(function (s) { return s.kind === 'running'; })) return { kind: 'running' };
    if (list.some(function (s) { return s.kind === 'waiting'; })) return { kind: 'waiting' };
    var counts = { ACTIVE: 0, PENDING: 0, STORED: 0 }, anyDtc = false;
    list.forEach(function (s) { if (s.kind === 'dtc') { anyDtc = true; ['ACTIVE', 'PENDING', 'STORED'].forEach(function (k) { counts[k] += s.counts[k] || 0; }); } });
    if (anyDtc) return { kind: 'dtc', counts: counts };
    if (list.some(function (s) { return s.kind === 'failed'; })) return { kind: 'failed' };
    if (list.some(function (s) { return s.kind === 'ok'; })) return { kind: 'ok' };
    return { kind: 'none' };
  }
  function isError(st) { return st.kind === 'dtc' || st.kind === 'failed'; }
  function statusHtml(st) {
    if (st.kind === 'dtc') {
      var out = '';
      if (st.counts.ACTIVE) out += '<span class="ac-dtc-count acu-count ac-dtc-count--active">' + st.counts.ACTIVE + '</span>';
      if (st.counts.PENDING) out += '<span class="ac-dtc-count acu-count ac-dtc-count--pending">' + st.counts.PENDING + '</span>';
      if (st.counts.STORED) out += '<span class="ac-dtc-count acu-count ac-dtc-count--stored">' + st.counts.STORED + '</span>';
      return '<span class="ac-status">' + out + '</span>';
    }
    if (st.kind === 'ok') return '<span class="ac-status ac-status--ok">' + icon('check-simple') + '</span>';
    if (st.kind === 'failed') return '<span class="ac-status ac-status--failed">' + icon('close') + '</span>';
    if (st.kind === 'waiting') return '<span class="ac-status ac-status--pending">' + icon('timer') + '</span>';
    if (st.kind === 'running') return '<span class="ac-status ac-status--pending">' + spinnerHtml() + '</span>';
    return '';
  }
  function spinnerHtml() { return '<span class="acu-spinner" style="' + phaseDelay(0) + '" aria-label="Scanning"></span>'; }

  /* ---------- Headers ---------- */
  var splitMq = window.matchMedia('(min-width: 1200px)');
  function isSplit() { return splitMq.matches; }
  function filterChips() {
    // During a scan Group keeps its look but cannot be changed (Figma 03); Only errors needs a finished scan.
    var lockGroup = run ? ' aria-disabled="true" tabindex="-1" style="pointer-events:none"' : '';
    return '<div class="flex gap-2">' +
      ACU.chip({ label: 'Group', selected: ui.group, attrs: 'data-toggle="group"' + lockGroup }) +
      ACU.chip({ label: 'Only errors', selected: ui.onlyErrors, disabled: !!run || !hasScan(), attrs: 'data-toggle="errors"' }) +
    '</div>';
  }
  function sortHtml(disabled) {
    return '<div class="acu-menu-anchor ml-auto">' +
      ACU.selectChip({ label: ui.sort === 'scan' ? 'Scan order' : 'Status', disabled: disabled, attrs: 'data-sort-trigger' }) +
      '<div class="ac-menu right-0 top-[36px]" data-sort-menu hidden>' +
        '<button type="button" class="ac-menu__item" data-sort="scan">Scan order' + (ui.sort === 'scan' ? icon('check-simple') : '') + '</button>' +
        '<button type="button" class="ac-menu__item" data-sort="status">Status' + (ui.sort === 'status' ? icon('check-simple') : '') + '</button>' +
      '</div></div>';
  }
  function renderHeads() {
    // ≥ 1200: one title row per column (Figma)
    sysHeadEl.innerHTML = '<h2 class="acu-title">Systems</h2>' + filterChips();
    dtcHeadEl.innerHTML = '<h2 class="acu-title">DTCs' + (scanned() ? ' (' + liveDtcCount() + ')' : '') + '</h2>' + sortHtml(!hasScan() || !!run);
    // < 1200: prototype header (hint before a scan, then ECU | DTC + filters or sort)
    if (isSplit()) { headEl.innerHTML = ''; return; }
    if (!scanned()) { headEl.innerHTML = '<p class="ac-info-bar ac-body-m w-full">Tap on a category to view its sub systems</p>'; return; }
    var seg = '<div class="ac-segmented acu-tabs">' + ['ecu', 'dtc'].map(function (v) {
      return '<button type="button" class="ac-segmented__opt' + (ui.view === v ? ' is-selected' : '') + '" data-view="' + v + '">' + v.toUpperCase() + '</button>';
    }).join('') + '</div>'; // sentence case (D-26); no divider after the tabs
    headEl.innerHTML = seg + (ui.view === 'ecu' ? '<div class="ml-auto">' + filterChips() + '</div>' : sortHtml(!!run));
  }

  /* ---------- Systems ---------- */
  function checkboxFor(ids, label, attr) {
    if (!selecting()) return '';
    var n = ids.filter(function (id) { return ui.customSel.indexOf(id) !== -1; }).length;
    return ACU.checkbox({ checked: n && n === ids.length, disabled: !!run, label: 'Select ' + label, attrs: attr });
  }
  function subsystemRow(s) {
    var st = systemStatus(s);
    if (st.kind === 'skip' && run) st = { kind: 'none' };
    var g = AC.groupsById[s.group];
    return ACU.systemRow({
      href: AC.base + 'system-ecu/?id=' + encodeURIComponent(s.id), attrs: 'data-system="' + esc(s.id) + '"',
      checkbox: checkboxFor([s.id], s.name, 'data-sel-system="' + esc(s.id) + '"'),
      icon: g.icon, label: esc(s.name), status: statusHtml(st),
    });
  }
  function systemsHtml() {
    var filterErr = ui.onlyErrors && hasScan() && !run;
    var groups = D.groups.filter(function (g) { return AC.systemsInGroup(g.id).length; });
    if (filterErr) groups = groups.filter(function (g) { return isError(groupStatus(g)); });
    var html;
    if (!ui.group && scanned()) {
      var systems = [];
      groups.forEach(function (g) { systems = systems.concat(AC.systemsInGroup(g.id)); });
      if (filterErr) systems = systems.filter(function (s) { return isError(systemStatus(s)); });
      html = '<div class="acu-systems">' + systems.map(subsystemRow).join('') + '</div>';
    } else {
      html = '<div class="acu-systems">' + groups.map(function (g) {
        var st = groupStatus(g);
        var systems = AC.systemsInGroup(g.id);
        if (filterErr) systems = systems.filter(function (s) { return isError(systemStatus(s)); });
        var open = ui.open === g.id, scanning = st.kind === 'running';
        var cls = 'acu-system' + (open ? ' is-open' : '') + (scanning ? ' is-scanning' : '') + (run && run.phase === 'preparing' ? ' is-waiting' : '');
        var showStatus = run ? (scanning ? { kind: 'none' } : st) : (hasScan() ? st : { kind: 'none' });
        var ids = AC.systemsInGroup(g.id).map(function (s) { return s.id; });
        return '<div class="' + cls + '" data-group="' + g.id + '">' +
          ACU.systemRow({
            tag: 'div', attrs: 'role="button" tabindex="0" data-acc="' + g.id + '" aria-expanded="' + open + '"',
            checkbox: checkboxFor(ids, AC.groupName(g), 'data-sel-group="' + g.id + '"'),
            icon: g.icon, iconHtml: scanning ? spinnerHtml() : null, label: esc(AC.groupName(g)), status: statusHtml(showStatus), chevron: true,
          }) +
          '<div class="acu-system-body"><div><div class="acu-subsystems">' + systems.map(subsystemRow).join('') + '</div></div></div>' +
        '</div>';
      }).join('') + '</div>';
    }
    if (hasScan() && !run) {
      var total = AC.allDtcs().length;
      var scannedCount = scanOrderIdsForLast().filter(function (id) { var r = AC.resultFor(id); return r && r.status !== 'FAILED'; }).length;
      html += '<p class="ac-info-bar ac-body-m">Last scan: ' + esc(D.lastScan.label) + ' (Systems: ' + scannedCount + ', DTCs: ' + total + ')</p>';
    }
    return html;
  }
  function scanOrderIdsForLast() {
    var only = AC.state.scan && AC.state.scan.only;
    var engineId = AC.currentEngine().id;
    var ids = SCAN_ORDER.map(function (id) { return id === '@engine' ? engineId : id; });
    return only ? ids.filter(function (id) { return only.indexOf(id) !== -1; }) : ids;
  }

  /* ---------- DTCs ---------- */
  var STATUS_RANK = { ACTIVE: 0, PENDING: 1, STORED: 2 };
  function liveEntries() {
    var out = [];
    run.order.forEach(function (id) {
      if (!run.done[id]) return;
      var sys = AC.systemsById[id];
      liveResult(id).dtcs.forEach(function (d) { out.push({ dtc: d, system: sys, fresh: id === run.last }); });
    });
    return out;
  }
  function liveDtcCount() { return run ? liveEntries().length : AC.allDtcs().length; }
  function dtcCard(e, cls) {
    var html = AC.dtcItemHtml(e, 'data-dtc="' + esc(e.dtc.code) + '" data-dtc-system="' + esc(e.system.id) + '"');
    return cls ? html.replace('class="ac-dtc-item ', 'class="ac-dtc-item ' + cls + ' ') : html;
  }
  function dtcHtml() {
    if (!scanned()) return ACU.dtcEmpty();
    if (run) {
      // Cards appear as soon as a system reports codes; the skeleton holds the rest of the pane.
      var live = liveEntries();
      var cards = live.length ? '<div class="acu-dtc-list">' + live.map(function (e) { return dtcCard(e, e.fresh ? 'is-new' : ''); }).join('') + '</div>' : '';
      var n = Math.max(2, SKELETON_SLOTS - live.length);
      var sk = '';
      for (var i = 0; i < n; i++) sk += '<div class="acu-skeleton" style="' + phaseDelay(i * SKELETON_STAGGER) + '" aria-hidden="true"></div>';
      // one wrapper: 8px between the last DTC card and the first skeleton (same as card to card)
      return '<div class="acu-dtc-live">' + cards + '<div class="acu-skeleton-list" aria-busy="true" aria-label="Loading trouble codes">' + sk + '</div></div>';
    }
    var all = AC.allDtcs(), list = all;
    var g = ui.open ? AC.groupsById[ui.open] : null;
    if (g) list = list.filter(function (e) { return e.system.group === g.id; });
    if (ui.sort === 'status') list = list.slice().sort(function (a, b) { return STATUS_RANK[a.dtc.status] - STATUS_RANK[b.dtc.status]; });
    var html = '';
    if (g) {
      html += '<div class="flex items-center gap-2"><span class="ac-body-s">Showing:</span>' +
        ACU.chip({ label: g.short, selected: true, attrs: 'data-clear-highlight' }) +
        '<span class="ml-auto ac-body-s ac-text-subtle">' + list.length + ' / ' + all.length + '</span></div>';
    }
    if (!list.length) {
      html += '<div class="ac-empty py-16">' + icon('check-outline', 'w-14 h-14') + '<span class="ac-empty__title">No trouble codes</span><span class="ac-body-m">No trouble codes were found.</span></div>';
    } else {
      html += '<div class="acu-dtc-list">' + list.map(function (e) { return dtcCard(e); }).join('') + '</div>';
    }
    return html;
  }

  /* ---------- Action bar ---------- */
  function renderFooter() {
    footerEl.classList.toggle('is-running', !!run);
    if (run) {
      var pct = 0, meta;
      if (run.phase === 'preparing') {
        meta = '<span>Preparing scan...</span>';
      } else {
        var doneCount = Object.keys(run.done).length;
        pct = doneCount / run.order.length * 100;
        meta = '<span>DTCs: ' + liveDtcCount() + '</span><span>Systems: ' + doneCount + '/' + run.order.length + '</span>';
      }
      footerEl.innerHTML = ACU.btn({ label: 'Cancel', icon: 'x', cls: 'acu-btn--primary acu-btn--danger-text', attrs: 'data-cancel-scan' }) + ACU.progress(pct, meta);
      return;
    }
    var done = hasScan(), split = isSplit();
    var n = ui.customSel.length;
    var label = selecting() ? 'Scan ' + n + ' system' + (n === 1 ? '' : 's') : 'Scan all systems';
    // Scan + scan selection (Figma 71311:25795): primary, then the instant-mix icon button with the
    // prototype's All systems / Custom menu (Custom turns on the checkboxes in the Systems list).
    footerEl.innerHTML =
      '<span class="acu-scan-control">' +
        ACU.btn({ label: label, variant: 'filled', cls: 'acu-btn--primary', disabled: selecting() && !n, attrs: 'data-start-scan' }) +
        '<span class="acu-menu-anchor">' +
          ACU.btn({ label: 'Scan selection', icon: 'instant-mix', iconOnly: true, cls: 'acu-btn--icon', attrs: 'data-filter-trigger aria-haspopup="menu"' }) +
          '<div class="ac-menu acu-scan-menu" role="menu" data-filter-menu hidden>' +
            '<button type="button" class="ac-menu__item" role="menuitemradio" aria-checked="' + !selecting() + '" data-mode="all">All systems' + (!selecting() ? icon('check-simple') : '') + '</button>' +
            '<button type="button" class="ac-menu__item" role="menuitemradio" aria-checked="' + selecting() + '" data-mode="custom">Custom' + (selecting() ? icon('check-simple') : '') + '</button>' +
          '</div>' +
        '</span>' +
      '</span>' +
      '<span class="acu-action-bar__spacer"></span>' +
      '<span class="acu-action-bar__group">' +
        ACU.btn({ label: 'Generate report', icon: 'reports', iconOnly: !split, cls: split ? '' : 'acu-btn--icon', href: AC.base + 'report-generation/', disabled: !done }) +
        ACU.btn({ label: 'Clear DTCs', icon: 'erase-codes', iconOnly: !split, cls: (split ? '' : 'acu-btn--icon ') + 'acu-btn--danger-text', disabled: !(done && AC.allDtcs().length), attrs: 'data-clear-dtcs' }) +
      '</span>';
  }

  /* ---------- Left pane ---------- */
  function renderLeft() {
    var session = scanned() || !!AC.state.session;
    var seen = tasksEl.querySelector('[data-ac-last-seen]');
    var bar = tasksEl.querySelector('[data-ac-session-bar]');
    seen.classList.toggle('hidden', session);
    bar.classList.toggle('hidden', !session);
    tasksEl.querySelector('[data-ac-last-seen-text]').textContent = 'Last seen: ' + AC.formatDate(new Date());
    carEl.classList.toggle('is-scanning', !!run); // sweep runs while preparing and scanning
    var tiles = document.getElementById('ac-tiles');
    tiles.classList.toggle('is-disabled', !!run);
    tiles.setAttribute('aria-disabled', run ? 'true' : 'false');
  }

  function render() {
    pageEl.setAttribute('data-acu-view', !isSplit() && ui.view === 'dtc' && scanned() ? 'dtc' : 'ecu');
    renderHeads();
    var top = sysEl.scrollTop;
    sysEl.innerHTML = systemsHtml();
    sysEl.scrollTop = top;
    dtcEl.innerHTML = dtcHtml();
    renderFooter();
    renderLeft();
    var sec = document.querySelector('[data-ac-vehicle-secondary]');
    if (sec) sec.textContent = AC.vehicleSecondary();
  }

  /* ---------- Scan flow (prototype) ---------- */
  // freezeAt: stop with that row still checking (a frozen Canvas frame, ?state=preconditions).
  function preconditions(freezeAt) {
    var rows = [
      { ic: 'wifi', label: 'Internet Connection' },
      { ic: 'signal', label: 'VCI Link' },
      { ic: 'car', label: 'Vehicle selection' },
      { ic: 'battery', label: 'Battery Voltage' },
    ];
    var body = '<div class="flex flex-col items-center gap-5 pt-2"><span class="ac-spinner ac-spinner--lg"></span><p class="ac-body-m">Preparing to start System Scan ...</p></div>' +
      '<div class="flex flex-col">' + rows.map(function (r, i) {
        return '<div class="ac-precondition" data-pre="' + i + '"><span>' + icon(r.ic) + '</span><span class="ac-body-m flex-1">' + r.label + '</span><span class="flex items-center gap-2" data-pre-status></span></div>';
      }).join('') + '</div>';
    var p = AC.dialog({ body: body, actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }], centerActions: true, dismissible: false });
    var overlay = document.getElementById('ac-overlay');
    var dlg = overlay.querySelector('.ac-dialog'); dlg.style.maxWidth = '366px'; dlg.style.paddingTop = '24px';
    var timers = [], i = 0;
    function tick() {
      var row = overlay.querySelector('[data-pre="' + i + '"] [data-pre-status]');
      if (!row) return;
      row.innerHTML = '<span class="ac-spinner" style="width:14px;height:14px"></span>';
      if (freezeAt != null && i === freezeAt) return;
      timers.push(setTimeout(function () {
        row.innerHTML = (i === 0 ? '<span class="ac-body-s" style="color:var(--ac-text-success)">Online</span>' : '') + '<span style="color:var(--ac-icon-brand)">' + icon('check', 'w-5 h-5') + '</span>';
        i++;
        if (i < rows.length) tick(); else timers.push(setTimeout(function () { AC.closeOverlay('ok'); }, 350));
      }, 450));
    }
    tick();
    return p.then(function (v) { timers.forEach(clearTimeout); return v === 'ok'; });
  }

  function startScan() {
    if (run) return;
    preconditions().then(function (ok) {
      if (!ok) return;
      run = { phase: 'preparing', order: scanOrderIds(), index: 0, done: {}, t0: Date.now(), last: null };
      AC.setState({ session: true });
      ui.view = 'dtc'; ui.open = null; // below 1200px the DTC tab opens as the scan starts (cards arrive there); split view ignores it
      render();
      run.timer = setTimeout(stepScan, 1500);
    });
  }
  function stepScan() {
    if (!run) return;
    if (run.phase === 'preparing') { run.phase = 'scanning'; render(); run.timer = setTimeout(stepScan, STEP_MS); return; }
    run.last = run.order[run.index];
    run.done[run.last] = true;
    run.index++;
    render();
    if (run.index >= run.order.length) { run.timer = setTimeout(finishScan, 500); return; }
    run.timer = setTimeout(stepScan, STEP_MS);
  }
  function finishScan() {
    var order = run.order;
    var fullScan = !selecting();
    var current = AC.currentEngine().id;
    var needsEngine = current !== D.vehicle.engineDetected.id && order.indexOf(current) !== -1;
    run = null;
    AC.setState({ scan: { status: 'done', only: fullScan ? null : order, cleared: false } });
    persistUi(); // keep the tab in use (DTC since the scan started, unless switched); was reset to ECU
    render();
    var next = needsEngine ? engineMismatch() : Promise.resolve();
    next.then(scanComplete);
  }
  function engineMismatch() {
    var e = D.vehicle.engineDetected;
    return AC.dialog({
      icon: 'warning', title: 'Vehicle selection mismatch', wide: true,
      body: '<p class="ac-body-m">Detected engines do not match your vehicle selection. Confirm an engine to update it.</p>' +
        '<label class="flex items-center gap-3 ac-body-l py-2"><input type="radio" class="ac-radio" name="ac-engine" checked> ' + esc(e.name) + ' (Petrol)</label>',
      actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }, { id: 'confirm', label: 'Confirm', variant: 'filled' }],
      dismissible: false,
    }).then(function (v) {
      if (v === 'confirm') {
        var only = AC.state.scan.only;
        var prev = AC.currentEngine().id;
        if (only) only = only.map(function (id) { return id === prev ? e.id : id; });
        // the selection follows the engine too, so its checkbox stays ticked
        ui.customSel = ui.customSel.map(function (id) { return id === prev ? e.id : id; });
        AC.setState({ engineConfirmed: true, scan: { status: 'done', only: only, cleared: false }, customSel: ui.customSel });
        render();
      }
    });
  }
  function scanComplete() {
    var ids = scanOrderIdsForLast();
    var failed = ids.filter(function (id) { var r = AC.resultFor(id); return r && r.status === 'FAILED'; }).length;
    var all = AC.allDtcs();
    var withCodes = {};
    all.forEach(function (e) { withCodes[e.system.id] = true; });
    var c = AC.dtcCounts(all.map(function (e) { return e.dtc; }));
    var row = function (label, value) { return '<div class="ac-stat-row"><span class="ac-label-l">' + label + '</span>' + value + '</div>'; };
    var body = '<p class="ac-body-m ac-text-subtle">The vehicle scan has finished.</p><div>' +
      row('Scanned systems', '<span class="ac-text-subtle">' + (ids.length - failed) + ' / ' + ids.length + '</span>') +
      row('Not responding', '<span class="flex items-center gap-2"><span class="ac-text-subtle">' + failed + '</span><span style="color:var(--ac-text-danger)">' + icon('close') + '</span></span>') +
      row('Systems with trouble codes', '<span class="ac-text-subtle">' + Object.keys(withCodes).length + '</span>') +
      row('Total trouble codes', '<span class="ac-text-subtle">' + all.length + '</span>') + '</div>' +
      '<div class="grid grid-cols-3 gap-3">' +
        '<div class="ac-dtc-box acu-count-box ac-dtc-box--active"><span class="ac-headline-s">' + c.ACTIVE + '</span><span class="ac-body-s">Active</span></div>' +
        '<div class="ac-dtc-box acu-count-box ac-dtc-box--pending"><span class="ac-headline-s">' + c.PENDING + '</span><span class="ac-body-s">Pending</span></div>' +
        '<div class="ac-dtc-box acu-count-box ac-dtc-box--stored"><span class="ac-headline-s">' + c.STORED + '</span><span class="ac-body-s">Stored</span></div>' +
      '</div>' + (failed ? '<p class="ac-body-s ac-text-subtle">*Additional trouble codes may exist in unscanned systems</p>' : '');
    return AC.dialog({ title: 'Scan complete', body: body, actions: [{ id: 'view', label: 'View result', variant: 'filled', block: true }], centerActions: true });
  }
  function cancelScan() {
    if (!run) return;
    clearTimeout(run.timer);
    var done = Object.keys(run.done);
    run = null;
    if (done.length) AC.setState({ scan: { status: 'done', only: done, cleared: false } });
    render();
  }
  function clearDtcs() {
    AC.dialog({
      title: 'Clear all trouble codes?', wide: true,
      body: '<p class="ac-body-m">This will clear all stored and pending DTCs from the vehicle and re-scan the systems afterward.</p>',
      actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }, { id: 'clear', label: 'Clear', variant: 'danger-filled' }],
    }).then(function (v) {
      if (v !== 'clear') return;
      var only = AC.state.scan && AC.state.scan.only;
      AC.dialog({ body: '<div class="flex flex-col items-center gap-5 py-4"><span class="ac-spinner ac-spinner--lg"></span><p class="ac-body-m">Clearing trouble codes ...</p></div>', dismissible: false });
      setTimeout(function () {
        AC.closeOverlay();
        AC.setState({ scan: { status: 'done', only: only, cleared: true } });
        render();
      }, 1800);
    });
  }

  /* ---------- Search panel (prototype) ---------- */
  var searchDefault = tasksEl.querySelector('[data-ac-tasks-default]');
  var searchPanel = tasksEl.querySelector('[data-ac-tasks-search]');
  var searchInput = tasksEl.querySelector('[data-ac-search-input]');
  var searchResults = tasksEl.querySelector('[data-ac-search-results]');
  var searchCats = [];
  // Staging function list: all system groups, functions + live data (shared renderer in award-concept-app.js)
  function renderSearch() {
    searchResults.innerHTML = AC.functionSearchHtml(searchInput.value, searchCats);
  }
  function openSearch() {
    searchDefault.classList.add('hidden');
    searchPanel.classList.remove('hidden'); searchPanel.classList.add('flex');
    renderSearch();
    searchInput.focus();
  }
  function closeSearch() {
    searchPanel.classList.add('hidden'); searchPanel.classList.remove('flex');
    searchDefault.classList.remove('hidden');
    searchInput.value = ''; searchCats = [];
    searchPanel.querySelectorAll('[data-cat]').forEach(function (c) { c.classList.remove('is-selected'); });
  }
  tasksEl.addEventListener('click', function (e) {
    if (e.target.closest('[data-ac-open-search]')) openSearch();
    if (e.target.closest('[data-ac-close-search]')) closeSearch();
    // × inside the field: reset query and category filters, keep search open
    if (e.target.closest('[data-acu-reset-search]')) {
      e.preventDefault();
      searchInput.value = ''; searchCats = [];
      searchPanel.querySelectorAll('[data-cat]').forEach(function (c) { c.classList.remove('is-selected'); });
      renderSearch(); searchInput.focus();
      return;
    }
    var cat = e.target.closest('[data-cat]');
    if (cat) {
      var c = cat.getAttribute('data-cat'), i = searchCats.indexOf(c);
      if (i === -1) searchCats.push(c); else searchCats.splice(i, 1);
      cat.classList.toggle('is-selected', i === -1);
      renderSearch();
    }
  });
  searchInput.addEventListener('input', renderSearch);

  /* ---------- Events ---------- */
  root.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-view]'))) { ui.view = t.getAttribute('data-view'); persistUi(); render(); return; }
    if ((t = e.target.closest('[data-toggle]'))) {
      if (t.getAttribute('data-toggle') === 'group') ui.group = !ui.group; else ui.onlyErrors = !ui.onlyErrors;
      persistUi(); render(); return;
    }
    if ((t = e.target.closest('[data-sel-group]'))) {
      e.stopPropagation();
      var ids = AC.systemsInGroup(t.getAttribute('data-sel-group')).map(function (s) { return s.id; });
      var allOn = ids.every(function (id) { return ui.customSel.indexOf(id) !== -1; });
      ui.customSel = ui.customSel.filter(function (id) { return ids.indexOf(id) === -1; });
      if (!allOn) ui.customSel = ui.customSel.concat(ids);
      persistUi(); render(); return;
    }
    if ((t = e.target.closest('[data-sel-system]'))) {
      e.preventDefault(); e.stopPropagation();
      var id = t.getAttribute('data-sel-system'), i = ui.customSel.indexOf(id);
      if (i === -1) ui.customSel.push(id); else ui.customSel.splice(i, 1);
      persistUi(); render(); return;
    }
    if ((t = e.target.closest('[data-acc]'))) {
      var g = t.getAttribute('data-acc');
      ui.open = ui.open === g ? null : g;
      render(); return;
    }
    if (e.target.closest('[data-clear-highlight]')) { ui.open = null; render(); return; }
    if ((t = e.target.closest('[data-dtc]'))) {
      var sys = AC.systemsById[t.getAttribute('data-dtc-system')];
      var r = run ? liveResult(sys.id) : AC.resultFor(sys.id);
      var d = r.dtcs.filter(function (x) { return x.code === t.getAttribute('data-dtc'); })[0];
      AC.dtcDetail({ dtc: d, system: sys }); return;
    }
    if (e.target.closest('[data-sort-trigger]')) { var sm = root.querySelector('[data-sort-menu]:not([hidden])') || visibleSortMenu(); if (sm) sm.hidden = !sm.hidden; return; }
    if ((t = e.target.closest('[data-sort]'))) { ui.sort = t.getAttribute('data-sort'); render(); return; }
    if (e.target.closest('[data-filter-trigger]')) { var fm = root.querySelector('[data-filter-menu]'); fm.hidden = !fm.hidden; return; }
    if ((t = e.target.closest('[data-mode]'))) { ui.scanMode = t.getAttribute('data-mode'); persistUi(); render(); return; }
    if (e.target.closest('[data-start-scan]')) { startScan(); return; }
    if (e.target.closest('[data-cancel-scan]')) { cancelScan(); return; }
    if (e.target.closest('[data-clear-dtcs]')) { clearDtcs(); return; }
  });
  // Two sort menus exist (column head ≥ 1200, pane head below); open the one that is on screen.
  function visibleSortMenu() {
    var menus = root.querySelectorAll('[data-sort-menu]');
    for (var i = 0; i < menus.length; i++) if (menus[i].parentElement.offsetParent) return menus[i];
    return null;
  }
  root.addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('[data-acc]');
    if (t && e.target === t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.click(); }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-sort-trigger], [data-sort-menu]')) root.querySelectorAll('[data-sort-menu]').forEach(function (s) { s.hidden = true; });
    if (!e.target.closest('[data-filter-trigger], [data-filter-menu]')) { var fm = root.querySelector('[data-filter-menu]'); if (fm) fm.hidden = true; }
  });

  if (splitMq.addEventListener) splitMq.addEventListener('change', render);

  /* ---------- Frozen states for the Studio Canvas ----------
   * Inside the Canvas (AC.embedded: a fresh demo, nothing saved), ?state= sets the page up in one
   * step of the scan flow and holds it there, so the board can show each step side by side
   * (studio.config.json → canvas.axes.state). Loop animations (spinner, skeleton ripple) keep running.
   *   initial | selection | preconditions | preparing | scanning | complete | done
   * complete = the results with the "Scan complete" dialog open; done = the results after it.
   */
  var frozen = AC.embedded ? new URLSearchParams(location.search).get('state') : null;
  if (frozen === 'selection') {
    ui.customSel = scanOrderIds().slice(0, 4); // picked from the full order, before custom mode filters it
    ui.scanMode = 'custom';
  } else if (frozen === 'preconditions') {
    preconditions(2);
  } else if (frozen === 'preparing' || frozen === 'scanning') {
    var order = scanOrderIds(), doneCount = frozen === 'scanning' ? 5 : 0, done = {};
    order.slice(0, doneCount).forEach(function (id) { done[id] = true; });
    AC.setState({ session: true });
    run = { phase: frozen, order: order, index: doneCount, done: done, t0: Date.now(), last: doneCount ? order[doneCount - 1] : null };
    ui.view = 'dtc'; // same as a live scan: phones open on the DTC tab
  } else if (frozen === 'complete' || frozen === 'done') {
    AC.setState({ session: true, scan: { status: 'done', only: null, cleared: false } });
  }
  render();
  if (frozen === 'complete') scanComplete();
})();
