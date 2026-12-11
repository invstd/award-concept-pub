/*
 * award-concept uplift — component builders (window.ACU).
 * One source for the markup of every acu- component that scripts render: the diagnostics-uplift
 * page and the component library page both use these. Static parts (vehicle card, tiles,
 * search) have Nunjucks twins in _includes/components/acu/ui.njk with the same classes.
 */
(function () {
  var AC = window.AC; if (!AC) return;
  var esc = AC.esc, icon = AC.icon;

  function attrs(a) { return a ? ' ' + a : ''; }

  // Button. variant: 'secondary' (default) | 'filled' | 'danger' | 'ghost'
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

  function spinner() { return '<span class="acu-spinner" aria-label="Scanning"></span>'; }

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

  function banner(text, ic) {
    return '<div class="acu-banner">' + icon(ic || 'siren') + '<span>' + esc(text) + '</span></div>';
  }

  // DTC pane before a scan (Figma 01 / 02)
  function dtcEmpty() {
    return '<div class="acu-dtc-empty">' + banner('Your trouble codes will be listed here after running a scan') +
      '<div class="acu-dtc-empty__body">' + picto() + '<p class="acu-dtc-empty__title">Run a scan to view trouble codes</p></div></div>';
  }

  // Skeleton cards (Figma 03). start = index of the first card, so the ripple keeps its order as cards fill in.
  function skeletons(n, start) {
    var out = '';
    for (var i = 0; i < n; i++) out += '<div class="acu-skeleton" style="--i:' + ((start || 0) + i) + '" aria-hidden="true"></div>';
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
  };
})();
