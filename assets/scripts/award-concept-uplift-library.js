/*
 * award-concept uplift — design system document (/award-concept/components/).
 * Fills the specimen rows (data-lib) with the same builders the diagnostics-uplift page uses, draws the
 * interaction state matrix, and shows one section at a time from the contents pane.
 */
(function () {
  var AC = window.AC, ACU = window.ACU; if (!AC || !ACU) return;
  var D = AC.data, esc = AC.esc, icon = AC.icon;
  function slot(name) { return document.querySelector('[data-lib="' + name + '"]'); }
  // A specimen cell: the component, then a plain caption. cells() fills one specimen row.
  function cell(html, caption, cls) { return '<div class="acu-ds__cell' + (cls ? ' ' + cls : '') + '"><div class="acu-ds__cell-body">' + html + '</div><span class="acu-ds__cap">' + esc(caption) + '</span></div>'; }
  function cells(name, list) { var s = slot(name); if (s) s.innerHTML = list.map(function (c) { return cell(c[0], c[1], c[2]); }).join(''); }

  /* Buttons */
  var B = {
    scan: function (o) { return ACU.btn(Object.assign({ label: 'Scan all systems', variant: 'filled', cls: 'acu-btn--primary-width' }, o || {})); },
    report: function (o) { return ACU.btn(Object.assign({ label: 'Generate report', icon: 'reports' }, o || {})); },
    clear: function (o) { return ACU.btn(Object.assign({ label: 'Clear DTCs', icon: 'erase-codes', cls: 'acu-btn--danger-text' }, o || {})); },
    pick: function () { return ACU.btn({ label: 'Scan selection', icon: 'instant-mix', iconOnly: true, cls: 'acu-btn--icon' }); },
    close: function (s, o) { return ACU.btn(Object.assign({ label: 'Close search', icon: 'close', iconOnly: true, cls: 'acu-btn--icon' + (s ? ' acu-btn--s' : '') }, o || {})); },
  };
  cells('btn-filled', [[B.scan(), 'Default · 240px'], [B.scan({ label: 'Scan 3 systems', disabled: true }), 'Disabled']]);
  cells('btn-secondary', [[B.report(), 'Default'], [B.report({ disabled: true }), 'Disabled']]);
  cells('btn-danger', [[B.clear(), 'Clear DTCs'], [ACU.btn({ label: 'Cancel', icon: 'x', cls: 'acu-btn--primary-width acu-btn--danger-text' }), 'Cancel scan · 240px'], [B.clear({ disabled: true }), 'Disabled']]);
  cells('btn-danger-filled', [[ACU.btn({ label: 'Clear', variant: 'danger' }), 'Clear · confirms in “Clear all trouble codes?”'], [ACU.btn({ label: 'Clear', variant: 'danger', disabled: true }), 'Disabled']]);
  cells('btn-icon', [[B.report({ iconOnly: true, cls: 'acu-btn--icon' }), 'Generate report · below 1200px'], [B.pick(), 'Scan selection'], [B.close(false), 'Close search · beside the field']]);
  // Sizes apply to every variant: M 42px is the default, S 32px for compact rows (a 26px title row)
  cells('btn-size-m', [[ACU.btn({ label: 'Scan', variant: 'filled' }), 'Filled'], [B.report(), 'Secondary'], [ACU.btn({ label: 'Clear', variant: 'danger' }), 'Filled danger'], [B.close(false), 'Icon only · 42×42']]);
  cells('btn-size-s', [[ACU.btn({ label: 'Scan', variant: 'filled', cls: 'acu-btn--s' }), 'Filled'], [B.report({ cls: 'acu-btn--s' }), 'Secondary'], [ACU.btn({ label: 'Clear', variant: 'danger', cls: 'acu-btn--s' }), 'Filled danger'], [B.close(true), 'Icon only · 32×32 · search title row']]);

  /* Scan control and its menu (shown open, as after a click on the icon button) */
  function scanControl(label) { return ACU.scanControl({ label: label, custom: label !== 'Scan all systems', cls: 'acu-btn--primary-width' }); }
  function scanMenu(custom) {
    return '<div class="acu-lib__menu-frame">' + ACU.scanControl({ label: custom ? 'Scan 3 systems' : 'Scan all systems', custom: custom, open: true, cls: 'acu-btn--primary-width' }) + '</div>';
  }
  cells('scan-control', [[scanControl('Scan all systems'), 'All systems'], [scanControl('Scan 3 systems'), 'Custom · the label follows the selection']]);
  cells('scan-menu', [[scanMenu(false), 'All systems chosen'], [scanMenu(true), 'Custom chosen · checkboxes on']]);

  /* Chips, badges, tabs */
  cells('chip-filter', [[ACU.chip({ label: 'Group' }), 'Default'], [ACU.chip({ label: 'Group', selected: true }), 'Selected'], [ACU.chip({ label: 'Only errors', disabled: true }), 'Disabled'], [ACU.chip({ label: 'Group', selected: true, disabled: true }), 'Selected · disabled']]);
  cells('chip-select', [[ACU.selectChip({ label: 'Scan order' }), 'Default · opens a menu'], [ACU.selectChip({ label: 'Scan order', disabled: true }), 'Disabled']]);
  function count(n, kind) { var c = {}; c[kind.toUpperCase()] = n; return ACU.status({ kind: 'dtc', counts: c }); }
  cells('chip-count', [[count(2, 'active'), 'Active · 1 digit, 24×24'], [count(12, 'pending'), 'Pending · 2 digits hug'], [count(128, 'stored'), 'Stored · 3 digits']]);
  function box(n, kind, label) { return ACU.countBox(n, kind, label, 'acu-ds__count-box'); }
  cells('chip-count-box', [[box(1, 'active', 'Active'), 'Active'], [box(1, 'pending', 'Pending'), 'Pending'], [box(0, 'stored', 'Stored'), 'Stored']]);
  // One component; width is the only option: default hugs its labels, fill (ac-segmented--fill) shares the full width
  cells('chip-tabs', [
    [ACU.tabs([{ label: 'ECU', selected: true }, { label: 'DTC' }]), 'Default · as wide as its labels · ECU / DTC in the scan pane'],
    [ACU.tabs([{ label: 'Vehicle tasks' }, { label: 'Systems', selected: true }], { fill: true }), 'Fill · tabs share the container width · Vehicle tasks / Systems below 840px'],
  ]);

  /* Checkbox, spinner, toggle */
  cells('checkbox', [[ACU.checkbox({}), 'Unchecked'], [ACU.checkbox({ checked: true }), 'Checked'], [ACU.checkbox({ checked: true, disabled: true }), 'Checked · disabled while scanning']]);
  cells('spinner', [[ACU.spinner({ size: 'l', label: 'Loading' }), 'L · 32px · loading dialogs'], [ACU.spinner(), 'M · 24px · replaces a row icon'], [ACU.spinner({ size: 's', label: 'Checking' }), 'S · 16px · check rows']]);
  cells('toggle', [[ACU.toggle({ label: 'Demo mode' }), 'Off'], [ACU.toggle({ label: 'Demo mode', checked: true }), 'On'], [ACU.toggle({ label: 'Demo mode', disabled: true }), 'Off · disabled'], [ACU.toggle({ label: 'Demo mode', checked: true, disabled: true }), 'On · disabled']]);

  /* System rows */
  var g = D.groups[2] || D.groups[0];
  var chev = function (o) { o.chevron = true; o.tag = 'div'; return o; };
  var sys = function (cls, row) { return '<div class="acu-system ' + cls + '">' + row + '</div>'; };
  var name = esc(g.name || 'Engine (Petrol)');
  cells('row-category', [[sys('', ACU.systemRow(chev({ icon: g.icon, label: name }))), 'Default'], [sys('is-open', ACU.systemRow(chev({ icon: g.icon, label: name }))), 'Open']]);
  cells('row-selection', [[sys('', ACU.systemRow(chev({ icon: g.icon, label: name, checkbox: ACU.checkbox({}) }))), 'Unchecked'], [sys('', ACU.systemRow(chev({ icon: g.icon, label: name, checkbox: ACU.checkbox({ checked: true }) }))), 'Checked']]);
  cells('row-scan', [[sys('is-waiting', ACU.systemRow(chev({ icon: g.icon, label: name, status: ACU.status({ kind: 'waiting' }) }))), 'Waiting'], [sys('is-scanning', ACU.systemRow(chev({ icon: g.icon, label: name, scanning: true, checkbox: ACU.checkbox({ checked: true, disabled: true }) }))), 'Scanning']]);
  cells('row-result', [[sys('', ACU.systemRow(chev({ icon: g.icon, label: name, status: ACU.status({ kind: 'dtc', counts: { ACTIVE: 2, STORED: 1 } }) }))), 'Trouble codes'], [sys('', ACU.systemRow(chev({ icon: g.icon, label: 'Security', status: ACU.status({ kind: 'ok' }) }))), 'OK']]);
  cells('row-sub', [['<div class="acu-subsystems">' + ACU.systemRow({ href: '#system-row', icon: g.icon, label: 'B58B30M0', checkbox: ACU.checkbox({ checked: true }) }) + '</div>', 'Inside an open category']]);

  /* DTC pane */
  var entry = null;
  Object.keys(D.scanResult).some(function (id) {
    var s = AC.systemsById[id], r = D.scanResult[id];
    if (s && r.dtcs && r.dtcs.length) { entry = { dtc: r.dtcs[0], system: s }; return true; }
  });
  cells('dtc', [
    ['<div class="acu-ds__frame-640">' + ACU.dtcEmpty() + '</div>', 'Empty', 'acu-ds__cell--field'],
    ['<div class="acu-dtc-live">' + (entry ? '<div class="acu-dtc-list">' + AC.dtcItemHtml(entry) + '</div>' : '') + ACU.skeletons(5) + '</div>', 'Scanning · cards replace skeletons', 'acu-ds__cell--field'],
  ]);

  /* Status chip (C-17): the shared staging renderer for trouble codes, the small chip for other states */
  cells('status-dtc', ['Active', 'Pending', 'Stored'].map(function (st) { return [AC.statusChip(st), st + (st === 'Active' ? ' · danger' : st === 'Pending' ? ' · warning' : ' · neutral')]; }));
  cells('status-other', [
    [ACU.statusChip('info', 'In progress'), 'Info · session, VCI Ready'],
    [ACU.statusChip('success', 'Good'), 'Success · Good, Completed'],
  ]);

  /* DTC card (C-16): one card per status, then default and hover */
  if (entry) {
    var withStatus = function (st) { return { dtc: Object.assign({}, entry.dtc, { status: st }), system: entry.system }; };
    cells('dtc-status', ['Active', 'Pending', 'Stored'].map(function (st) { return [AC.dtcItemHtml(withStatus(st)), st]; }));
    cells('dtc-state', [
      [AC.dtcItemHtml(withStatus('Active')), 'Default'],
      [AC.dtcItemHtml(withStatus('Active')).replace('class="ac-dtc-item ', 'style="background:var(--ac-elevation-raised-hovered)" class="ac-dtc-item '), 'Hover · elevation-raised-hovered'],
    ]);
  }

  /* Search results (shared renderer AC.functionSearchHtml) */
  cells('search', [
    ['<div class="acu-lib__search-frame ac-scroll acu-search-results">' + AC.functionSearchHtml('brake', []) + '</div>', 'Results for “brake”', 'acu-ds__cell--field'],
    ['<div class="acu-lib__search-frame acu-search-results">' + AC.functionSearchHtml('zzz', []) + '</div>', 'No matching functions', 'acu-ds__cell--field'],
  ]);

  /* Banner, filter context row, empty state (C-18 – C-20) */
  cells('banner', [
    [ACU.banner('Your trouble codes will be listed here after running a scan'), 'Empty DTC pane · siren icon'],
    [ACU.banner('Last scan: ' + D.lastScan.label + ' (Systems: 14, DTCs: 5)', null, 'acu-banner--neutral'), 'Neutral · summary · under the Systems list after a scan'],
  ]);
  cells('banner-states', [
    [ACU.banner('Your trouble codes will be listed here after running a scan', 'info-outline'), 'Information · default · what a pane will hold, hints'],
    [ACU.banner('Reports cannot be loaded because this vehicle has no VIN.', 'warning-outline', 'acu-banner--warning'), 'Warning · something stops the task'],
    [ACU.banner('The registration number could not be saved. Please try again.', 'error-outline', 'acu-banner--danger'), 'Error · an action failed'],
    [ACU.banner('Report saved.', 'check-outline', 'acu-banner--success'), 'Success · an action finished'],
    [ACU.banner('Last scan: ' + D.lastScan.label + ' (Systems: 12, DTCs: 5)', null, 'acu-banner--neutral'), 'Neutral · no icon, centred · a short technical note (staging’s grey info bar)'],
  ]);
  var fg = D.groups[2] || D.groups[0];
  cells('filter-context', [[ACU.filterContext({ label: fg.short, count: 2, total: 5 }), 'A category is open · the chip clears it']]);
  cells('empty-state', [[ACU.empty({ icon: 'check-outline', title: 'No trouble codes', text: 'No trouble codes were found.', cls: 'py-16' }), 'DTC pane after a scan with no codes', 'acu-ds__cell--field']]);

  /* Field with label (C-07) */
  var vrmError = 'Enter a valid registration number.';
  cells('field', [
    [ACU.field({ label: 'VRM', value: 'ABC123', error: vrmError }), 'Default', 'acu-ds__cell--field'],
    [ACU.field({ label: 'VRM', value: 'AB1', error: vrmError, invalid: true }), 'Error · message under the field', 'acu-ds__cell--field'],
  ]);

  /* Garage parts (C-09 at rest, C-22 – C-25), with the Garage demo data */
  var GD = D.garage, carDir = AC.assets + 'images/award-concept/car/';
  cells('vehicle-card-garage', [['<div class="acu-lib__card-frame">' + ACU.vehicleCard({ status: ACU.mileage({ value: GD.mileage, read: '13 Dec · 10:41', change: '— km' }), lastSeen: '13 Dec, 10:43',
    car: { dark: carDir + 'bmw-3-series-2019-dark.webp', light: carDir + 'bmw-3-series-2019-light.webp', alt: GD.firstDetail.title } }) + '</div>', 'At rest · mileage row in place of chips and battery']]);
  var gv = GD.vehicles;
  cells('vehicle-item', [
    [ACU.vehicleItem({ title: gv[1].title, subtitle: 'Vehicle ID missing · ' + gv[1].engine, when: '3 Dec' }), 'Default'],
    [ACU.vehicleItem({ title: gv[0].title, subtitle: gv[0].vrm + ' · ' + gv[0].engine, selected: true }), 'Selected · under Today / Yesterday, no date (the title says it)'],
  ]);
  var sessionEvents = GD.events.map(function (e, i) { return { time: '10:' + (41 - i * 4), icon: e.icon, name: e.name, status: 'Finished' }; });
  function sessionCard(open) {
    return ACU.sessionCard({ title: 'Session #1', open: open, summary: '<strong>Last activity:</strong> 13 Dec, 10:43 · ' + GD.events.length + ' activities',
      facts: [['Created:', '13 Dec'], ['Last worked by:', GD.technician]], date: '13 Dec', events: sessionEvents,
      actions: ACU.btn({ label: 'Delete session', icon: 'trash', iconOnly: true, cls: 'acu-btn--icon' }) + '<span class="acu-session-card__end">' +
        ACU.btn({ label: 'Generate report', icon: 'reports', cls: 'acu-session-card__report', attrs: 'aria-label="Generate report"' }) + ACU.btn({ label: 'Resume session', variant: 'filled' }) + '</span>' });
  }
  // Desktop width: the card as wide as in the Garage at 1440px; the narrow one as at 1200px (Generate report icon only)
  cells('session-card', [
    [sessionCard(false), 'Closed · 1440px', 'acu-ds__cell--session'],
    [sessionCard(true), 'Open · events, then the session’s actions in one row · 1440px', 'acu-ds__cell--session'],
    [sessionCard(true), 'Narrower than 440px (1200px) · Generate report icon only', 'acu-ds__cell--session-narrow'],
  ]);
  cells('doc-filters', [[[['All', 3, true], ['Reports', 3], ['Photos', 0, false, true]].map(function (c) { return ACU.chip({ label: c[0], count: c[1], selected: c[2], disabled: c[3] }); }).join(' '), 'Filter chips with a count · staging’s round badge, brand when selected, inverted otherwise · Photos disabled for now, badge in disabled colours']]);
  cells('doc-card', [
    [ACU.docCard({ kind: 'Report', name: 'Unknown', date: GD.documents[0].date }), 'Report'],
    [ACU.banner('Reports cannot be loaded because this vehicle has no VIN.', 'warning-outline', 'acu-banner--warning'), 'No VIN · warning banner in place of the list'],
  ]);
  cells('detail-list', [[ACU.detailList([
    [{ label: 'VIN', value: 'WVGZZZCT5SW415379', action: 'copy' }, { label: 'Registration number', value: 'ABC123', action: 'edit' }, { label: 'Mileage (last read)', value: '101010' }],
    [{ label: 'Brand', value: 'BMW (Demo)' }, { label: 'Model', value: 'A4' }],
  ]), 'Copy · edit · plain rows, groups 24px apart']]);

  /* Loading and check list (C-21), as they sit in their dialogs */
  // drawn by AC.dialogHtml, the code the screens open their dialogs with (366px, as the preconditions dialog)
  function dsDialog(opts) { return '<div class="acu-ds__dialog">' + AC.dialogHtml(Object.assign({ uplift: true }, opts)) + '</div>'; }
  cells('loading', [[dsDialog({ body: ACU.loading('Clearing trouble codes ...', 'py-4') }), 'Clearing trouble codes · no button']]);
  var checks = ACU.checklist([{ icon: 'wifi', label: 'Internet Connection' }, { icon: 'signal', label: 'VCI Link' }, { icon: 'car', label: 'Vehicle selection' }]);
  var cs = slot('checklist');
  if (cs) {
    cells('checklist', [[dsDialog({ body: ACU.loading('Preparing to start System Scan ...', 'pt-2') + checks, actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }], centerActions: true }),
      'Preconditions · passed (success), passed with a value, checking · its only button, Cancel, is full width']]);
    var st = cs.querySelectorAll('[data-pre-status]');
    st[0].innerHTML = ACU.checkStatus('done', 'Online'); st[1].innerHTML = ACU.checkStatus('done'); st[2].innerHTML = ACU.checkStatus('checking');
  }

  /* Action bar */
  function bar(left, running) {
    return '<div class="acu-action-bar acu-lib__bar' + (running ? ' is-running' : '') + '">' + left +
      (running ? '' : '<span class="acu-action-bar__spacer"></span><span class="acu-action-bar__group">' + B.report({ disabled: true }) + B.clear({ disabled: true }) + '</span>') + '</div>';
  }
  cells('bar-idle', [[bar(scanControl('Scan all systems')), 'Systems side: Scan + scan selection · DTC side: Generate report + Clear DTCs', 'acu-ds__cell--full']]);
  cells('bar-selection', [[bar(scanControl('Scan 3 systems')), 'The Scan label follows the selection', 'acu-ds__cell--full']]);
  cells('bar-scanning', [[bar(ACU.btn({ label: 'Cancel', icon: 'x', cls: 'acu-btn--primary-width acu-btn--danger-text' }) + ACU.progress(28, '<span>DTCs: 3</span><span>Systems: 4/14</span>'), true), 'Cancel + progress bar + one counters line', 'acu-ds__cell--full']]);

  /* Interaction state matrix (C-04): each component in each state. Hover is drawn as it looks under the pointer,
     with the token the component's own hover rule switches to; "–" marks a state the uplift does not define. */
  function matrix(cols, rows) {
    var head = '<div class="acu-ds__mrow acu-ds__mhead"><span></span>' + cols.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>';
    return '<div class="acu-ds__matrix" style="--cols:' + cols.length + '">' + head + rows.map(function (r) {
      return '<div class="acu-ds__mrow"><span class="acu-ds__mlabel">' + esc(r[0]) + '</span>' + r.slice(1).map(function (c) {
        if (!c) return '<span class="acu-ds__mcell is-none" aria-label="Not defined">–</span>';
        return '<span class="acu-ds__mcell"><span class="acu-ds__mcomp">' + c[0] + '</span>' + (c[1] ? '<code>' + esc(c[1]) + '</code>' : '') + '</span>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function hover(html, token) { return html.replace(/class="(acu-(?:btn|chip)[^"]*)"/, 'class="$1 acu-ds__is-hover" style="background:var(--ac-' + token + ')"'); }
  // Pressed: the hover look with the ripple held halfway; Focus: the ring (C-04)
  function pressed(html, token) {
    return hover(html, token).replace('acu-ds__is-hover"', 'acu-ds__is-hover acu-ripple-pos"')
      .replace(/<\/(button|a)>$/, '<span class="acu-ripple" aria-hidden="true"><span class="acu-ripple__wave acu-ds__ripple-still"></span></span></$1>');
  }
  function focus(html) { return html.replace(/class="(acu-(?:btn|chip)[^"]*)"/, 'class="$1 acu-ds__is-focus"'); }
  function row(label, make, token, disabledHtml) {
    return [label, [make()], [hover(make(), token), token], [pressed(make(), token), token + ' + ripple'], [focus(make()), 'border-focus'], [disabledHtml, 'disabled tokens']];
  }
  var sb = slot('states-buttons');
  if (sb) sb.innerHTML = matrix(['Default', 'Hover', 'Pressed', 'Focus', 'Disabled'], [
    row('Filled', function () { return ACU.btn({ label: 'Scan', variant: 'filled' }); }, 'bg-brand-hovered', ACU.btn({ label: 'Scan', variant: 'filled', disabled: true })),
    row('Secondary', function () { return B.report(); }, 'elevation-raised-hovered', B.report({ disabled: true })),
    row('Filled danger', function () { return ACU.btn({ label: 'Clear', variant: 'danger' }); }, 'bg-danger-bold-hovered', ACU.btn({ label: 'Clear', variant: 'danger', disabled: true })),
    row('Danger text', function () { return B.clear(); }, 'elevation-raised-hovered', B.clear({ disabled: true })),
    row('Icon only', function () { return B.close(false); }, 'elevation-raised-hovered', B.close(false, { disabled: true })),
  ]);
  var sc = slot('states-chips');
  if (sc) sc.innerHTML = matrix(['Default', 'Hover', 'Pressed', 'Focus', 'Disabled', 'Selected', 'Selected · disabled'], [
    ['Filter chip', [ACU.chip({ label: 'Group' })], [hover(ACU.chip({ label: 'Group' }), 'bg-hovered'), 'bg-hovered'], [pressed(ACU.chip({ label: 'Group' }), 'bg-hovered'), 'bg-hovered + ripple'], [focus(ACU.chip({ label: 'Group' })), 'border-focus'], [ACU.chip({ label: 'Group', disabled: true }), 'disabled tokens'], [ACU.chip({ label: 'Group', selected: true }), 'bg-selected'], [ACU.chip({ label: 'Group', selected: true, disabled: true }), 'keeps selected fill']],
    ['Select chip', [ACU.selectChip({ label: 'Scan order' })], [hover(ACU.selectChip({ label: 'Scan order' }), 'bg-hovered'), 'bg-hovered'], [pressed(ACU.selectChip({ label: 'Scan order' }), 'bg-hovered'), 'bg-hovered + ripple'], [focus(ACU.selectChip({ label: 'Scan order' })), 'border-focus'], [ACU.selectChip({ label: 'Scan order', disabled: true }), 'disabled tokens'], null, null],
  ]);

  /* Figma vs prototype, decided (D-05, 2026-12-08) */
  var decisions = [
    ['Section titles', 'SYSTEMS / DTC / VEHICLE TASKS, Fabrikat Regular, uppercase, text-title colour', 'Systems / DTCs / Vehicle Tasks + new Overview, Fabrikat Bold 20/26, text-default', 'As Figma; rule for all future pages'],
    ['Button text', 'uppercase, Fabrikat Bold 16', 'no caps, Fabrikat Bold 18/20 (filled: Black)', 'As Figma'],
    ['Labels', 'Report, DTC', 'Generate report, DTCs', 'As Figma; naming rule: actions are named as actions (verbs)'],
    ['Vehicle task tile', 'content centred, 13–15px label', 'content from the top (24px at 132px), 29px icon, 15/20 label', 'As Figma'],
    ['System row', '4px 12px 4px 16px padding', '48px, 0 12px 0 16px, 12px gap, 4px between rows', 'Prototype padding kept (4 12 4 16; subsystems 11 16 12)'],
    ['Checkbox', '18px, radius 3', '20px box in a 22px slot, radius 6, check #001732', 'As Figma; colours are tokens (check = text-warning-inverse, not raw #001732)'],
    ['Scanning row', '"Scanning Engine (Petrol) (1/1) ..." in green', 'plain name, default colour; spinner replaces the icon (progress stays in the counters line)', 'As Figma'],
    ['DTC empty state', 'sunken box, "No vehicle scan performed"', 'raised card, info banner, 96px gradient pictogram, "Run a scan to view trouble codes"', 'As Figma'],
    ['Search field', 'border-input, placeholder colour', '42px, bg-input, 24px icon, text-subtlest placeholder', 'As Figma; rule for every input and search field in future pages (acu-input / acu-search)'],
    ['Disabled chips', '45% opacity', 'border-disabled + text-disabled; Group keeps its selected look while scanning', 'As Figma'],
    ['Progress bar', '6px, elevation-overlay, 200px wide', '8px, fills the action bar, bar starts at 8px', 'As Figma'],
    ['Action bar', 'Clear DTCs left, Scan + selection menu + Report right', 'Scan + scan selection icon button (All systems / Custom menu) on the Systems side; Generate report + Clear DTCs on the DTC side', 'Yes, as built'],
    ['Systems | DTCs divider', '1px divider + 10px gap between columns', 'no divider, 24px gap', 'As Figma'],
    ['Car', 'line illustration, gradient fill while scanning', 'photo render (delivery BMW 3 Series, light + dark), green stripe sweep', 'Yes'],
    ['Sidebar item radius', '12px on every item (not changed)', 'selected item 6px, others 12px', 'Keep 12px on every item'],
  ];
  var dt = slot('decisions');
  if (dt) dt.innerHTML = '<div class="acu-lib__trow acu-lib__thead"><span>Change</span><span>Prototype</span><span>Figma</span><span>Decision</span></div>' +
    decisions.map(function (d) { return '<div class="acu-lib__trow"><span class="ac-label-m">' + esc(d[0]) + '</span><span class="ac-body-s ac-text-subtle">' + esc(d[1]) + '</span><span class="ac-body-s">' + esc(d[2]) + '</span><span class="ac-body-s" style="color:var(--ac-text-success)">' + esc(d[3]) + '</span></div>'; }).join('');

  /* App bar theme switch (this page only): the same setting as Settings › Appearance, stored in the demo state */
  var themeSwitch = document.querySelector('[data-acu-theme-switch]');
  if (themeSwitch) {
    var paintTheme = function () {
      var cur = document.documentElement.getAttribute('data-ac-theme') === 'light' ? 'light' : 'dark';
      themeSwitch.querySelectorAll('[data-theme-set]').forEach(function (b) {
        var on = b.getAttribute('data-theme-set') === cur;
        b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
    themeSwitch.addEventListener('click', function (e) {
      var b = e.target.closest('[data-theme-set]'); if (!b) return;
      var v = b.getAttribute('data-theme-set');
      if (AC.setState) AC.setState({ appearance: v });
      document.documentElement.setAttribute('data-ac-theme', v);
      paintTheme();
    });
    paintTheme();
  }

  /* Sections: one at a time, picked from the contents (the #id in the address); below 1200px the contents are a mode */
  var ds = document.querySelector('[data-acu-ds]');
  if (!ds) return;
  var scroller = ds.querySelector('[data-acu-ds-scroll]');
  var views = [].slice.call(ds.querySelectorAll('[data-acu-ds-view]'));
  var links = [].slice.call(ds.querySelectorAll('.acu-ds__nav [data-acu-ds-link]'));
  var currentLabel = ds.querySelector('[data-acu-ds-current]');
  var opener = ds.querySelector('[data-acu-ds-open]');
  var wide = window.matchMedia('(min-width: 1200px)');
  function setView(v) { ds.setAttribute('data-view', v); }
  function idFromHash() { var id = decodeURIComponent(location.hash.slice(1)); return views.some(function (v) { return v.id === id; }) ? id : 'overview'; }
  function show(id) {
    views.forEach(function (v) { v.hidden = v.id !== id; });
    var title = '';
    links.forEach(function (l) {
      var on = l.getAttribute('href') === '#' + id;
      if (on) { l.setAttribute('aria-current', 'page'); title = l.textContent.trim(); } else l.removeAttribute('aria-current');
    });
    if (currentLabel) currentLabel.textContent = title || 'Overview';
    if (opener) opener.setAttribute('aria-label', 'Contents, current section: ' + (title || 'Overview'));
    scroller.scrollTop = 0;
    setView('doc');
    var on = links.filter(function (l) { return l.getAttribute('aria-current'); })[0];
    if (on && !on.closest('[hidden]')) {
      var list = on.closest('.acu-ds__nav-list'), r = on.getBoundingClientRect(), lr = list.getBoundingClientRect();
      if (r.top < lr.top || r.bottom > lr.bottom) list.scrollTop += r.top - lr.top - lr.height / 3;
    }
  }
  ds.addEventListener('click', function (e) {
    var a = e.target.closest('[data-acu-ds-link]');
    if (a) {
      e.preventDefault();
      var id = a.getAttribute('href').slice(1);
      if ('#' + id !== location.hash && history.pushState) history.pushState(null, '', '#' + id);
      show(id);
      return;
    }
    if (e.target.closest('[data-acu-ds-open]')) { setView('nav'); return; }
    if (e.target.closest('[data-acu-ds-close]')) setView('doc');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ds.getAttribute('data-view') === 'nav' && !wide.matches) setView('doc'); });
  window.addEventListener('popstate', function () { show(idFromHash()); });
  window.addEventListener('hashchange', function () { show(idFromHash()); });

  // Filter the contents by title, purpose, ids and rule text
  var filter = ds.querySelector('[data-acu-ds-filter]'), empty = ds.querySelector('[data-acu-ds-empty]');
  if (filter) filter.addEventListener('input', function () {
    var q = filter.value.trim().toLowerCase(), any = false;
    ds.querySelectorAll('.acu-ds__nav [data-acu-ds-section]').forEach(function (sec) {
      var shown = 0;
      sec.querySelectorAll('.acu-ds__link').forEach(function (l) {
        var hit = !q || (l.getAttribute('data-terms') || '').indexOf(q) >= 0 || l.textContent.toLowerCase().indexOf(q) >= 0;
        l.parentNode.hidden = !hit; if (hit) shown++;
      });
      sec.hidden = !shown; if (shown) any = true;
    });
    if (empty) empty.hidden = any;
  });
  show(idFromHash());
})();
