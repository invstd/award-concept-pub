/*
 * award-concept — getting to a vehicle (staging /quick-connect, /vehicle-selection, /login).
 * Staging demo behaviour is kept as is: Read VIN and Use camera fail, resuming a session fails,
 * the demo VIN leads to "Resume recent session?" → Start new session → pre-filled selection.
 */
(function () {
  var AC = window.AC; if (!AC) return;
  var D = AC.data, esc = AC.esc, icon = AC.icon;
  var DEMO_VIN = D.vehicle.vin;

  function errorDialog(title, message, iconName) {
    return AC.dialog({
      icon: iconName || 'error', title: title, body: '<p class="ac-body-m">' + esc(message) + '</p>',
      actions: [{ id: 'ok', label: 'OK', variant: 'filled' }], endActions: true,
    });
  }
  function unableToResume() { return errorDialog('Unable to resume session', 'The session could not be loaded. Please try again.'); }

  /* ================= Quick Connect ================= */
  var qc = document.querySelector('[data-ac-qc]');
  if (qc) {
    var params = new URLSearchParams(location.search);
    var returnUrl = params.get('returnUrl');
    if (!AC.state.noVehicle && !returnUrl) { location.replace(AC.base + 'diagnostics/system-scan/'); return; }
    if (returnUrl === 'tech-data') {
      // Staging reuses Quick Connect for Tech Data: own title, Tech Data active in the menu.
      var tt = document.querySelector('[data-ac-appbar-title]'); if (tt) tt.textContent = 'Technical data';
      document.querySelectorAll('.ac-nav__item.is-active').forEach(function (n) { n.classList.remove('is-active'); });
      var navTd = document.querySelector('.ac-nav__item[href$="tech-data/"]'); if (navTd) navTd.classList.add('is-active');
      var sm = qc.querySelector('a[href$="vehicle-selection/"]'); if (sm) sm.setAttribute('href', sm.getAttribute('href') + '?returnUrl=tech-data');
    }
    if (params.get('saved') === '1') {
      history.replaceState(null, '', location.pathname);
      AC.snackbar('Vehicle session saved', 'View in garage', AC.base + 'garage/');
    }
    var form = qc.querySelector('[data-qc-search]');
    var input = qc.querySelector('[data-qc-input]');
    function syncSearch() {
      var v = input.value.trim();
      var isVin = /^[A-HJ-NPR-Z0-9]{17}$/i.test(v);
      qc.querySelector('[data-qc-lead]').classList.toggle('hidden', isVin);
      qc.querySelector('[data-qc-vin-badge]').classList.toggle('hidden', !isVin);
      qc.querySelector('[data-qc-go]').classList.toggle('hidden', !v);
    }
    input.addEventListener('input', syncSearch);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim().toUpperCase();
      if (!v) return;
      if (v === DEMO_VIN) { resumeDialog(); return; }
      var isVin = /^[A-HJ-NPR-Z0-9]{17}$/.test(v);
      errorDialog('Vehicle identification failed', isVin ? 'No results found for the provided VIN' : 'No results found for the provided registration number');
    });

    function resumeDialog() {
      var s = D.recentSession;
      var body =
        '<div class="flex flex-col gap-4">' +
          '<p class="ac-body-m"><strong>' + esc(s.title) + '</strong></p>' +
          '<p class="ac-body-m">Last active <strong>' + esc(s.when) + '</strong> by <strong>' + esc(s.technician) + '</strong>. Resume this session or start a new one.</p>' +
          '<ul class="rounded-[6px] overflow-hidden">' + s.events.map(function (ev, i) {
            return '<li class="flex items-center justify-between gap-3 p-3' + (i ? ' ac-divider-top' : '') + '" style="background:var(--ac-elevation-raised)">' +
              '<span class="ac-label-m">' + esc(ev.name) + '</span><span class="flex items-center gap-3"><span class="ac-body-s" style="color:var(--ac-text-success)">Finished</span><span class="ac-body-s ac-text-subtle">' + esc(ev.time) + '</span></span></li>';
          }).join('') + '</ul>' +
          '<span><button type="button" class="ac-btn ac-btn--text" style="border:1px solid var(--ac-border-success)" data-ac-action="all">' + icon('garage') + 'View all sessions</button></span>' +
          '<div class="flex justify-end gap-2 mt-3 pb-4"><button type="button" class="ac-btn" data-ac-action="new">Start new session</button><button type="button" class="ac-btn ac-btn--filled" data-ac-action="resume">Resume</button></div>' +
        '</div>';
      AC.dialog({ title: 'Resume recent session?', body: body, wide: true }).then(function (v) {
        if (v === 'resume') unableToResume();
        if (v === 'new') location.href = AC.base + 'vehicle-selection/?vin=1';
        if (v === 'all') location.href = AC.base + 'garage/';
      });
    }

    function readVin() {
      var rows = [['wifi', 'Internet Connection'], ['signal', 'VCI Link'], ['battery', 'Battery Voltage']];
      var body = '<div class="flex flex-col items-center gap-5 pt-2"><span class="ac-spinner ac-spinner--lg"></span><p class="ac-body-m">Connecting to vehicle</p></div>' +
        '<div class="flex flex-col">' + rows.map(function (r, i) {
          return '<div class="ac-precondition" data-pre="' + i + '"><span>' + icon(r[0]) + '</span><span class="ac-body-m flex-1">' + r[1] + '</span><span class="flex items-center gap-2" data-pre-status></span></div>';
        }).join('') + '</div>';
      var p = AC.dialog({ body: body, actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }], centerActions: true, dismissible: false });
      var ov = document.getElementById('ac-overlay');
      ov.querySelector('.ac-dialog').style.maxWidth = '366px';
      var st = function (i, html) { var el = ov.querySelector('[data-pre="' + i + '"] [data-pre-status]'); if (el) el.innerHTML = html; };
      var ok = function (label) { return (label ? '<span class="ac-body-s" style="color:var(--ac-text-success)">' + label + '</span>' : '') + '<span style="color:var(--ac-icon-brand)">' + icon('check', 'w-5 h-5') + '</span>'; };
      var spin = '<span class="ac-spinner" style="width:14px;height:14px"></span>';
      st(0, ok('Online')); st(1, spin);
      var t1 = setTimeout(function () { st(1, ok('Connected')); st(2, spin); }, 1300);
      var t2 = setTimeout(function () { AC.closeOverlay('failed'); }, 2600);
      p.then(function (v) {
        clearTimeout(t1); clearTimeout(t2);
        if (v === 'failed') errorDialog('Readout failed', 'No VIN found in vehicle readout');
      });
    }
    function useCamera() {
      errorDialog('No VIN scanned', 'Could not read a VIN from the camera.', 'warning').then(function () { AC.oops(); });
    }

    qc.addEventListener('click', function (e) {
      if (e.target.closest('[data-qc-read]')) readVin();
      if (e.target.closest('[data-qc-camera]')) useCamera();
      if (e.target.closest('[data-qc-recent]')) unableToResume();
    });
  }

  /* ================= Vehicle selection ================= */
  var vs = document.querySelector('[data-ac-vs]');
  if (vs) {
    var S = D.selection;
    var STEPS = [
      { key: 'type', label: 'Vehicle type', select: 'Select vehicle type', filter: 'Filter vehicle type ...', status: 'Select vehicle type to continue' },
      { key: 'brand', label: 'Brand', select: 'Select brand', filter: 'Filter brand', status: 'Select brand to continue' },
      { key: 'model', label: 'Model', select: 'Select model', filter: 'Filter model', status: 'Select model to continue' },
      { key: 'year', label: 'Year model', select: 'Select year model', filter: 'Filter year model', status: 'Select year — check VIN pos. 10 if unsure' },
      { key: 'fuel', label: 'Fuel type', select: 'Select fuel type', filter: 'Filter fuel type', status: 'Select fuel type to continue' },
    ];
    var ENGINE = { key: 'engine', label: 'Engine code', filter: 'Filter engine code' };
    var fromVin = new URLSearchParams(location.search).get('vin') === '1';
    var sel = {}, active = 'type', q = '';
    function prefill() {
      sel = fromVin ? { type: 'car', brand: 'bmw', model: '3_series', year: 2020 } : {};
      active = fromVin ? 'fuel' : 'type';
      vs.querySelector('[data-vs-vin]').classList.toggle('hidden', !fromVin);
    }
    prefill();

    function brand() { return S.brands.filter(function (b) { return b.id === sel.brand; })[0]; }
    function valueLabel(key) {
      var v = sel[key];
      if (v == null) return '';
      if (key === 'type') return S.types.filter(function (t) { return t.id === v; })[0].name;
      if (key === 'brand') return brand().name;
      if (key === 'model') return brand().models.filter(function (m) { return m.id === v; })[0].name;
      return String(v);
    }
    function options(key) {
      if (key === 'type') return S.types.map(function (t) { return { id: t.id, label: t.name, icon: t.icon }; });
      if (key === 'brand') return S.brands.map(function (b) { return { id: b.id, label: b.name }; });
      if (key === 'model') return (brand() ? brand().models : []).map(function (m) { return { id: m.id, label: m.name, right: m.range }; });
      if (key === 'year') return S.years.map(function (y) { return { id: y.year, label: String(y.year), right: 'VIN 10 = ' + y.code }; });
      if (key === 'fuel') return S.fuels.map(function (f) { return { id: f, label: f }; });
      return S.engines.map(function (e) { return { id: e.id, label: e.name, right: e.size }; });
    }
    function stepIndex(key) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i].key === key) return i; return STEPS.length; }
    function reachable(key) {
      var i = stepIndex(key);
      for (var k = 0; k < i; k++) if (sel[STEPS[k].key] == null) return false;
      return true;
    }
    function badge(content, kind) {
      var bg = kind === 'done' || kind === 'active' ? 'var(--ac-bg-brand)' : 'var(--ac-text-disabled)';
      var fg = kind === 'done' || kind === 'active' ? 'var(--ac-text-on-brand)' : 'var(--ac-text-disabled)';
      return '<span class="ac-step-badge" style="background:' + bg + ';color:' + fg + '">' + content + '</span>';
    }
    function stepHtml(st, isEngine) {
      var done = sel[st.key] != null, isActive = active === st.key, enabled = isEngine ? sel.fuel != null : reachable(st.key);
      var kind = isActive && !done ? 'active' : done ? 'done' : 'off';
      var b = done ? badge(icon('check-simple', 'w-3.5 h-3.5'), 'done') : isEngine ? badge(icon('plus', 'w-3.5 h-3.5'), isActive ? 'active' : 'off') : badge(stepIndex(st.key) + 1, kind);
      var title = done || isEngine ? st.label : (isActive ? st.select : st.label);
      var right = done ? '<span class="ac-body-l ac-text-subtle">' + esc(valueLabel(st.key)) + '</span>' : (isEngine ? '<span class="ac-body-l" style="color:' + (enabled ? 'var(--ac-text-subtlest)' : 'var(--ac-text-disabled)') + '">Optional</span>' : '');
      var color = isActive ? 'var(--ac-link-default)' : enabled ? 'var(--ac-text-default)' : 'var(--ac-text-disabled)';
      return '<button type="button" class="ac-step' + (isActive ? ' is-active' : '') + '" data-step="' + st.key + '"' + (enabled ? '' : ' disabled') + '>' + b +
        '<span class="ac-label-l flex-1 text-left" style="color:' + color + '">' + esc(title) + '</span>' + right +
        (isEngine && !done ? '' : '<span style="color:var(--ac-icon-subtle)">' + icon('chevron-right') + '</span>') + '</button>';
    }
    // < 840px staging opens the active step inline (accordion) instead of the list pane.
    var narrowMq = window.matchMedia('(max-width: 839px)');
    function inlineOptions() {
      return '<div class="ac-vs__inline">' + options(active).map(function (o) {
        var on = sel[active] === o.id;
        return '<button type="button" class="ac-option' + (on ? ' is-selected' : '') + '" data-opt="' + o.id + '"><span class="flex items-center gap-3">' +
          (o.icon ? '<span style="color:var(--ac-icon-default)">' + icon(o.icon, 'w-6 h-6') + '</span>' : '') + '<span class="ac-label-l">' + esc(o.label) + '</span></span>' +
          (o.right ? '<span class="ac-body-l ac-text-subtle">' + esc(o.right) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    }
    function narrowStepHtml(st, isEngine) {
      var h = stepHtml(st, isEngine);
      var open = active === st.key;
      // chevron: down when closed, up when open (accordion), instead of the tablet's chevron-right
      h = h.replace(icon('chevron-right'), icon('chevron-down', 'w-5 h-5' + (open ? ' rotate-180' : '')));
      return '<div class="ac-vs__acc' + (open ? ' is-open' : '') + '">' + h + (open ? inlineOptions() : '') + '</div>';
    }
    function render() {
      var narrow = narrowMq.matches;
      vs.querySelector('[data-vs-steps]').innerHTML = narrow
        ? STEPS.map(function (s) { return narrowStepHtml(s, false); }).join('') + narrowStepHtml(ENGINE, true)
        : STEPS.map(function (s) { return stepHtml(s, false); }).join('');
      vs.querySelector('[data-vs-engine-step]').innerHTML = stepHtml(ENGINE, true);
      var st = active === 'engine' ? ENGINE : STEPS[stepIndex(active)];
      var filter = vs.querySelector('[data-vs-filter]');
      filter.placeholder = st.filter;
      var opts = options(active).filter(function (o) { return !q || o.label.toLowerCase().indexOf(q) !== -1; });
      var list;
      if (!opts.length) list = '<p class="ac-body-m ac-text-subtle p-4">No match for your filter.</p>';
      else if (active === 'type') {
        list = '<div class="grid grid-cols-3 gap-3">' + opts.map(function (o) {
          return '<button type="button" class="ac-type-tile" data-opt="' + o.id + '"><span class="ac-type-tile__icon">' + icon(o.icon, 'w-6 h-6') + '</span><span class="ac-label-l">' + esc(o.label) + '</span></button>';
        }).join('') + '</div>';
      } else {
        list = '<div class="flex flex-col gap-2">' + opts.map(function (o) {
          var on = sel[active] === o.id;
          return '<button type="button" class="ac-option' + (on ? ' is-selected' : '') + '" data-opt="' + o.id + '"><span class="ac-label-l">' + esc(o.label) + '</span>' +
            '<span class="flex items-center gap-2">' + (o.right ? '<span class="ac-body-l ac-text-subtle">' + esc(o.right) + '</span>' : '') +
            (on && active === 'engine' ? '<span style="color:var(--ac-icon-brand)">' + icon('check-outline', 'w-5 h-5') + '</span>' : '') + '</span></button>';
        }).join('') + '</div>';
      }
      vs.querySelector('[data-vs-list]').innerHTML = list;
      var ready = sel.fuel != null;
      var status = vs.querySelector('[data-vs-status]');
      status.textContent = ready ? (sel.engine ? 'Fully specified — ready to go' : 'Engine optional — ready to go') : STEPS[stepIndex(firstMissing())].status;
      status.style.color = ready ? 'var(--ac-text-success)' : 'var(--ac-text-subtlest)';
      var sc = vs.querySelector('[data-vs-status-compact]'); sc.textContent = status.textContent; sc.style.color = status.style.color;
      vs.querySelectorAll('[data-vs-continue]').forEach(function (b) { b.disabled = !ready; });
      vs.querySelector('[data-vs-guide]').classList.toggle('hidden', !ready);
      vs.querySelector('[data-vs-car]').hidden = !ready;
    }
    function firstMissing() { for (var i = 0; i < STEPS.length; i++) if (sel[STEPS[i].key] == null) return STEPS[i].key; return 'engine'; }
    function choose(id) {
      var key = active;
      if (key === 'year') id = +id;
      sel[key] = id;
      // A new choice clears the later steps.
      if (key !== 'engine') { for (var k = stepIndex(key) + 1; k < STEPS.length; k++) delete sel[STEPS[k].key]; delete sel.engine; }
      q = ''; vs.querySelector('[data-vs-filter]').value = '';
      active = key === 'engine' ? 'engine' : firstMissing();
      render();
    }
    vs.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-step]')) && !t.disabled) {
        var key = t.getAttribute('data-step');
        active = key; q = ''; vs.querySelector('[data-vs-filter]').value = ''; render(); return;
      }
      if ((t = e.target.closest('[data-opt]'))) { choose(t.getAttribute('data-opt')); return; }
      if (e.target.closest('[data-vs-continue]')) {
        var b = brand(), m = b.models.filter(function (x) { return x.id === sel.model; })[0];
        AC.startSession({ source: fromVin ? 'vin' : 'manual', engine: sel.engine || null, title: b.name + ' ' + m.name + ' (' + sel.year + ')' });
        location.href = AC.base + (new URLSearchParams(location.search).get('returnUrl') === 'tech-data' ? 'tech-data/' : 'diagnostics/system-scan/');
      }
    });
    vs.querySelector('[data-vs-filter]').addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); render(); });
    narrowMq.addEventListener('change', render);
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-vs-reset]')) return;
      AC.dialog({
        title: 'Reset vehicle selection', wide: true,
        body: '<p class="ac-body-m">The current results will be lost. Are you sure you want to reset the current vehicle selection?</p>',
        actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }, { id: 'yes', label: 'Yes', variant: 'filled' }],
      }).then(function (v) { if (v === 'yes') { fromVin = false; prefill(); render(); } });
    });
    render();
  }

  /* ================= Login ================= */
  var login = document.querySelector('[data-login-form]');
  if (login) {
    login.addEventListener('submit', function (e) {
      e.preventDefault();
      var empty = 0;
      login.querySelectorAll('[data-login-field]').forEach(function (inp) {
        var bad = !inp.value.trim();
        if (bad) empty++;
        inp.classList.toggle('ac-input--danger', bad);
        var wrap = inp.closest('label');
        wrap.querySelector('[data-login-error]').classList.toggle('hidden', !bad);
        wrap.querySelector('.ac-login__err-icon').classList.toggle('hidden', !bad);
      });
      if (!empty) AC.oops();
    });
    login.addEventListener('click', function (e) {
      if (e.target.closest('[data-login-oops]')) { e.preventDefault(); AC.oops(); }
      if (e.target.closest('[data-login-demo]')) { e.preventDefault(); AC.endSession(); location.href = AC.base + 'quick-connect/'; }
      var eye = e.target.closest('[data-login-eye]');
      if (eye) { var inp = eye.parentNode.querySelector('input'); inp.type = inp.type === 'password' ? 'text' : 'password'; }
    });
  }
})();
