/*
 * award-concept uplift — component builders (window.ACU).
 * One source for the markup of every acu- component that scripts render: the diagnostics-uplift
 * page and the component library page both use these. Static parts (vehicle card, tiles,
 * search, title, tabs) have Nunjucks twins in _includes/components/acu/ui.njk with the same classes.
 * Neither page writes component markup of its own: a part used twice gets a builder here.
 */
(function () {
  var AC = window.AC; if (!AC) return;
  var esc = AC.esc, icon = AC.icon;

  function attrs(a) { return a ? ' ' + a : ''; }

  // Button (C-05). variant: 'secondary' (default) | 'filled' | 'danger' (filled red: confirms a destructive action) | 'ghost'
  function btn(o) {
    var cls = 'acu-btn' + (o.variant && o.variant !== 'secondary' ? ' acu-btn--' + o.variant : '') + (o.cls ? ' ' + o.cls : '');
    var inner = (o.icon ? icon(o.icon) : '') + (o.label && !o.iconOnly ? '<span>' + esc(o.label) + '</span>' : '');
    if (o.href) {
      return '<a class="' + cls + '" href="' + o.href + '"' + (o.disabled ? ' aria-disabled="true" tabindex="-1"' : '') +
        (o.iconOnly ? ' aria-label="' + esc(o.label) + '"' : '') + attrs(o.attrs) + '>' + inner + '</a>';
    }
    return '<button type="button" class="' + cls + '"' + (o.disabled ? ' disabled' : '') +
      (o.iconOnly ? ' aria-label="' + esc(o.label) + '"' : '') + attrs(o.attrs) + '>' + inner + '</button>';
  }

  // Filter chip (Group / Only errors). selected shows the check.
  function chip(o) {
    return '<button type="button" class="acu-chip' + (o.selected ? ' is-selected' : '') + '"' + (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' +
      (o.selected ? icon('check-simple') : '') + esc(o.label) + '</button>';
  }
  // Select chip (Scan order ▾)
  function selectChip(o) {
    return '<button type="button" class="acu-chip acu-chip--select"' + (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' +
      esc(o.label) + icon('chevron-down') + '</button>';
  }

  function checkbox(o) {
    return '<input type="checkbox" class="acu-checkbox"' + (o.checked ? ' checked' : '') + (o.disabled ? ' disabled' : '') +
      ' aria-label="' + esc(o.label || 'Select') + '"' + attrs(o.attrs) + '>';
  }

  // Toggle (switch). o: { checked, disabled, label (aria-label), attrs }
  function toggle(o) {
    o = o || {};
    return '<label class="acu-toggle"><input type="checkbox" role="switch"' + (o.checked ? ' checked' : '') + (o.disabled ? ' disabled' : '') +
      ' aria-label="' + esc(o.label || 'Toggle') + '"' + attrs(o.attrs) + '><span class="acu-toggle__track"><span class="acu-toggle__knob"></span></span></label>';
  }

  // Spinner (C-07). o: { size: 'l' 32px | 'm' 24px (default, row icon) | 's' 16px, label (aria), delay (ms, may be
  // negative: keeps a looping spinner in phase across re-renders) }
  function spinner(o) {
    o = o || {};
    return '<span class="acu-spinner' + (o.size && o.size !== 'm' ? ' acu-spinner--' + o.size : '') + '"' +
      (o.delay != null ? ' style="animation-delay:' + Math.round(o.delay) + 'ms"' : '') + ' aria-label="' + esc(o.label || 'Scanning') + '"></span>';
  }

  // Status chip (C-17) for states other than trouble codes (those use AC.statusChip, shared with the mirror).
  // kind: info | success | danger | warning | neutral. Nunjucks twin: acu.statusChip()
  function statusChip(kind, label) { return '<span class="ac-chip ac-chip--small ac-chip--' + kind + '">' + esc(label) + '</span>'; }

  // Section title (C-02). The Nunjucks twin is acu.title().
  function title(text) { return '<h2 class="acu-title">' + text + '</h2>'; }
  // Column title row (C-14): title, then the column's controls (chips, sort) on the right
  function colHead(text, controls) { return title(text) + (controls || ''); }

  // Tabs (C-06): items [{ label, selected, href, attrs }], o.fill shares the full width. Nunjucks twin: acu.tabs().
  function tabs(items, o) {
    o = o || {};
    return '<div class="ac-segmented' + (o.fill ? ' ac-segmented--fill' : '') + ' acu-tabs">' + items.map(function (t) {
      var cls = 'ac-segmented__opt' + (t.selected ? ' is-selected' : '');
      return t.href ? '<a class="' + cls + '" href="' + t.href + '"' + attrs(t.attrs) + '>' + esc(t.label) + '</a>'
        : '<button type="button" class="' + cls + '"' + attrs(t.attrs) + '>' + esc(t.label) + '</button>';
    }).join('') + '</div>';
  }

  // Menu with a check on the current choice. items [{ label, selected, attrs }]; o: { cls, attrs, open }
  function menu(items, o) {
    o = o || {};
    return '<div class="ac-menu' + (o.cls ? ' ' + o.cls : '') + '" role="menu"' + attrs(o.attrs) + (o.open ? '' : ' hidden') + '>' + items.map(function (it) {
      return '<button type="button" class="ac-menu__item" role="menuitemradio" aria-checked="' + !!it.selected + '"' + attrs(it.attrs) + '>' +
        esc(it.label) + (it.selected ? icon('check-simple') : '') + '</button>';
    }).join('') + '</div>';
  }

  // Scan control (C-12): Scan + the instant-mix button with its All systems / Custom menu.
  // o: { label, disabled, custom (Custom chosen), open (menu drawn open), cls (Scan button width class) }
  function scanControl(o) {
    return '<span class="acu-scan-control">' +
      btn({ label: o.label, variant: 'filled', cls: o.cls || 'acu-btn--primary', disabled: o.disabled, attrs: 'data-start-scan' }) +
      '<span class="acu-menu-anchor">' +
        btn({ label: 'Scan selection', icon: 'instant-mix', iconOnly: true, cls: 'acu-btn--icon', attrs: 'data-filter-trigger aria-haspopup="menu"' }) +
        menu([
          { label: 'All systems', selected: !o.custom, attrs: 'data-mode="all"' },
          { label: 'Custom', selected: !!o.custom, attrs: 'data-mode="custom"' },
        ], { cls: 'acu-scan-menu', attrs: 'data-filter-menu', open: o.open }) +
      '</span>' +
    '</span>';
  }

  // Number badge (C-06): one DTC count. kind: active | pending | stored
  function count(n, kind) { return '<span class="ac-dtc-count acu-count ac-dtc-count--' + kind + '">' + n + '</span>'; }
  // Count card (C-06): Active / Pending / Stored total in the Scan complete summary
  function countBox(n, kind, label, cls) {
    return '<div class="ac-dtc-box acu-count-box ac-dtc-box--' + kind + (cls ? ' ' + cls : '') + '"><span class="ac-headline-s">' + n + '</span>' +
      '<span class="ac-body-s">' + esc(label || kind.charAt(0).toUpperCase() + kind.slice(1)) + '</span></div>';
  }
  // System status, the right side of a system row (C-08).
  // st.kind: dtc (st.counts { ACTIVE, PENDING, STORED }) | ok | failed | waiting | running | none; o.delay phases the spinner
  function status(st, o) {
    o = o || {};
    if (st.kind === 'dtc') {
      return '<span class="ac-status">' + ['ACTIVE', 'PENDING', 'STORED'].map(function (k) {
        return st.counts[k] ? count(st.counts[k], k.toLowerCase()) : '';
      }).join('') + '</span>';
    }
    if (st.kind === 'ok') return '<span class="ac-status ac-status--ok">' + icon('check-simple') + '</span>';
    if (st.kind === 'failed') return '<span class="ac-status ac-status--failed">' + icon('close') + '</span>';
    if (st.kind === 'waiting') return '<span class="ac-status ac-status--pending">' + icon('timer') + '</span>';
    if (st.kind === 'running') return '<span class="ac-status ac-status--pending">' + spinner({ delay: o.delay }) + '</span>';
    return '';
  }

  // Filter context row (C-19): what a list is filtered by, the chip that removes it, shown / total
  function filterContext(o) {
    return '<div class="acu-filter-context"><span class="ac-body-s">Showing:</span>' +
      chip({ label: o.label, selected: true, attrs: o.attrs }) +
      '<span class="acu-filter-context__count ac-body-s ac-text-subtle">' + o.count + ' / ' + o.total + '</span></div>';
  }

  // Empty state (C-20): icon, title, one line of text. o: { icon, title, text, cls }
  function empty(o) {
    return '<div class="ac-empty' + (o.cls ? ' ' + o.cls : '') + '">' + icon(o.icon, 'w-14 h-14') +
      '<span class="ac-empty__title">' + esc(o.title) + '</span><span class="ac-body-m">' + esc(o.text) + '</span></div>';
  }

  // Loading (C-21): large spinner over one line naming what runs. cls sets the padding for its dialog.
  function loading(text, cls) {
    return '<div class="acu-loading' + (cls ? ' ' + cls : '') + '">' + spinner({ size: 'l', label: 'Loading' }) + '<p class="ac-body-m">' + esc(text) + '</p></div>';
  }
  // Check list (C-21): rows [{ icon, label }]; each row's status slot is filled with checkStatus()
  function checklist(rows) {
    return '<div class="flex flex-col">' + rows.map(function (r, i) {
      return '<div class="ac-precondition" data-pre="' + i + '"><span>' + icon(r.icon) + '</span><span class="ac-body-m flex-1">' + esc(r.label) + '</span>' +
        '<span class="flex items-center gap-2" data-pre-status></span></div>';
    }).join('') + '</div>';
  }
  // state: 'checking' | 'done'; note = a short value shown before the check ("Online")
  function checkStatus(state, note) {
    if (state === 'checking') return spinner({ size: 's', label: 'Checking' });
    return (note ? '<span class="ac-body-s" style="color:var(--ac-text-success)">' + esc(note) + '</span>' : '') +
      '<span style="color:var(--ac-icon-brand)">' + icon('check', 'w-5 h-5') + '</span>';
  }

  // System row. o: { tag:'button'|'div', href (→ a), label (html), icon, iconHtml, checkbox (html), status (html), chevron, scanning, attrs }
  function systemRow(o) {
    var tag = o.href ? 'a' : (o.tag || 'button');
    return '<' + tag + ' class="acu-system-row"' + (o.href ? ' href="' + o.href + '"' : (tag === 'button' ? ' type="button"' : '')) + attrs(o.attrs) + '>' +
      (o.checkbox || '') +
      '<span class="acu-system-row__icon">' + (o.iconHtml || (o.scanning ? spinner() : icon(o.icon))) + '</span>' +
      '<span class="acu-system-row__label">' + o.label + '</span>' +
      (o.status || '') +
      (o.chevron ? '<span class="acu-system-row__chevron">' + icon('chevron-down', 'w-6 h-6') + '</span>' : '') +
    '</' + tag + '>';
  }

  // Figma pictogram/scan (96px), gradient from --ac-border-information to --ac-border-success
  var pictoN = 0;
  function picto() {
    var id = 'acu-picto-' + (++pictoN);
    return '<span class="acu-picto" aria-hidden="true"><svg viewBox="0 0 95.4725 95.4725" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="' + id + 'a" x1="15.48" y1="8.48" x2="82.48" y2="93.98" gradientUnits="userSpaceOnUse"><stop style="stop-color:var(--ac-border-information)"/><stop offset="1" style="stop-color:var(--ac-border-success)"/></linearGradient>' +
      '<linearGradient id="' + id + 'b" x1="26.811" y1="21.4667" x2="57.4755" y2="54.5878" gradientUnits="userSpaceOnUse"><stop style="stop-color:var(--ac-border-information)"/><stop offset="1" style="stop-color:var(--ac-border-success)"/></linearGradient></defs>' +
      '<path fill-rule="evenodd" clip-rule="evenodd" fill="url(#' + id + 'a)" d="M73.48 38.74C73.48 19.6 57.91 4 38.74 4C19.6 4 4 19.6 4 38.74C4 57.91 19.6 73.48 38.74 73.48C47.02 73.48 54.64 70.57 60.64 65.71L62.44 64.27L89.26 91.09C89.74 91.6 90.61 91.6 91.09 91.09C91.6 90.61 91.6 89.74 91.09 89.26L64.27 62.44L65.71 60.64C70.57 54.64 73.48 47.02 73.48 38.74ZM38.74 70.87C56.5 70.87 70.87 56.5 70.87 38.74C70.87 20.98 56.5 6.64 38.74 6.64C20.98 6.64 6.64 20.98 6.64 38.74C6.64 56.5 20.98 70.87 38.74 70.87Z"/>' +
      '<path fill="url(#' + id + 'b)" d="M37.06 57.43L27.16 40.96H24.64C23.44 40.96 22.48 40.06 22.48 38.95C22.48 37.84 23.44 36.91 24.64 36.91H28.45C29.23 36.91 29.95 37.33 30.34 37.96L36.79 48.67V21.49C36.79 20.56 37.45 19.75 38.41 19.54C39.37 19.3 40.39 19.69 40.87 20.5L50.77 36.97H53.29C54.49 36.97 55.48 37.87 55.48 38.98C55.48 40.09 54.49 40.99 53.29 40.99H49.48C48.7 40.99 47.98 40.6 47.59 39.97L41.14 29.26V56.44C41.14 57.37 40.48 58.18 39.52 58.39C38.2 58.66 37.45 58.09 37.06 57.43Z"/>' +
    '</svg></span>';
  }

  // Banner (C-18): the one style for a one-line message inside a pane. ic = icon name, cls = extra class
  function banner(text, ic, cls) {
    return '<div class="acu-banner' + (cls ? ' ' + cls : '') + '">' + icon(ic || 'siren') + '<span>' + esc(text) + '</span></div>';
  }

  // DTC pane before a scan (Figma 01 / 02)
  function dtcEmpty() {
    return '<div class="acu-dtc-empty">' + banner('Your trouble codes will be listed here after running a scan') +
      '<div class="acu-dtc-empty__body">' + picto() + '<p class="acu-dtc-empty__title">Run a scan to view trouble codes</p></div></div>';
  }

  // Skeleton cards (Figma 03). start = index of the first card, so the ripple keeps its order as cards fill in.
  // delay (ms) = phase of the first card: set while a scan re-renders, so the ripple keeps running in step.
  var SKELETON_STAGGER = 115.15; // ms between cards (2.35% of the 4.9s loop)
  function skeletons(n, start, delay) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var k = (start || 0) + i;
      out += '<div class="acu-skeleton" style="' + (delay != null ? 'animation-delay:' + Math.round(delay + k * SKELETON_STAGGER) + 'ms' : '--i:' + k) + '" aria-hidden="true"></div>';
    }
    return n ? '<div class="acu-skeleton-list" aria-busy="true" aria-label="Loading trouble codes">' + out + '</div>' : '';
  }

  // Progress bar + counters line (pct 0–100, meta = html)
  function progress(pct, meta) {
    return '<div class="acu-progress"><div class="acu-progress__track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '">' +
      '<div class="acu-progress__bar" style="width:' + pct + '%"></div></div>' +
      (meta ? '<div class="acu-progress__meta">' + meta + '</div>' : '') + '</div>';
  }

  // × in any search field: empty it and keep focus. A page that does more (Diagnostics also resets its
  // category filters) handles the click first and calls preventDefault.
  document.addEventListener('click', function (e) {
    var x = e.target.closest('.acu-search__clear');
    if (!x || e.defaultPrevented) return;
    var input = x.closest('.acu-search').querySelector('input');
    if (!input || input.readOnly) return;
    e.preventDefault();
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  });

  window.ACU = {
    btn: btn, chip: chip, selectChip: selectChip, checkbox: checkbox, toggle: toggle, spinner: spinner, systemRow: systemRow,
    picto: picto, banner: banner, dtcEmpty: dtcEmpty, skeletons: skeletons, progress: progress,
    statusChip: statusChip, title: title, colHead: colHead, tabs: tabs, menu: menu, scanControl: scanControl,
    count: count, countBox: countBox, status: status,
    filterContext: filterContext, empty: empty, loading: loading, checklist: checklist, checkStatus: checkStatus,
  };
})();
