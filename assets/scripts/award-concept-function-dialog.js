/*
 * award-concept — function run dialog (mirror of staging .../functions/:id/dialog in demo mode).
 * Renders the staging demo dialog steps: PARAGRAPH, SINGLE_SELECT, PROGRESS, PARAMETER_LIST,
 * TABLE_GROUP and BUTTON. Step transitions follow the staging demo flow definitions.
 */
(function () {
  var AC = window.AC; if (!AC) return;
  var D = AC.data, esc = AC.esc, icon = AC.icon;
  var params = new URLSearchParams(location.search);
  var systemId = params.get('id');
  var fnId = params.get('fn');
  var fn = D.functions.filter(function (f) { return f.id === fnId; })[0] || { name: 'Demo function' };
  var flow = D.flows[fnId] || {
    steps: [
      { dialog: { title: 'Demo function', content: [{ type: 'PARAGRAPH', text: 'This is a demo function.' }, { type: 'BUTTON', id: 'continue', text: 'Continue', is_highlighted: true }] } },
      { dialog: { title: 'Running function', content: [{ type: 'PARAGRAPH', text: 'Please wait...' }, { type: 'PROGRESS' }] }, autoAdvanceMs: 4000 },
      { dialog: { title: 'Function completed', content: [{ type: 'PARAGRAPH', text: 'The function was completed.' }, { type: 'BUTTON', id: 'finish', text: 'Finish', is_highlighted: true }] } },
    ],
  };
  var box = document.getElementById('ac-fn-dialog');
  document.querySelector('[data-ac-appbar-title]').textContent = fn.name;

  var index = 0, inputs = {}, timer = null, progressTimer = null, activeTable = null;
  var backToEcu = AC.base + 'system-ecu/?id=' + encodeURIComponent(systemId) + '&tab=functions&fn=' + encodeURIComponent(fnId);

  function stepDuration(step) {
    if (step.autoAdvanceFrom) return Number(inputs[step.autoAdvanceFrom] || 5) * 1000;
    return step.autoAdvanceMs || 0;
  }
  function render() {
    clearTimeout(timer); clearInterval(progressTimer);
    var step = flow.steps[index], dlg = step.dialog;
    var buttons = [];
    var body = (dlg.content || []).map(function (c) {
      switch (c.type) {
        case 'PARAGRAPH':
          return c.text.split('\n\n').map(function (p) { return '<p class="ac-body-m">' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
        case 'SINGLE_SELECT':
          if (inputs[c.id] == null) inputs[c.id] = c.selected_item;
          return '<label class="flex flex-col gap-2"><span class="ac-body-m">' + esc(c.header) + '</span><span class="ac-select-wrap"><select class="ac-input ac-select" data-input="' + esc(c.id) + '">' +
            c.items.map(function (it) { return '<option value="' + esc(it.id) + '"' + (String(inputs[c.id]) === String(it.id) ? ' selected' : '') + '>' + esc(it.text) + '</option>'; }).join('') +
            '</select>' + icon('chevron-down') + '</span></label>';
        case 'PROGRESS':
          return '<div class="ac-progress" style="height:8px"><div class="ac-progress__bar" data-progress style="transition:none"></div></div>';
        case 'PARAMETER_LIST':
          return '<div class="flex flex-col gap-2"><span class="ac-body-m">' + esc(c.header) + '</span><table class="ac-table ac-body-s"><thead><tr><th>Name</th><th>Value</th><th>Unit</th><th>Reference</th></tr></thead><tbody>' +
            c.rows.map(function (r) { return '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.value) + '</td><td>' + esc(r.unit) + '</td><td>' + esc(r.reference_value) + '</td></tr>'; }).join('') + '</tbody></table></div>';
        case 'TABLE_GROUP':
          var id = activeTable || c.active_table_id;
          var tbl = (flow.tables && flow.tables[id]) || c.active_table;
          return '<div class="flex flex-col gap-3"><div class="ac-segmented ac-segmented--small self-start">' + c.tables.map(function (t) {
              return '<button type="button" class="ac-segmented__opt' + (t.id === id ? ' is-selected' : '') + '" data-table="' + esc(t.id) + '">' + esc(t.name) + '</button>';
            }).join('') + '</div>' +
            '<table class="ac-table ac-body-s"><thead><tr>' + tbl.column_headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            tbl.rows.map(function (r) { return '<tr>' + r.cell_values.map(function (v) { return '<td' + (/^check/i.test(v) ? ' style="color:var(--ac-text-warning)"' : '') + '>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
        case 'BUTTON':
          buttons.push(c); return '';
        default: return '';
      }
    }).join('');
    var dlgIcon = dlg.dialog_type === 'WARNING' ? '<span style="color:var(--ac-icon-warning)">' + icon('warning', 'w-5 h-5') + '</span>' : '';
    // Highlighted (primary) button goes right, others left — staging puts "Run again" left, "Finish" right.
    var secondary = buttons.filter(function (b) { return !b.is_highlighted; });
    var primary = buttons.filter(function (b) { return b.is_highlighted; });
    var btn = function (b, filled) {
      return '<button type="button" class="ac-btn ' + (filled ? 'ac-btn--filled' : '') + ' ac-fn-btn" data-btn="' + esc(b.id) + '"' + (b.is_enabled === false ? ' disabled' : '') + '>' + esc(b.text) + '</button>';
    };
    box.innerHTML =
      '<div class="flex-1 min-h-0 ac-scroll p-[var(--ac-space-major)]"><div class="ac-fn-body">' +
        '<p class="flex items-center gap-2 ac-label-l" role="heading" aria-level="2">' + dlgIcon + esc(dlg.title) + '</p>' + body +
      '</div></div>' +
      (buttons.length ? '<footer class="ac-fn-footer ac-divider-top' + (secondary.length && primary.length ? ' justify-between' : ' justify-end') + '">' +
        secondary.map(function (b) { return btn(b, false); }).join('') + primary.map(function (b) { return btn(b, true); }).join('') + '</footer>' : '<div class="ac-fn-footer ac-divider-top"><span class="h-[42px]"></span></div>');

    var dur = stepDuration(step);
    if (dur) {
      var bar = box.querySelector('[data-progress]'), t0 = Date.now();
      if (bar) progressTimer = setInterval(function () { bar.style.width = Math.min(100, (Date.now() - t0) / dur * 100) + '%'; }, 100);
      timer = setTimeout(function () { go(index + 1); }, dur);
    }
  }
  function go(i) { index = Math.max(0, Math.min(flow.steps.length - 1, i)); activeTable = null; render(); }
  function press(id) {
    var step = flow.steps[index];
    if (id === 'finish') { location.href = backToEcu; return; }
    if (id === '__sim_prev') { go(index - 1); return; }
    if (id === '__sim_restart') { go(0); return; }
    if (step.next && step.next[id] != null) { go(step.next[id]); return; }
    go(index + 1);
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-btn]');
    if (b) { press(b.getAttribute('data-btn')); return; }
    var t = e.target.closest('[data-table]');
    if (t) { activeTable = t.getAttribute('data-table'); render(); }
  });
  box.addEventListener('change', function (e) {
    var s = e.target.closest('[data-input]');
    if (s) inputs[s.getAttribute('data-input')] = s.value;
  });
  render();
})();
