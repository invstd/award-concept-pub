/*
 * award-concept — vehicle task pages (staging /hv-checklist, /battery-soh, /emission, /obfcm,
 * /fraud-detection). Runs the staging task flow (Preconditions met → loading messages → result)
 * and the page interactions (EOBD views, readiness filters, DTC sheets, clear / rerun, print).
 */
(function () {
  var AC = window.AC; if (!AC) return;
  var esc = AC.esc, icon = AC.icon;
  var page = document.querySelector('[data-ac-task-page]');
  if (!page) return;
  var task = page.getAttribute('data-ac-task-page');
  var back = AC.base + 'diagnostics/system-scan/';

  /* ---------- High voltage checklist ---------- */
  if (task === 'hv-checklist') {
    var now = page.querySelector('[data-hv-now]');
    if (now) {
      var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
      now.value = d.toISOString().slice(0, 16);
    }
    page.querySelectorAll('[data-hv-required]').forEach(function (inp) {
      inp.addEventListener('input', function () { inp.classList.toggle('ac-input--warning', !inp.value); });
    });
    page.querySelector('[data-hv-print]').addEventListener('click', function () { window.print(); });
    return;
  }

  /* ---------- Task flow ---------- */
  var result = page.hasAttribute('data-ac-task-result') ? page : page.querySelector('[data-ac-task-result]');
  function run(skipPreconditions) {
    var start = skipPreconditions ? Promise.resolve(true) : AC.preconditionsMet(task);
    return start.then(function (ok) {
      if (!ok) { location.href = back; return false; }
      return AC.runTask(task).then(function (done) {
        if (!done) { location.href = back; return false; }
        result.hidden = false;
        return true;
      });
    });
  }
  var params = new URLSearchParams(location.search);
  var fromTile = params.get('run') === '1';
  if (fromTile) history.replaceState(null, '', location.pathname);
  run(fromTile);

  /* ---------- Shared: key/value sheet ---------- */
  function rows(list) {
    return '<div class="ac-card-list">' + list.map(function (r) {
      return '<div class="ac-card-list__row"><span class="ac-card-list__key">' + esc(r[0]) + '</span><span class="ac-card-list__val">' + r[1] + '</span></div>';
    }).join('') + '</div>';
  }
  function statusChip(st) {
    st = String(st).toLowerCase();
    var cls = st === 'pending' ? 'ac-chip--warning' : (st === 'stored' ? 'ac-chip--neutral' : 'ac-chip--danger');
    return '<span class="ac-chip ac-chip--small ac-chip--caps ' + cls + '" style="background:transparent">' + esc(st) + '</span>';
  }
  function copyable(code) { return '<span style="color:var(--ac-icon-brand)">' + icon('content_copy') + '</span>' + esc(code); }

  /* ---------- Battery state of health ---------- */
  if (task === 'battery-soh') {
    page.addEventListener('click', function (e) {
      var b = e.target.closest('[data-soh-dtc]');
      if (!b) return;
      var sys = AC.data.batterySoh.systems[0];
      var d = sys.diagnostic_trouble_codes.filter(function (x) { return x.code === b.getAttribute('data-soh-dtc'); })[0];
      AC.sheet({
        title: 'DTC - ' + d.code,
        body: '<section><h3 class="ac-section-title">Details</h3><p class="ac-body-l">' + esc(d.description) + '</p><div class="mt-6">' +
          rows([['Code', copyable(d.code)], ['Status', statusChip(d.status)], ['ECU', esc(sys.type_id)], ['System Category', esc(sys.group_id)]]) + '</div></section>',
      });
    });
  }

  /* ---------- Emissions (EOBD) ---------- */
  if (task === 'emission') {
    var VIEWS = { status: 'System status', dtc: 'DTC & Freeze frame', tests: 'On-board monitoring test' };
    var dtcs = JSON.parse(document.getElementById('ac-eobd-dtcs').textContent);
    var protocol = JSON.parse(document.getElementById('ac-eobd-protocol').textContent);
    var cleared = false;
    function showView(v) {
      Object.keys(VIEWS).forEach(function (k) {
        var el = page.querySelector('[data-eobd-view="' + k + '"]');
        el.classList.toggle('hidden', k !== v); el.classList.toggle('flex', k === v);
      });
      page.querySelector('[data-eobd-view-label]').textContent = VIEWS[v];
    }
    function viewsSheet() {
      var body = '<div class="grid grid-cols-2 gap-3">' + Object.keys(VIEWS).map(function (k) {
        return '<button type="button" class="ac-tile" style="aspect-ratio:auto;height:96px" data-ac-action="' + k + '"><span class="ac-label-m">' + VIEWS[k] + '</span></button>';
      }).join('') + '</div>';
      AC.sheet({ title: 'EOBD views', body: body }).then(function (v) { if (VIEWS[v]) showView(v); });
      document.querySelector('#ac-overlay .ac-sheet').style.maxWidth = '400px';
    }
    function applyIssuesOnly(scope, on) {
      if (scope === 'readiness') {
        var any = false;
        page.querySelectorAll('[data-monitor-status]').forEach(function (r) {
          var show = !on || r.getAttribute('data-monitor-status') === 'NOT_COMPLETED';
          r.classList.toggle('hidden', !show); if (show) any = true;
        });
        page.querySelectorAll('[data-eobd-group]').forEach(function (g) {
          var visible = [].some.call(g.querySelectorAll('[data-monitor-status]'), function (r) { return !r.classList.contains('hidden'); });
          g.classList.toggle('hidden', !visible);
        });
        page.querySelector('[data-no-issues]').classList.toggle('hidden', !on || any);
      } else {
        page.querySelectorAll('[data-test-result]').forEach(function (r) {
          r.classList.toggle('hidden', on && r.getAttribute('data-test-result') === 'PASSED');
        });
      }
    }
    function dtcSheet(i) {
      var d = dtcs[i], ff = d.freeze_frames && d.freeze_frames[0];
      var body = '<div class="flex flex-col gap-10"><section><h3 class="ac-section-title">Details</h3><p class="ac-body-l">' + esc(d.description) + '</p><div class="mt-6">' +
        rows([['Fault code', copyable(d.id)], ['Current status', statusChip(d.statuses[0])], ['ECU', esc(d.ecuName + ' (' + d.ecu + ')')], ['Protocol', esc(protocol)], ['Diagnostic service', esc(d.service)]]) + '</div></section>' +
        (ff ? '<section><h3 class="ac-section-title mb-3">Freeze frame data — frame ' + ff.frame_number + ' (' + esc(ff.service) + ')</h3>' +
          rows(ff.parameters.map(function (p) { return [p.name, esc(p.value + ' ' + p.unit)]; })) + '</section>' : '') + '</div>';
      AC.sheet({ title: 'DTC - ' + d.id, body: body });
    }
    function renderDtcs() {
      page.querySelectorAll('[data-eobd-dtc]').forEach(function (b) {
        var d = dtcs[+b.getAttribute('data-eobd-dtc')];
        b.classList.toggle('hidden', cleared && d.statuses[0] !== 'PERMANENT');
      });
      var visible = page.querySelectorAll('[data-eobd-dtc]:not(.hidden)').length;
      page.querySelector('[data-eobd-view="dtc"] .ac-section-title').textContent = 'DTC (' + visible + ')';
      page.querySelector('[data-eobd-empty]').classList.toggle('hidden', !!visible);
    }
    page.addEventListener('click', function (e) {
      var t;
      if (e.target.closest('[data-eobd-views]')) { viewsSheet(); return; }
      if ((t = e.target.closest('[data-eobd-pane-btn]'))) {
        var pane = t.getAttribute('data-eobd-pane-btn');
        page.querySelector('[data-eobd-view="status"]').setAttribute('data-eobd-pane', pane);
        page.querySelectorAll('[data-eobd-pane-btn]').forEach(function (b) { b.classList.toggle('is-selected', b === t); });
        return;
      }
      if ((t = e.target.closest('[data-eobd-toggle]'))) {
        var g = t.closest('[data-eobd-group]');
        var body = g.querySelector('[data-eobd-body]');
        body.classList.toggle('hidden'); t.classList.toggle('is-closed', body.classList.contains('hidden'));
        return;
      }
      if ((t = e.target.closest('[data-issues-only]'))) {
        var on = !t.classList.contains('is-selected');
        t.classList.toggle('is-selected', on);
        t.innerHTML = (on ? icon('check-simple', 'w-4 h-4') : '') + 'Issues only';
        applyIssuesOnly(t.getAttribute('data-issues-only'), on);
        return;
      }
      if ((t = e.target.closest('[data-eobd-dtc]'))) { dtcSheet(+t.getAttribute('data-eobd-dtc')); return; }
      if (e.target.closest('[data-eobd-rerun]')) { result.hidden = true; AC.runTask('emission').then(function () { result.hidden = false; }); return; }
      if (e.target.closest('[data-eobd-clear]')) {
        AC.dialog({
          title: 'Clear all trouble codes?', wide: true,
          body: '<p class="ac-body-m">This will clear erasable emissions trouble codes from the vehicle and rerun the full EOBD scan. Permanent codes may remain.</p>',
          actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }, { id: 'clear', label: 'Clear DTCs', variant: 'danger-filled' }],
        }).then(function (v) {
          if (v !== 'clear') return;
          AC.dialog({ body: '<div class="flex flex-col items-center gap-5 py-4"><span class="ac-spinner ac-spinner--lg"></span><p class="ac-body-m">Clearing trouble codes...</p></div>', dismissible: false });
          setTimeout(function () {
            AC.closeOverlay();
            cleared = true; renderDtcs();
            result.hidden = true;
            AC.runTask('emission').then(function () { result.hidden = false; });
          }, 1800);
        });
      }
    });
  }
})();
