/*
 * award-concept shared app script (mirror of the ODA staging UI, demo mode).
 * Navigation drawer, demo state (localStorage, award-concept-* keys), dialogs/sheets and
 * helpers shared by the page scripts. Exposes window.AC.
 */
(function () {
  var dataEl = document.getElementById('ac-demo-data');
  var DATA = dataEl ? JSON.parse(dataEl.textContent) : {};
  var BASE = window.AC_BASE || '/award-concept/';
  var ASSETS = window.AC_ASSETS || '/assets/';
  var STATE_KEY = 'award-concept-state';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icon(name, cls) {
    return '<svg class="ac-icon ' + (cls || 'w-5 h-5') + '" aria-hidden="true"><use href="' + ASSETS + 'images/award-concept/icons.svg#' + name + '"></use></svg>';
  }

  /* ---------- State ---------- */
  // Inside the Studio Canvas (canvas-embed.js marks <html data-canvas-embed>) every frame starts
  // from a fresh demo and keeps its state in memory: frames on one board must not change each
  // other, or the demo saved on this device.
  var EMBEDDED = document.documentElement.hasAttribute('data-canvas-embed');
  function loadState() {
    if (EMBEDDED) return {};
    try { return JSON.parse(localStorage.getItem(STATE_KEY)) || {}; } catch (e) { return {}; }
  }
  var state = loadState();
  function saveState() {
    if (EMBEDDED) return;
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function setState(patch) {
    Object.keys(patch).forEach(function (k) { state[k] = patch[k]; });
    saveState();
  }
  function resetDemo() {
    try { localStorage.removeItem(STATE_KEY); } catch (e) {}
    state = {};
  }

  /* ---------- Which version is "home": the uplift or the mirror ----------
   * Pages with an uplift twin: Diagnostics (/diagnostics-uplift/) and Garage (/garage-uplift/). Opening an uplift
   * page makes the uplift home; opening the mirror's /diagnostics/ or /garage/ makes the mirror home (one setting
   * for both pairs: the reader picks a version, not a page). Every link or redirect to those pages (back arrows on
   * ECU, task and report pages, the drawer and tab bar items, the vehicle name, snackbars, redirects after
   * choosing a vehicle) then leads to that version, so the uplift is never left by accident. */
  var DIAG_OLD = BASE + 'diagnostics/', DIAG_UP = BASE + 'diagnostics-uplift/';
  var GARAGE_OLD = BASE + 'garage/', GARAGE_UP = BASE + 'garage-uplift/';
  if (!EMBEDDED) {
    var here = location.pathname;
    if (here.indexOf(DIAG_UP) === 0 || here.indexOf(GARAGE_UP) === 0) setState({ diagHome: 'uplift' });
    else if (here.indexOf(DIAG_OLD) === 0 || here.indexOf(GARAGE_OLD) === 0) setState({ diagHome: 'mirror' });
  }
  function diagUrl(sub) { return (state.diagHome === 'uplift' ? DIAG_UP : DIAG_OLD) + (sub || ''); }
  function garageUrl(query) { return (state.diagHome === 'uplift' ? GARAGE_UP : GARAGE_OLD) + (query || ''); }
  // An href to a mirror page that has an uplift twin, mapped to the home version (null when it is not one)
  function homeDiagHref(href) {
    if (state.diagHome !== 'uplift' || !href) return null;
    var pairs = [[DIAG_OLD, DIAG_UP, ['', 'system-scan/']], [GARAGE_OLD, GARAGE_UP, ['']]];
    for (var i = 0; i < pairs.length; i++) {
      if (href.indexOf(pairs[i][0]) !== 0) continue;
      var rest = href.slice(pairs[i][0].length), path = rest.split(/[?#]/)[0];
      return pairs[i][2].indexOf(path) === -1 ? null : pairs[i][1] + rest;
    }
    return null;
  }
  document.querySelectorAll('a[href]').forEach(function (a) {
    var to = homeDiagHref(a.getAttribute('href')); if (to) a.setAttribute('href', to);
  });

  /* ---------- Data helpers ---------- */
  var groupsById = {};
  (DATA.groups || []).forEach(function (g) { groupsById[g.id] = g; });
  var systemsById = {};
  (DATA.systems || []).forEach(function (s) { systemsById[s.id] = s; });

  // Active vehicle: state.vehicle = { source: 'demo' | 'manual' | 'vin', engine: 'B48B20A' | 'B58B30M0' | null }.
  // Missing = the demo vehicle the staging demo starts with. state.noVehicle = back at Quick Connect.
  function vehicle() { return state.vehicle || { source: 'demo', engine: DATA.vehicle.engineSelected.name }; }
  function currentEngine() {
    if (state.engineConfirmed) return DATA.vehicle.engineDetected;
    return vehicle().engine === DATA.vehicle.engineDetected.name ? DATA.vehicle.engineDetected : DATA.vehicle.engineSelected;
  }
  function startSession(v) {
    var keep = { view: state.view, groupView: state.groupView, scanMode: state.scanMode, liveSel: state.liveSel };
    state = keep; state.vehicle = v; saveState();
  }
  function endSession() {
    state = { noVehicle: true }; saveState();
  }
  // Systems visible in the vehicle's system list (only the current engine variant is shown).
  function visibleSystems() {
    var engineId = currentEngine().id;
    // A Garage session for a vehicle without an engine code lists both demo engines (staging).
    var both = vehicle().bothEngines && !state.engineConfirmed;
    return (DATA.systems || []).filter(function (s) { return !s.engine || both || s.id === engineId; });
  }
  function groupName(g) { return g.id === 'engine' && vehicle().bothEngines && !state.engineConfirmed ? 'Engine' : g.name; }
  function systemsInGroup(groupId) {
    return visibleSystems().filter(function (s) { return s.group === groupId; });
  }
  // Result for one system after a finished scan (or null when not scanned).
  function resultFor(systemId) {
    if (!state.scan || state.scan.status !== 'done') return null;
    if (state.scan.only && state.scan.only.indexOf(systemId) === -1) return null;
    var r = DATA.scanResult[systemId];
    if (!r) return { status: 'FINISHED', dtcs: [] };
    var dtcs = r.dtcs;
    if (state.scan.cleared) dtcs = dtcs.filter(function (d) { return d.status === 'ACTIVE'; });
    return { status: r.status, dtcs: dtcs };
  }
  function dtcCounts(dtcs) {
    var c = { ACTIVE: 0, PENDING: 0, STORED: 0 };
    (dtcs || []).forEach(function (d) { c[d.status] = (c[d.status] || 0) + 1; });
    return c;
  }
  function allDtcs() {
    var out = [];
    visibleSystems().forEach(function (s) {
      var r = resultFor(s.id);
      if (r) r.dtcs.forEach(function (d) { out.push({ dtc: d, system: s }); });
    });
    return out;
  }
  function formatDate(d) {
    var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + ' ' + m[d.getMonth()] + ' ' + d.getFullYear() + ', ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function vehicleSecondary() {
    var e = currentEngine();
    if (vehicle().secondary && !state.engineConfirmed) return vehicle().secondary;
    return (vehicle().source === 'manual' ? 'Manually selected' : DATA.vehicle.vin) + ' · ' + e.name + ' · ' + e.size;
  }
  // Light snackbar at the bottom (staging "Vehicle session saved · View in garage").
  function snackbar(text, linkText, href) {
    var el = document.createElement('div');
    el.className = 'ac-snackbar';
    el.innerHTML = '<span class="ac-body-m">' + esc(text) + '</span>' + (linkText ? '<a class="ac-label-m" href="' + href + '">' + esc(linkText) + '</a>' : '');
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 5000);
  }

  /* ---------- Overlay: dialogs and sheets ---------- */
  var overlay = document.getElementById('ac-overlay');
  var overlayResolve = null;
  function openOverlay(html, opts) {
    opts = opts || {};
    overlay.innerHTML = html;
    overlay.hidden = false;
    overlay.dataset.dismissible = opts.dismissible === false ? 'false' : 'true';
    return new Promise(function (resolve) { overlayResolve = resolve; });
  }
  function closeOverlay(value) {
    if (overlay.hidden) return;
    overlay.hidden = true;
    overlay.innerHTML = '';
    var r = overlayResolve; overlayResolve = null;
    if (r) r(value);
  }
  overlay.addEventListener('click', function (e) {
    var act = e.target.closest('[data-ac-action]');
    if (act) { closeOverlay(act.getAttribute('data-ac-action')); return; }
    if (e.target.closest('[data-ac-close]')) { closeOverlay(null); return; }
    if (e.target === overlay && overlay.dataset.dismissible !== 'false') closeOverlay(null);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!overlay.hidden && overlay.dataset.dismissible !== 'false') closeOverlay(null);
      if (nav) { nav.classList.remove('is-open'); syncNavToggle(); }
    }
  });

  var DIALOG_ICONS = {
    warning: { name: 'warning', color: 'var(--ac-icon-warning)' },
    error: { name: 'error', color: 'var(--ac-icon-danger)' },
    info: { name: 'info-filled', color: 'var(--ac-icon-accent)' },
  };
  // actions: [{ id, label, variant: 'text'|'filled'|'danger-filled'|'outlined', block, icon (uplift only) }]
  // dialogHtml builds the dialog, dialog() opens it; the design system draws its dialog examples with dialogHtml
  function dialog(opts) { return openOverlay(dialogHtml(opts), { dismissible: opts.dismissible }); }
  function dialogHtml(opts) {
    var ic = opts.icon ? DIALOG_ICONS[opts.icon] : null;
    // uplift dialogs use outlined icons, like the banners (C-18); the mirror keeps staging's filled ones
    if (ic && opts.uplift) ic = { name: { warning: 'warning-outline', error: 'error-outline', 'info-filled': 'info-outline' }[ic.name] || ic.name, color: ic.color };
    // opts.uplift: actions drawn with the uplift buttons (ACU.btn, C-05); the mirror keeps staging's buttons
    var acu = opts.uplift && window.ACU;
    var single = (opts.actions || []).length === 1;
    var actions = (opts.actions || []).map(function (a) {
      // uplift: Cancel always carries the x icon (C-05), like Cancel scan; a dialog's only button is full width
      if (acu) return acu.btn({ label: a.label, icon: a.icon || (a.id === 'cancel' ? 'x' : null), variant: a.variant === 'filled' ? 'filled' : a.variant === 'danger-filled' ? 'danger' : 'secondary', cls: a.block || single ? 'acu-btn--block' : '', attrs: 'data-ac-action="' + esc(a.id) + '"' });
      var cls = a.variant === 'filled' ? 'ac-btn--filled' : a.variant === 'danger-filled' ? 'ac-btn--danger-filled' : a.variant === 'outlined' ? '' : 'ac-btn--text';
      return '<button type="button" class="ac-btn ' + cls + (a.block ? ' ac-btn--block' : '') + '" data-ac-action="' + esc(a.id) + '">' + esc(a.label) + '</button>';
    }).join('');
    var html =
      '<section class="ac-dialog' + (opts.wide ? ' ac-dialog--wide' : '') + (opts.sheet ? ' ac-dialog--sheet' : '') + '" role="dialog" aria-modal="true">' +
        (opts.title ? '<header class="ac-dialog__header">' + (ic ? '<span style="color:' + ic.color + '">' + icon(ic.name, 'w-6 h-6') + '</span>' : '') +
          '<h2 class="ac-headline-s">' + esc(opts.title) + '</h2></header>' : '') +
        '<div class="ac-dialog__body">' + (opts.body || '') + '</div>' +
        // uplift: with two or more actions the row is always split, Cancel on the left, the action on the right (C-05)
        (actions ? '<footer class="ac-dialog__actions' + (opts.centerActions ? ' ac-dialog__actions--center' : opts.endActions && !(acu && (opts.actions || []).length > 1) ? ' ac-dialog__actions--end' : '') + '">' + actions + '</footer>' : '') +
      '</section>';
    return html;
  }
  // Staging's older "modal dialog" style (Oops! Something went wrong.): raised panel, text OK button.
  // opts.uplift: on uplift pages the same words in the standard dialog (radius, uplift buttons), like every other uplift dialog.
  function oops(opts) {
    if (opts && opts.uplift) {
      return dialog({ title: 'Oops! Something went wrong.', body: '<p class="ac-body-m">Please update the app to the latest version to access this feature!</p>',
        actions: [{ id: 'ok', label: 'OK', variant: 'filled' }], endActions: true, dismissible: false, uplift: true });
    }
    var html = '<section class="ac-modal" role="dialog" aria-modal="true">' +
      '<h2 class="ac-headline-s px-6 pb-3">Oops! Something went wrong.</h2>' +
      '<p class="ac-body-l px-6" style="color:var(--ac-text-subtlest)">Please update the app to the latest version to access this feature!</p>' +
      '<div class="flex justify-end p-4"><button type="button" class="ac-btn ac-btn--text" style="font-family:\'Work Sans\';font-weight:500" data-ac-action="ok">OK</button></div></section>';
    return openOverlay(html, { dismissible: false });
  }
  function sheet(opts) {
    var html =
      '<section class="ac-sheet' + (opts.narrow ? ' ac-sheet--narrow' : '') + '" role="dialog" aria-modal="true">' +
        '<div class="ac-sheet__header"><h2 class="' + (opts.narrow ? 'ac-label-l' : 'ac-title-m') + '">' + esc(opts.title) + '</h2>' +
        '<button type="button" class="ac-icon-btn" data-ac-close aria-label="Close">' + icon('close') + '</button></div>' +
        '<div class="ac-sheet__content ac-scroll">' + opts.body + '</div>' +
      '</section>';
    return openOverlay(html);
  }

  function statusChip(status) {
    var s = String(status).toLowerCase();
    var cls = s === 'active' ? 'ac-chip--danger' : s === 'pending' ? 'ac-chip--warning' : 'ac-chip--neutral';
    return '<span class="ac-chip ac-chip--small ac-chip--caps ' + cls + '"' + (s === 'pending' ? ' style="background:transparent"' : '') + '>' + esc(s) + '</span>';
  }
  /* ---------- Diagnostics search (staging app-functions-list) ----------
   * Every system group, A–Z by title (Engine group is titled "Engine"), each listing every ECU's
   * functions and live data parameters, A–Z by name then ECU. cats = selected category chips (OR);
   * groups without a match are left out; nothing left → staging's "No matching functions". */
  var FN_CAT_ICON = { ADJUSTMENT: 'adjustment', ACTIVATION: 'activation', TEST: 'test', PARAMETER: 'live-data' };
  function functionSearchHtml(query, cats) {
    var q = String(query || '').trim().toLowerCase();
    cats = cats || [];
    var groups = DATA.groups.filter(function (g) { return systemsInGroup(g.id).length; }).map(function (g) {
      return { g: g, title: g.id === 'engine' ? 'Engine' : g.name };
    }).sort(function (a, b) { return a.title.localeCompare(b.title); });
    var html = groups.map(function (x) {
      var items = [];
      systemsInGroup(x.g.id).forEach(function (s) {
        DATA.functions.forEach(function (f) { items.push({ cat: f.category, name: f.name, sub: s.name, href: BASE + 'system-ecu/function/?id=' + encodeURIComponent(s.id) + '&fn=' + encodeURIComponent(f.id) }); });
        DATA.liveParams.forEach(function (p) { items.push({ cat: 'PARAMETER', name: p.name, sub: (p.unit ? p.unit + ' · ' : '') + s.name, sys: s.name, href: BASE + 'system-ecu/?id=' + encodeURIComponent(s.id) + '&tab=live&param=' + encodeURIComponent(p.slug) }); });
      });
      items = items.filter(function (it) {
        return (!cats.length || cats.indexOf(it.cat) !== -1) && (!q || it.name.toLowerCase().indexOf(q) !== -1);
      }).sort(function (a, b) { return a.name.localeCompare(b.name) || (a.sys || a.sub).localeCompare(b.sys || b.sub); });
      if (!items.length) return '';
      return '<section class="ac-fn-group" data-group-id="' + x.g.id + '">' +
        '<h3 class="ac-fn-group__title">' + icon(x.g.icon, 'w-5 h-5') + '<span>' + esc(x.title) + '</span></h3>' +
        '<div class="ac-fn-list">' + items.map(function (it) {
          return '<a class="ac-fn-item" href="' + it.href + '">' + icon(FN_CAT_ICON[it.cat], 'ac-fn-item__icon') +
            '<span class="ac-fn-item__text"><span class="ac-fn-item__name">' + esc(it.name) + '</span><span class="ac-fn-item__sub">' + esc(it.sub) + '</span></span></a>';
        }).join('') + '</div></section>';
    }).join('');
    if (!html) {
      return '<div class="ac-empty ac-fn-empty">' + icon('info', 'ac-fn-empty__icon') +
        '<span class="ac-headline-s" style="color:var(--ac-text-default)">No matching functions</span>' +
        '<span class="ac-body-m">Try adjusting your search or category filters.</span></div>';
    }
    return '<div class="ac-fn-groups">' + html + '</div>';
  }
  function dtcItemHtml(entry, attrs) {
    var d = entry.dtc, s = entry.system, g = groupsById[s.group];
    return '<button type="button" class="ac-dtc-item ac-dtc-item--' + d.status.toLowerCase() + '" ' + (attrs || '') + '>' +
      '<span class="ac-body-s ac-text-subtle">' + esc(s.name) + '</span>' +
      '<span class="ac-dtc-item__details"><span class="ac-dtc-item__header"><span class="ac-dtc-item__code">' + esc(d.code) + '</span>' + statusChip(d.status) + '</span>' +
      '<span class="ac-body-m">' + esc(d.description) + '</span></span>' +
      '<span class="ac-dtc-item__bg-icon">' + icon(g.icon, 'w-full h-full') + '</span>' +
    '</button>';
  }
  function dtcDetail(entry, opts) {
    opts = opts || {};
    var d = entry.dtc, s = entry.system, g = groupsById[s.group];
    var ff = (d.freezeFrames || []).map(function (f) {
      return '<div class="ac-card-list__row"><span class="ac-card-list__key">' + esc(f.name) + '</span><span class="ac-card-list__val">' + esc(f.value + ' ' + f.unit) + '</span></div>';
    }).join('');
    var body =
      '<div class="flex flex-col gap-10">' +
        '<section><h3 class="ac-section-title">Details</h3><p class="ac-body-l">' + esc(d.description) + '</p>' +
        '<div class="ac-card-list mt-6">' +
          '<div class="ac-card-list__row"><span class="ac-card-list__key">Code</span><span class="ac-card-list__val"><span style="color:var(--ac-icon-brand)">' + icon('content_copy') + '</span>' + esc(d.code) + '</span></div>' +
          '<div class="ac-card-list__row"><span class="ac-card-list__key">Status</span><span class="ac-card-list__val">' + statusChip(d.status) + '</span></div>' +
          (opts.hideEcuLink
            ? '<div class="ac-card-list__row"><span class="ac-card-list__key">ECU</span><span class="ac-card-list__val">' + esc(s.name) + '</span></div>'
            : '<a class="ac-card-list__row ac-card-list__row--link" href="' + BASE + 'system-ecu/?id=' + encodeURIComponent(s.id) + '"><span class="ac-card-list__key">ECU</span><span class="flex items-center gap-1"><span class="ac-card-list__val">' + esc(s.name) + '</span><span style="color:var(--ac-icon-subtle)">' + icon('chevron-right') + '</span></span></a>') +
          '<div class="ac-card-list__row"><span class="ac-card-list__key">System Type</span><span class="ac-card-list__val">' + esc(s.type) + '</span></div>' +
          '<div class="ac-card-list__row"><span class="ac-card-list__key">System Category</span><span class="ac-card-list__val">' + icon(g.icon) + esc(g.short) + '</span></div>' +
        '</div></section>' +
        (ff ? '<section><h3 class="ac-section-title mb-3">Freeze frame data</h3><div class="ac-card-list">' + ff + '</div></section>' : '') +
      '</div>';
    return sheet({ title: 'DTC - ' + d.code, body: body });
  }

  function connectionGuide() {
    var g = DATA.connectionGuide;
    var slides = g.images.map(function (img, i) {
      return '<img src="' + ASSETS + 'images/award-concept/demo/' + img + '" alt="Socket location ' + (i + 1) + '" class="w-full rounded-[6px] snap-center shrink-0 object-cover" style="aspect-ratio: 4/3">';
    }).join('');
    var body =
      '<section class="flex flex-col gap-3"><h3 class="ac-section-title pb-2 ac-divider-bottom">Socket location (OBD-II)</h3>' +
      '<div class="flex overflow-x-auto snap-x snap-mandatory gap-2 ac-scroll">' + slides + '</div></section>' +
      '<section class="flex flex-col gap-3 mt-6"><h3 class="ac-section-title pb-2 ac-divider-bottom">Ignition information</h3><ol class="ac-body-m">' +
      g.ignition.map(function (s, i) { return '<li>' + (i + 1) + '. ' + esc(s) + '</li>'; }).join('') + '</ol></section>' +
      '<section class="flex flex-col gap-3 mt-6"><h3 class="ac-section-title pb-2 ac-divider-bottom">Notes</h3><p class="ac-body-m">' + esc(g.note) + '</p></section>';
    return sheet({ title: 'Connection guide', body: body });
  }
  function secureAccess() {
    var sa = DATA.secureAccess;
    var row = function (txt, ic, color) { return '<li class="flex items-center gap-3 ac-body-m"><span style="color:' + color + '">' + icon(ic, 'w-4 h-4') + '</span>' + esc(txt) + '</li>'; };
    var body =
      '<p class="ac-body-s">The following functions are protected by<br><strong>Secure Access:</strong></p>' +
      '<ul class="flex flex-col gap-3 mt-3">' + sa.protected.map(function (t) { return row(t, 'lock_closed', 'var(--ac-icon-brand)'); }).join('') + '</ul>' +
      '<p class="ac-body-s mt-5">Not protected:</p>' +
      '<ul class="flex flex-col gap-3 mt-3">' + sa.unprotected.map(function (t) { return row(t, 'check-simple', 'var(--ac-icon-brand)'); }).join('') + '</ul>';
    return sheet({ title: 'Secure access ' + DATA.vehicle.brand + ' ' + DATA.vehicle.model, body: body, narrow: true });
  }

  /* ---------- Vehicle tasks: preconditions + task progress (staging task orchestrator) ---------- */
  var PRECONDITIONS = {
    internet: { ic: 'wifi', label: 'Internet Connection', value: 'Online' },
    vci: { ic: 'signal', label: 'VCI Link', value: 'Connected' },
    vehicle: { ic: 'car', label: 'Vehicle selection', value: 'Selected' },
    battery: { ic: 'battery', label: 'Battery Voltage', value: 'Good (11.8V)' },
  };
  function tile(id) { return (DATA.tiles || []).filter(function (t) { return t.id === id; })[0]; }
  // "Preconditions met" dialog. Resolves true on Start.
  function preconditionsMet(taskId) {
    var t = tile(taskId);
    var rows = (t && t.pre || []).map(function (k) {
      var p = PRECONDITIONS[k];
      return '<div class="ac-precondition"><span>' + icon(p.ic) + '</span><span class="ac-body-m flex-1">' + p.label + '</span>' +
        '<span class="flex items-center gap-2"><span class="ac-body-s" style="color:var(--ac-text-success)">' + p.value + '</span><span style="color:var(--ac-icon-brand)">' + icon('check', 'w-5 h-5') + '</span></span></div>';
    }).join('');
    var p = dialog({
      body: '<h2 class="flex items-center gap-3 ac-headline-s"><span style="color:var(--ac-icon-brand)">' + icon('check', 'w-6 h-6') + '</span>Preconditions met</h2><div class="flex flex-col">' + rows + '</div>',
      actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }, { id: 'start', label: 'Start', variant: 'filled' }],
      dismissible: false,
    });
    overlay.querySelector('.ac-dialog').style.maxWidth = '366px';
    return p.then(function (v) { return v === 'start'; });
  }
  // Loading dialog that walks through the task's messages. Resolves true when done, false on Cancel.
  function runTask(taskId, totalMs) {
    var steps = (DATA.taskSteps || {})[taskId] || ['Reading ...'];
    var per = (totalMs || 4500) / steps.length;
    var p = dialog({
      body: '<div class="flex flex-col items-center gap-5 py-2"><span class="ac-spinner ac-spinner--lg"></span><p class="ac-body-m" data-ac-task-msg>' + esc(steps[0]) + '</p></div>',
      actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }], centerActions: true, dismissible: false,
    });
    overlay.querySelector('.ac-dialog').style.maxWidth = '366px';
    var timers = [];
    steps.forEach(function (s, i) {
      if (i) timers.push(setTimeout(function () { var m = overlay.querySelector('[data-ac-task-msg]'); if (m) m.textContent = s; }, per * i));
    });
    timers.push(setTimeout(function () { closeOverlay('done'); }, totalMs || 4500));
    return p.then(function (v) { timers.forEach(clearTimeout); return v === 'done'; });
  }

  /* ---------- Navigation drawer ---------- */
  var nav = document.getElementById('ac-nav');
  // Toggle label follows the drawer state (the uplift drawer also swaps its » / « icon in CSS)
  function syncNavToggle() {
    var t = nav && nav.querySelector('[data-ac-nav-toggle]'); if (!t) return;
    var open = nav.classList.contains('is-open');
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
    t.setAttribute('aria-label', open ? 'Collapse navigation' : 'Expand navigation');
  }
  document.addEventListener('click', function (e) {
    // links drawn after load (by page scripts) follow the Diagnostics home too
    var dl = e.target.closest('a[href]'), dto = dl && homeDiagHref(dl.getAttribute('href'));
    if (dto && !e.defaultPrevented) dl.setAttribute('href', dto);
    if (e.target.closest('[data-ac-nav-toggle]')) { nav.classList.toggle('is-open'); syncNavToggle(); return; }
    if (e.target.closest('[data-ac-nav-close]')) { nav.classList.remove('is-open'); syncNavToggle(); return; }
    var opener = e.target.closest('[data-ac-open]');
    if (opener) {
      var what = opener.getAttribute('data-ac-open');
      if (what === 'connection-guide') connectionGuide();
      if (what === 'secure-access') secureAccess();
    }
    var task = e.target.closest('[data-ac-task]');
    if (task) {
      e.preventDefault();
      var href = task.getAttribute('href');
      preconditionsMet(task.getAttribute('data-ac-task')).then(function (ok) { if (ok) location.href = href + '?run=1'; });
      return;
    }
    if (e.target.closest('[data-ac-switch-vehicle]')) {
      // With session activity staging asks first; without it, it goes straight to Quick Connect.
      if (!state.scan && !state.session) { endSession(); location.href = BASE + 'quick-connect/'; return; }
      dialog({
        title: 'Exit diagnostic session?', wide: true, sheet: true, // staging bottom sheet below 840px
        body: '<p class="ac-body-m">You\'ll return to vehicle selection. Your diagnostic work is saved and can be resumed from Garage.</p>' +
          '<div class="flex flex-col gap-1 pb-2"><span class="ac-label-l" style="font-size:17px">' + esc(DATA.exitSessionTitle) + '</span>' +
          '<span class="ac-body-s ac-text-subtle">' + esc(vehicleSecondary()) + '</span></div>',
        actions: [{ id: 'cancel', label: 'Cancel', variant: 'outlined' }, { id: 'exit', label: 'Exit session', variant: 'filled' }],
      }).then(function (v) {
        if (v !== 'exit') return;
        endSession();
        location.href = BASE + 'quick-connect/?saved=1';
      });
      var acts = overlay.querySelectorAll('.ac-dialog__actions .ac-btn');
      if (acts.length === 2) { acts[0].style.width = '115px'; acts[1].style.flex = '1'; overlay.querySelector('.ac-dialog').style.maxWidth = '440px'; }
      return;
    }
    // Diagnostics in the menu goes to Quick Connect when no vehicle is active (staging /diagnostics redirect).
    var navDiag = e.target.closest('.ac-nav__item[href$="diagnostics/"], .ac-bottom-nav__item[href$="diagnostics/"], .ac-nav__item[href$="diagnostics-uplift/"], .ac-bottom-nav__item[href$="diagnostics-uplift/"]');
    if (navDiag && state.noVehicle) { e.preventDefault(); location.href = BASE + 'quick-connect/'; }
  });

  // Vehicle line reflects the active vehicle (manual / VIN selection) and the engine confirmed after a scan.
  function vehicleTitle() { return (state.vehicle && state.vehicle.title) || DATA.vehicle.title; }
  var sec = document.querySelector('[data-ac-vehicle-secondary]');
  if (sec) sec.textContent = vehicleSecondary();
  var prim = document.querySelector('.ac-vehicle-entry__primary');
  if (prim) prim.textContent = vehicleTitle();
  var sub = document.querySelector('[data-ac-appbar-subtitle]');
  if (sub && sub.textContent === DATA.vehicle.title) sub.textContent = vehicleTitle();

  window.AC = {
    data: DATA, base: BASE, assets: ASSETS, esc: esc, icon: icon,
    get state() { return state; }, setState: setState, resetDemo: resetDemo, embedded: EMBEDDED, diagUrl: diagUrl, garageUrl: garageUrl,
    vehicle: vehicle, startSession: startSession, endSession: endSession, snackbar: snackbar, oops: oops,
    groupsById: groupsById, groupName: groupName, systemsById: systemsById, visibleSystems: visibleSystems, systemsInGroup: systemsInGroup,
    currentEngine: currentEngine, resultFor: resultFor, dtcCounts: dtcCounts, allDtcs: allDtcs,
    formatDate: formatDate, vehicleSecondary: vehicleSecondary,
    dialog: dialog, dialogHtml: dialogHtml, sheet: sheet, closeOverlay: closeOverlay, preconditionsMet: preconditionsMet, runTask: runTask, dtcItemHtml: dtcItemHtml, functionSearchHtml: functionSearchHtml, dtcDetail: dtcDetail, statusChip: statusChip,
  };
})();
