/*
 * award-concept uplift — component library page (/award-concept/components/).
 * Renders the script-built acu- components with the same builders the diagnostics-uplift page uses.
 */
(function () {
  var AC = window.AC, ACU = window.ACU; if (!AC || !ACU) return;
  var D = AC.data, esc = AC.esc, icon = AC.icon;
  function slot(name) { return document.querySelector('[data-lib="' + name + '"]'); }
  function item(html, label, style) { return '<div class="acu-lib__item"' + (style ? ' style="' + style + '"' : '') + '><div>' + html + '</div><code>' + esc(label) + '</code></div>'; }

  /* Tokens */
  var tokens = [
    ['--acu-checkbox-border', '--ac-icon-subtle', 'Figma border/input #8BA0BE'],
    ['--acu-checkbox-fill', '--ac-border-brand', 'Figma border/brand'],
    ['--acu-checkbox-check', '--ac-text-warning-inverse', 'Figma #001732'],
    ['--acu-progress-track', '--ac-elevation-overlay', 'Figma raw #102F5E → token #102E5E'],
    ['--acu-progress-bar', '--ac-bg-brand', ''],
    ['--acu-skeleton-highlight', '#2662B0', 'Figma autocom/blue/700 (new primitive) · light: --ac-elevation-sunken-hovered (soft neutral)'],
    ['--acu-scan-stripe', '--ac-text-success', 'light: --ac-bg-success-bold'],
    ['--acu-picto-from', '--ac-border-information', ''],
    ['--acu-picto-to', '--ac-border-brand', 'light: --ac-border-success'],
    ['--acu-spinner-ring', '--ac-border-default', ''],
    ['--acu-spinner-arc', '--ac-icon-subtle', ''],
    ['--acu-toggle-off', '--ac-elevation-sunken', 'Figma color/elevation/sunken'],
    ['--acu-toggle-on', '--ac-bg-brand', 'Figma success-bold #3CD2A5 in dark; light: navy #001A3F, same as the checked checkbox'],
    ['--acu-toggle-knob', '--ac-elevation-overlay', 'Figma color/elevation/overlay'],
    ['--acu-banner-icon', '--ac-icon-information', 'light: --ac-bg-information-bold'],
    ['--ac-bg-information', '', 'banner (text: --ac-text-information)'],
    ['--ac-elevation-raised', '', 'cards, rows, tiles'],
    ['--ac-text-danger', '', 'Cancel, Clear DTCs (secondary, danger text)'],
    ['--ac-text-subtlest', '', 'placeholder, disabled tile label'],
  ];
  slot('tokens').innerHTML = tokens.map(function (t) {
    return '<div class="acu-lib__swatch"><span class="acu-lib__chip" style="background:var(' + t[0] + ')"></span>' +
      '<span class="flex flex-col"><code>' + t[0] + '</code><span class="ac-body-s ac-text-subtle">' + esc(t[1] + (t[2] ? (t[1] ? ' · ' : '') + t[2] : '')) + '</span></span></div>';
  }).join('');

  /* Buttons */
  slot('buttons').innerHTML = [
    item(ACU.btn({ label: 'Scan all systems', variant: 'filled', cls: 'acu-btn--primary-width' }), 'filled · primary (240)'),
    item(ACU.btn({ label: 'Scan 3 systems', variant: 'filled', cls: 'acu-btn--primary-width', disabled: true }), 'filled · disabled'),
    item(ACU.btn({ label: 'Cancel', icon: 'x', cls: 'acu-btn--primary-width acu-btn--danger-text' }), 'secondary · danger text · Cancel scan'),
    item('<span class="acu-scan-control">' + ACU.btn({ label: 'Scan all systems', variant: 'filled', cls: 'acu-btn--primary-width' }) + ACU.btn({ label: 'Scan selection', icon: 'instant-mix', iconOnly: true, cls: 'acu-btn--icon' }) + '</span>', 'scan control · primary + scan selection'),
    item(ACU.btn({ label: 'Generate report', icon: 'reports' }), 'secondary'),
    item(ACU.btn({ label: 'Generate report', icon: 'reports', disabled: true }), 'secondary · disabled'),
    item(ACU.btn({ label: 'Clear DTCs', icon: 'erase-codes', cls: 'acu-btn--danger-text' }), 'secondary · danger text'),
    item(ACU.btn({ label: 'Clear DTCs', icon: 'erase-codes', disabled: true, cls: 'acu-btn--danger-text' }), 'disabled'),
    item(ACU.btn({ label: 'Generate report', icon: 'reports', iconOnly: true, cls: 'acu-btn--icon' }), 'icon only (< 1200)'),
    item(ACU.btn({ label: 'Close search', icon: 'close', iconOnly: true, cls: 'acu-btn--outline acu-btn--icon-sm' }), 'outlined · 32px (title row)'),
    item(ACU.btn({ label: 'Close search', icon: 'close', iconOnly: true, cls: 'acu-btn--outline acu-btn--icon' }), 'outlined · 42px (beside a field)'),
  ].join('');

  /* Chips */
  slot('chips').innerHTML = [
    item(ACU.chip({ label: 'Group', selected: true }), 'filter · selected'),
    item(ACU.chip({ label: 'Group' }), 'filter'),
    item(ACU.chip({ label: 'Only errors', disabled: true }), 'filter · disabled'),
    item(ACU.selectChip({ label: 'Scan order' }), 'select'),
    item(ACU.selectChip({ label: 'Scan order', disabled: true }), 'select · disabled'),
    item('<span class="acu-badge">In progress</span>', 'badge'),
    item('<span class="ac-status"><span class="ac-dtc-count acu-count ac-dtc-count--active">2</span><span class="ac-dtc-count acu-count ac-dtc-count--pending">12</span><span class="ac-dtc-count acu-count ac-dtc-count--stored">128</span></span>', 'number badge · .acu-count (1 digit 24×24, more digits hug)'),
    item('<div class="grid grid-cols-3 gap-3" style="width:340px;max-width:100%"><div class="ac-dtc-box acu-count-box ac-dtc-box--active"><span class="ac-headline-s">1</span><span class="ac-body-s">Active</span></div><div class="ac-dtc-box acu-count-box ac-dtc-box--pending"><span class="ac-headline-s">1</span><span class="ac-body-s">Pending</span></div><div class="ac-dtc-box acu-count-box ac-dtc-box--stored"><span class="ac-headline-s">0</span><span class="ac-body-s">Stored</span></div></div>', 'count card · .acu-count-box (Scan complete; no glow)'),
    item('<div class="ac-segmented acu-tabs"><button type="button" class="ac-segmented__opt is-selected">ECU</button><button type="button" class="ac-segmented__opt">DTC</button></div>', 'tabs · .acu-tabs (Work Sans 15/20, medium)'),
    item('<div class="ac-segmented acu-tabs"><a class="ac-segmented__opt" href="#chips">Vehicle tasks</a><a class="ac-segmented__opt is-selected" href="#chips">Systems</a></div>', 'tabs · page'),
  ].join('');

  /* Inputs */
  slot('inputs').innerHTML = [
    item(ACU.checkbox({}), 'checkbox'),
    item(ACU.checkbox({ checked: true }), 'checkbox · checked'),
    item(ACU.checkbox({ checked: true, disabled: true }), 'checked · disabled (scanning)'),
    item(ACU.spinner(), 'spinner 24'),
  ].join('');

  /* Toggle */
  slot('toggle').innerHTML = [
    item(ACU.toggle({ label: 'Demo mode' }), 'off'),
    item(ACU.toggle({ label: 'Demo mode', checked: true }), 'on'),
    item(ACU.toggle({ label: 'Demo mode', disabled: true }), 'off · disabled'),
    item(ACU.toggle({ label: 'Demo mode', checked: true, disabled: true }), 'on · disabled'),
  ].join('');

  /* System rows */
  var g = D.groups[2] || D.groups[0];
  var chev = function (o) { o.chevron = true; o.tag = 'div'; return o; };
  var wrap = function (cls, row) { return '<div class="acu-system ' + cls + '">' + row + '</div>'; };
  slot('rows').innerHTML = [
    item(wrap('', ACU.systemRow(chev({ icon: g.icon, label: esc(g.name || 'Engine (Petrol)') }))), 'category · default (01)'),
    item(wrap('is-open', ACU.systemRow(chev({ icon: g.icon, label: esc(g.name || 'Engine (Petrol)') }))), 'category · open'),
    item(wrap('', ACU.systemRow(chev({ icon: g.icon, label: 'Engine (Petrol)', checkbox: ACU.checkbox({}) }))), 'selection · unchecked (02)'),
    item(wrap('', ACU.systemRow(chev({ icon: g.icon, label: 'Engine (Petrol)', checkbox: ACU.checkbox({ checked: true }) }))), 'selection · checked (02)'),
    item(wrap('is-scanning', ACU.systemRow(chev({ icon: g.icon, label: 'Engine (Petrol)', scanning: true, checkbox: ACU.checkbox({ checked: true, disabled: true }) }))), 'scanning (03)'),
    item(wrap('is-waiting', ACU.systemRow(chev({ icon: g.icon, label: 'Engine (Petrol)', status: '<span class="ac-status ac-status--pending">' + icon('timer') + '</span>' }))), 'waiting (preparing)'),
    item(wrap('', ACU.systemRow(chev({ icon: g.icon, label: 'Engine (Petrol)', status: '<span class="ac-status"><span class="ac-dtc-count acu-count ac-dtc-count--active">2</span><span class="ac-dtc-count acu-count ac-dtc-count--stored">1</span></span>' }))), 'result · trouble codes'),
    item(wrap('', ACU.systemRow(chev({ icon: g.icon, label: 'Security', status: '<span class="ac-status ac-status--ok">' + icon('check-simple') + '</span>' }))), 'result · ok'),
    item('<div class="acu-subsystems">' + ACU.systemRow({ href: '#system-row', icon: g.icon, label: 'B58B30M0', checkbox: ACU.checkbox({ checked: true }) }) + '</div>', 'subsystem (open category)'),
  ].join('');

  /* DTC pane */
  var entry = null;
  Object.keys(D.scanResult).some(function (id) {
    var s = AC.systemsById[id], r = D.scanResult[id];
    if (s && r.dtcs && r.dtcs.length) { entry = { dtc: r.dtcs[0], system: s }; return true; }
  });
  slot('dtc').innerHTML = [
    item('<div style="height:640px;display:flex;flex-direction:column">' + ACU.dtcEmpty() + '</div>', 'empty (01 / 02)', 'width:412px;max-width:100%'),
    item('<div class="acu-dtc-live">' + (entry ? '<div class="acu-dtc-list">' + AC.dtcItemHtml(entry) + '</div>' : '') + ACU.skeletons(5) + '</div>', 'scanning (03) · cards replace skeletons', 'width:412px;max-width:100%'),
  ].join('');

  /* Bars */
  slot('bars').innerHTML = [
    item('<div class="acu-action-bar acu-lib__bar"><span class="acu-scan-control">' + ACU.btn({ label: 'Scan all systems', variant: 'filled', cls: 'acu-btn--primary-width' }) + ACU.btn({ label: 'Scan selection', icon: 'instant-mix', iconOnly: true, cls: 'acu-btn--icon' }) + '</span><span class="acu-action-bar__spacer"></span><span class="acu-action-bar__group">' +
      ACU.btn({ label: 'Generate report', icon: 'reports', disabled: true }) + ACU.btn({ label: 'Clear DTCs', icon: 'erase-codes', disabled: true, cls: 'acu-btn--danger-text' }) + '</span></div>', 'action bar · idle (01)'),
    item('<div class="acu-action-bar acu-lib__bar"><span class="acu-scan-control">' + ACU.btn({ label: 'Scan 3 systems', variant: 'filled', cls: 'acu-btn--primary-width' }) + ACU.btn({ label: 'Scan selection', icon: 'instant-mix', iconOnly: true, cls: 'acu-btn--icon' }) + '</span><span class="acu-action-bar__spacer"></span><span class="acu-action-bar__group">' +
      ACU.btn({ label: 'Generate report', icon: 'reports', disabled: true }) + ACU.btn({ label: 'Clear DTCs', icon: 'erase-codes', disabled: true, cls: 'acu-btn--danger-text' }) + '</span></div>', 'action bar · selection (02)'),
    item('<div class="acu-action-bar acu-lib__bar is-running" style="padding-bottom:24px">' + ACU.btn({ label: 'Cancel', icon: 'x', cls: 'acu-btn--primary-width acu-btn--danger-text' }) +
      ACU.progress(28, '<span>DTCs: 3</span><span>Systems: 4/14</span>') + '</div>', 'action bar · scanning (03) · progress + counters'),
  ].join('');

  /* Scan selection menu (C-03): menu shown open, as after a click on the icon button */
  function scanMenu(custom) {
    return '<span class="acu-scan-control">' + ACU.btn({ label: custom ? 'Scan 3 systems' : 'Scan all systems', variant: 'filled', cls: 'acu-btn--primary-width' }) +
      '<span class="acu-menu-anchor">' + ACU.btn({ label: 'Scan selection', icon: 'instant-mix', iconOnly: true, cls: 'acu-btn--icon' }) +
      '<div class="ac-menu acu-scan-menu" role="menu">' +
        '<button type="button" class="ac-menu__item" role="menuitemradio" aria-checked="' + !custom + '">All systems' + (!custom ? icon('check-simple') : '') + '</button>' +
        '<button type="button" class="ac-menu__item" role="menuitemradio" aria-checked="' + !!custom + '">Custom' + (custom ? icon('check-simple') : '') + '</button>' +
      '</div></span></span>';
  }
  slot('scan-menu').innerHTML = [
    item('<div class="acu-lib__menu-frame">' + scanMenu(false) + '</div>', 'menu open · All systems'),
    item('<div class="acu-lib__menu-frame">' + scanMenu(true) + '</div>', 'menu open · Custom (selection mode)'),
  ].join('');

  /* Diagnostics search results (C-13): shared renderer AC.functionSearchHtml */
  slot('search').innerHTML = [
    item('<div class="acu-lib__search-frame ac-scroll acu-search-results">' + AC.functionSearchHtml('brake', []) + '</div>', 'results · “brake”', 'width:412px;max-width:100%'),
    item('<div class="acu-lib__search-frame acu-search-results">' + AC.functionSearchHtml('zzz', []) + '</div>', 'empty · No matching functions', 'width:412px;max-width:100%'),
  ].join('');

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
  slot('decisions').innerHTML = '<div class="acu-lib__trow acu-lib__thead"><span>Change</span><span>Prototype</span><span>Figma</span><span>Decision</span></div>' +
    decisions.map(function (d) { return '<div class="acu-lib__trow"><span class="ac-label-m">' + esc(d[0]) + '</span><span class="ac-body-s ac-text-subtle">' + esc(d[1]) + '</span><span class="ac-body-s">' + esc(d[2]) + '</span><span class="ac-body-s" style="color:var(--ac-text-success)">' + esc(d[3]) + '</span></div>'; }).join('');
  /* Interaction states (C-04): every variant keeps its own hover; disabled uses disabled tokens */
  var states = slot('states');
  if (states) states.innerHTML = [
    item(ACU.btn({ label: 'Scan all systems', variant: 'filled', cls: 'acu-btn--primary-width' }), 'filled · hover bg-brand-hovered'),
    item(ACU.btn({ label: 'Generate report', icon: 'reports' }), 'secondary · hover raised-hovered'),
    item(ACU.btn({ label: 'Clear DTCs', icon: 'erase-codes', cls: 'acu-btn--danger-text' }), 'danger text · same hover'),
    item(ACU.btn({ label: 'Generate report', icon: 'reports', disabled: true }), 'disabled · disabled tokens, no opacity'),
    item(ACU.chip({ label: 'Group', selected: true }), 'chip · selected'),
    item(ACU.chip({ label: 'Group', selected: true, disabled: true }), 'chip · selected while disabled'),
  ].join('');

  /* Document navigation: contents pane, current section, filter, contents mode below 1200px */
  var ds = document.querySelector('[data-acu-ds]');
  if (!ds) return;
  var scroller = ds.querySelector('[data-acu-ds-scroll]');
  var links = [].slice.call(ds.querySelectorAll('.acu-ds__nav [data-acu-ds-link]'));
  var targets = [].slice.call(ds.querySelectorAll('[data-acu-ds-target]'));
  var currentLabel = ds.querySelector('[data-acu-ds-current]');
  var wide = window.matchMedia('(min-width: 1200px)');
  function setView(v) { ds.setAttribute('data-view', v); }
  function titleOf(id) { var a = links.filter(function (l) { return l.getAttribute('href') === '#' + id; })[0]; return a ? a.textContent.trim() : ''; }
  var current = null;
  function mark(id) {
    if (id === current) return; current = id;
    links.forEach(function (l) { if (l.getAttribute('href') === '#' + id) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
    if (currentLabel) currentLabel.textContent = titleOf(id) || 'Overview';
    var opener = ds.querySelector('[data-acu-ds-open]'); if (opener) opener.setAttribute('aria-label', 'Contents, current section: ' + (titleOf(id) || 'Overview'));
    var on = links.filter(function (l) { return l.getAttribute('aria-current'); })[0];
    if (on && on.scrollIntoView && !on.closest('[hidden]')) {
      var list = on.closest('.acu-ds__nav-list'), r = on.getBoundingClientRect(), lr = list.getBoundingClientRect();
      if (r.top < lr.top || r.bottom > lr.bottom) list.scrollTop += r.top - lr.top - lr.height / 3;
    }
  }
  // The current section is the last one whose top has passed the top of the document pane
  function spy() {
    var top = scroller.getBoundingClientRect().top + 24, id = targets[0].id;
    targets.forEach(function (t) { if (t.getBoundingClientRect().top <= top) id = t.id; });
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
      var last = targets[targets.length - 1]; if (last.getBoundingClientRect().top < scroller.getBoundingClientRect().bottom) id = last.id;
    }
    mark(id);
  }
  var ticking = false;
  scroller.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; spy(); }); } }, { passive: true });
  function go(id) {
    var t = document.getElementById(id); if (!t) return;
    setView('doc');
    var y = t.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 8;
    scroller.scrollTop = Math.max(0, y); // instant: a jump never animates across the document
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    mark(id);
  }
  ds.addEventListener('click', function (e) {
    var a = e.target.closest('[data-acu-ds-link]');
    if (a) { e.preventDefault(); go(a.getAttribute('href').slice(1)); return; }
    if (e.target.closest('[data-acu-ds-open]')) { setView('nav'); var f = ds.querySelector('[data-acu-ds-filter]'); if (f && wide.matches) f.focus(); return; }
    if (e.target.closest('[data-acu-ds-close]')) setView('doc');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ds.getAttribute('data-view') === 'nav') setView('doc'); });
  // Filter the contents
  var filter = ds.querySelector('[data-acu-ds-filter]'), empty = ds.querySelector('[data-acu-ds-empty]');
  if (filter) filter.addEventListener('input', function () {
    var q = filter.value.trim().toLowerCase(), any = false;
    ds.querySelectorAll('.acu-ds__nav [data-acu-ds-section], .acu-ds__nav > .acu-ds__nav-list > .acu-ds__nav-group').forEach(function (sec) {
      var shown = 0;
      sec.querySelectorAll('.acu-ds__link').forEach(function (l) {
        var hit = !q || (l.getAttribute('data-terms') || l.textContent).toLowerCase().indexOf(q) >= 0 || l.textContent.toLowerCase().indexOf(q) >= 0;
        l.parentNode.hidden = !hit; if (hit) shown++;
      });
      sec.hidden = !shown; if (shown) any = true;
    });
    if (empty) empty.hidden = any;
  });
  var start = decodeURIComponent(location.hash.slice(1));
  if (start && document.getElementById(start)) {
    requestAnimationFrame(function () { go(start); });
    // images and fonts change heights while loading: land on the section again once they are in, unless the reader has scrolled
    var moved = false;
    ['wheel', 'touchstart', 'keydown'].forEach(function (t) { scroller.addEventListener(t, function () { moved = true; }, { once: true, passive: true }); });
    window.addEventListener('load', function () { if (!moved) go(start); });
  } else spy();
  window.addEventListener('hashchange', function () { var id = decodeURIComponent(location.hash.slice(1)); if (document.getElementById(id)) go(id); });
})();
