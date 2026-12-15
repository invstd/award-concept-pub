/*
 * award-concept — Garage, Tech Data and report generation (staging /garage, /tech-data,
 * /report-generation). Staging demo behaviour is kept: resume / delete / document download /
 * photos / saving a registration fail the same way, the Garage report shows the demo PDF.
 */
(function () {
  var AC = window.AC; if (!AC) return;
  var D = AC.data, esc = AC.esc, icon = AC.icon, G = D.garage;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  function daysAgo(n, plusMin) { var d = new Date(Date.now() - n * 864e5); d.setMinutes(d.getMinutes() + (plusMin || 0)); return d; }
  function dm(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function hm(d) { return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  // Dialogs on the uplift Garage draw their actions with the uplift buttons (AC.dialog uplift flag); words stay staging's
  var UPLIFT_DIALOGS = !!document.querySelector('[data-acu-garage]');
  function errorDialog(title, message, iconName, label) {
    return AC.dialog({ icon: iconName || 'error', title: title, body: '<p class="ac-body-m">' + esc(message) + '</p>',
      actions: [{ id: 'ok', label: label || 'OK', variant: 'filled' }], endActions: true, uplift: UPLIFT_DIALOGS });
  }
  function notInDemo() { return errorDialog('Not available in demo mode', 'Endpoint not implemented yet. See log for details.', 'warning'); }

  /* ======================= Garage ======================= */
  var garage = document.querySelector('[data-ac-garage]');
  if (garage) {
    // Uplift page (/garage-uplift, data-acu-garage): same state and behaviour, uplift layout and components (D-01)
    var UP = garage.hasAttribute('data-acu-garage') && !!window.ACU, ACU = window.ACU;
    var GARAGE_URL = AC.base + (UP ? 'garage-uplift/' : 'garage/');
    var params = new URLSearchParams(location.search);
    var sel = Math.min(+params.get('v') || 0, G.vehicles.length - 1);
    // staging /garage/:vin — on < 840px the list and a vehicle's history are separate screens
    var onVehicle = params.has('v');
    var narrowMq = window.matchMedia('(max-width: 839px)');
    var xlMq = window.matchMedia('(min-width: 1600px)');
    var wideMq = window.matchMedia('(min-width: 1200px)'); // uplift: Vehicle details column vs Details tab
    var tab = params.get('tab') || 'sessions';
    var open = { 0: true };
    var docFilter = 'All'; // uplift document filter: All | Reports (Photos shows staging's Oops)
    var q = '';
    var vehicles = G.vehicles.map(function (v, i) {
      var masked = v.vin ? '***' + v.vin.slice(-4) : null;
      var date = daysAgo(v.daysAgo);
      // uplift: one vehicle, one set of facts in the list, the history title and the details table. The mirror keeps
      // staging's demo, where the first session opens the demo BMW's details under an Audi list item.
      var plate = v.vrm || masked || 'Vehicle ID missing';
      return Object.assign({}, v, {
        index: i, date: date,
        subtitle: (UP ? plate : v.vin ? (v.vrm || masked) : 'Vehicle ID missing') + ' · ' + v.engine,
        when: v.daysAgo === 1 ? 'Yesterday' : dm(date),
        group: v.daysAgo === 0 ? 'Today' : v.daysAgo === 1 ? 'Yesterday' : v.daysAgo <= 7 ? 'This Week' : 'Older',
        detailTitle: i === 0 && !UP ? G.firstDetail.title : v.title,
        meta: UP ? [plate, v.engine] : i === 0 ? G.firstDetail.meta : [v.vrm, v.engine].filter(Boolean),
        fuel: /TDI|Diesel/.test(v.engine) ? 'Diesel' : 'Petrol',
      });
    });
    function setUrl() {
      if (frozen) return; // Canvas frames keep their ?state=
      var p = new URLSearchParams(); if (onVehicle || sel) p.set('v', sel); if (tab !== 'sessions') p.set('tab', tab);
      history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
    }
    function renderList() {
      if (UP) { upList(); return; }
      var list = vehicles.filter(function (v) { return !q || (v.title + ' ' + v.subtitle).toLowerCase().indexOf(q) !== -1; });
      var groups = ['Today', 'Yesterday', 'This Week', 'Older'];
      garage.querySelector('[data-garage-list]').innerHTML = groups.map(function (g) {
        var items = list.filter(function (v) { return v.group === g; });
        if (!items.length) return '';
        return '<section><h2 class="ac-section-title mb-3">' + g + '</h2><div class="flex flex-col gap-3">' + items.map(function (v) {
          var on = v.index === sel && (onVehicle || !narrowMq.matches); // the phone list has no selection
          return '<button type="button" class="ac-session-card' + (on ? ' is-selected' : '') + '" data-garage-vehicle="' + v.index + '">' +
            '<img src="' + AC.assets + 'images/award-concept/vehicle-silhouette.svg" alt="" width="40" height="40" class="rounded-[6px] flex-none">' +
            '<span class="flex flex-col gap-1 min-w-0 flex-1 text-left"><span class="ac-label-l truncate">' + esc(v.title) + '</span><span class="ac-body-s ac-text-subtle truncate">' + esc(v.subtitle) + '</span></span>' +
            '<span class="ac-body-s ac-text-subtle flex-none">' + esc(v.when) + '</span></button>';
        }).join('') + '</div></section>';
      }).join('') || '<p class="ac-body-m ac-text-subtle">No vehicles yet</p>';
    }
    function sessionCard(v) {
      var created = v.date, last = new Date(created.getTime() + 18 * 6e4), isOpen = !!open[v.index];
      var events = G.events.map(function (e) {
        var t = new Date(created.getTime() + e.offset * 6e4);
        return '<li class="ac-gh-event"><time class="ac-body-m ac-text-subtle">' + hm(t) + '</time>' +
          '<span class="ac-gh-event__desc"><span style="color:var(--ac-icon-brand)">' + icon(e.icon) + '</span><span class="ac-label-m truncate">' + esc(e.name) + '</span></span>' +
          '<span class="ac-body-m" style="color:var(--ac-text-success)">Finished</span></li>';
      }).join('');
      return '<article class="ac-gh-session">' +
        '<button type="button" class="ac-gh-session__summary" data-garage-toggle>' +
          '<span class="flex flex-col gap-[var(--ac-space-2xs)] flex-1 min-w-0"><span class="ac-label-l">Session #1</span>' +
          '<span class="ac-body-s ac-text-subtle truncate"><span style="font-weight:500">Last activity:</span> ' + dm(last) + ', ' + hm(last) + ' · 5 activities</span></span>' +
          '<span style="color:var(--ac-icon-default);transform:rotate(' + (isOpen ? 180 : 0) + 'deg)">' + icon('chevron-down', 'w-6 h-6') + '</span></button>' +
        (isOpen ? '<div class="ac-gh-session__details">' +
          '<p class="ac-body-m ac-text-subtle ac-gh-session__facts"><span>Created: <span class="ac-label-m" style="color:var(--ac-text-default)">' + dm(created) + '</span></span><span>Last worked by: <span class="ac-label-m" style="color:var(--ac-text-default)">' + esc(G.technician) + '</span></span></p>' +
          '<section class="ac-gh-session__events"><span class="ac-label-s uppercase inline-flex px-[var(--ac-space-xs)] py-[var(--ac-space-2xs)] rounded-[6px] ac-text-subtle" style="background:var(--ac-elevation-sunken)">' + dm(created) + '</span><ul class="self-stretch">' + events + '</ul></section>' +
          '<div class="ac-gh-session__actions"><button type="button" class="ac-icon-btn ac-icon-btn--square" style="border:1px solid var(--ac-border-default)" aria-label="Delete session" data-garage-delete>' + icon('trash') + '</button>' +
          '<span class="flex gap-3 flex-1 justify-end min-w-0"><a class="ac-btn" href="' + AC.base + 'report-generation/?session=' + encodeURIComponent(v.id) + '&v=' + v.index + '">' + icon('reports') + 'Report</a>' +
          '<button type="button" class="ac-btn ac-btn--filled" data-garage-resume>Resume</button></span></div>' +
        '</div>' : '') + '</article>';
    }
    function documentsTab(v) {
      if (!v.vin) return '<p class="ac-body-m ac-text-subtle">Reports cannot be loaded because this vehicle has no VIN.</p>';
      var chip = function (label, n, on) {
        return '<button type="button" class="ac-doc-filter' + (on ? ' is-selected' : '') + '" data-doc-filter="' + label + '">' + label + '<span class="ac-badge' + (on ? '' : ' ac-badge--light') + '">' + n + '</span></button>';
      };
      return '<div class="flex mb-5">' + chip('All', 3, true) + chip('Reports', 3) + chip('Photos', 0) + '</div>' +
        '<div class="grid gap-3">' + G.documents.map(function (d) {
          return '<button type="button" class="ac-doc-item" data-garage-doc><span class="ac-doc-item__preview"><span class="ac-chip ac-chip--small ac-chip--muted absolute top-2 left-2" style="color:var(--ac-icon-subtle)">Report</span>' + icon('contract', 'w-6 h-6') + '</span>' +
            '<span class="flex flex-col gap-2 p-3 text-left"><span class="ac-label-m uppercase">' + esc(d.name) + '</span><span class="ac-body-s ac-text-subtle">' + esc(d.date) + '</span></span></button>';
        }).join('') + '</div>';
    }
    // Vehicle details (staging app-vehicle-information): heading, illustration, then plain lists
    // (no dividers, 48px rows, label left / value right); Registration number is a clickable row.
    function infoPane(v, permanent) {
      var first = v.index === 0, last = new Date(v.date.getTime() + 18 * 6e4);
      var row = function (k, val) { return '<div class="ac-vinfo__row"><span class="ac-vinfo__key">' + k + '</span><span class="ac-vinfo__val">' + val + '</span></div>'; };
      var vrm = first ? G.firstDetail.meta[0] : (v.vrm || '');
      return '<div class="ac-vinfo">' +
        '<div class="ac-vinfo__head"><h1 class="ac-vinfo__title">Vehicle details</h1>' +
          (permanent ? '' : '<button type="button" class="ac-icon-btn" style="background:transparent" aria-label="Close vehicle details" data-garage-close-info>' + icon('close') + '</button>') + '</div>' +
        '<div class="ac-vinfo__image"><div class="ac-car-static w-[300px] max-w-full" data-info-car></div></div>' +
        '<div class="ac-vinfo__sections"><section>' +
          (v.vin ? '<div class="ac-vinfo__row ac-vinfo__row--vin"><span class="ac-vinfo__key">VIN</span><span class="ac-vinfo__val"><button type="button" class="ac-icon-btn" style="background:transparent" aria-label="Copy VIN" data-copy-vin>' + icon('content_copy') + '</button>' + esc(v.vin) + '</span></div>' : '') +
          '<button type="button" class="ac-vinfo__row ac-vinfo__row--click" data-edit-vrm><span class="ac-vinfo__key">Registration number</span><span class="ac-vinfo__val">' + esc(vrm) + '</span></button>' +
          row('Mileage (last read)', '101010') + '</section><section>' +
          row('Brand', esc(first ? 'BMW (Demo)' : v.make)) + row('Model', esc(v.model)) + row('Year model', esc(first ? 2020 : v.year)) +
          row('Fuel type', esc(first ? 'Petrol' : v.fuel)) + row('Engine', esc(first ? 'B58B30M0' : v.engine)) + '</section><section>' +
          row('Last seen', last.getDate() + ' ' + MONTHS[last.getMonth()] + ' ' + last.getFullYear() + ' - ' + hm(last)) + row('Last worked by', esc(G.technician)) +
        '</section></div></div>';
    }
    function renderInfo(box, v, permanent) {
      box.innerHTML = infoPane(v, permanent);
      var car = document.querySelector('#ac-car-src');
      box.querySelector('[data-info-car]').innerHTML = car ? car.innerHTML : '';
    }
    function renderDetail() {
      if (UP) { upDetail(); return; }
      var v = vehicles[sel], box = garage.querySelector('[data-garage-detail]');
      var xl = xlMq.matches;
      if (xl) renderInfo(garage.querySelector('[data-garage-info]'), v, true);
      if (tab === 'info' && !xl) { renderInfo(box, v, false); return; }
      var lastRead = new Date(v.date.getTime() + 16 * 6e4);
      box.innerHTML = '<div class="ac-gh"><div class="ac-gh__content">' +
        '<div class="ac-gh__grid">' +
          '<div class="ac-gh__col">' +
            '<div class="ac-gh__heading"><h1 class="ac-title-l">' + esc(v.detailTitle) + '</h1>' +
              '<div class="flex items-center gap-3 mt-[var(--ac-space-2xs)]"><p class="ac-body-s ac-text-subtle flex flex-wrap gap-[var(--ac-space-xs)]">' + v.meta.map(esc).join(' <span>·</span> ') + '</p>' +
              (v.vin ? '<button type="button" class="ac-btn ac-btn--text" style="height:32px;font-size:14px;padding:0 16px;gap:4px" data-garage-edit>' + icon('edit') + 'Edit</button>' : '') + '</div></div>' +
            '<div class="ac-segmented ac-segmented--fill ac-segmented--caps ac-gh__tabs">' + ['sessions', 'documents'].map(function (t) {
              return '<button type="button" class="ac-segmented__opt' + (tab === t ? ' is-selected' : '') + '" data-garage-tab="' + t + '">' + t + '</button>';
            }).join('') + '</div></div>' +
          '<div class="ac-gh__col"><button type="button" class="ac-btn ac-btn--filled ac-btn--block ac-gh__new" data-garage-new>Start new session</button>' +
            '<div class="ac-gh__stats"><span class="flex items-center gap-[var(--ac-space-medium)] min-w-0"><span class="w-6 h-6 flex-none rounded-full flex items-center justify-center" style="background:var(--ac-bg-selected);color:var(--ac-icon-subtle)">' + icon('road', 'w-4 h-4') + '</span>' +
              '<span class="flex flex-col min-w-0"><strong class="ac-title-l" style="font-size:16px">' + esc(G.mileage) + '</strong><span class="ac-body-s" style="color:var(--ac-text-subtlest)">Last read ' + dm(lastRead) + ' · ' + hm(lastRead) + '</span></span></span>' +
              '<span class="ac-gh__change"><strong class="ac-title-l" style="font-size:16px;color:var(--ac-icon-brand)">— km</strong><span class="ac-body-s" style="color:var(--ac-text-subtlest)">since last visit</span></span></div></div>' +
        '</div><div class="ac-gh__body">' + (tab === 'documents' ? documentsTab(v) : sessionCard(v)) + '</div></div></div>';
    }
    /* ---------- Uplift renderers (C-09, C-22 – C-25) ---------- */
    var GROUP_LABEL = { 'This Week': 'This week' };
    var sentence = function (t) { return t.charAt(0) + t.slice(1).toLowerCase(); };
    function upList() {
      var list = vehicles.filter(function (v) { return !q || (v.title + ' ' + v.subtitle).toLowerCase().indexOf(q) !== -1; });
      garage.querySelector('[data-garage-list]').innerHTML = ['Today', 'Yesterday', 'This Week', 'Older'].map(function (g) {
        var items = list.filter(function (v) { return v.group === g; });
        if (!items.length) return '';
        return '<section class="acu-garage__group">' + ACU.title(GROUP_LABEL[g] || g, 'acu-title--s') + '<div class="acu-garage__items">' + items.map(function (v) {
          // Today / Yesterday: the group title is the date, so the item doesn't repeat it
          return ACU.vehicleItem({ title: v.title, subtitle: v.subtitle, when: g === 'Today' || g === 'Yesterday' ? '' : v.when, selected: v.index === sel && (onVehicle || !narrowMq.matches),
            attrs: 'data-garage-vehicle="' + v.index + '"' });
        }).join('') + '</div></section>';
      }).join('') || (q
        ? ACU.empty({ icon: 'search', title: 'No matching vehicles', text: 'Check the spelling or search by plate.', cls: 'acu-garage__empty' })
        : ACU.empty({ icon: 'garage', title: 'No vehicles yet', text: 'Vehicles appear here after their first session.', cls: 'acu-garage__empty' }));
    }
    function upSessions(v) {
      var created = v.date, last = new Date(created.getTime() + 18 * 6e4);
      return ACU.sessionCard({
        title: 'Session #1', open: !!open[v.index], attrs: 'data-garage-toggle',
        summary: '<strong>Last activity:</strong> ' + dm(last) + ', ' + hm(last) + ' · ' + G.events.length + ' activities',
        facts: [['Created:', dm(created)], ['Last worked by:', G.technician]], date: dm(created),
        events: G.events.map(function (e) { return { time: hm(new Date(created.getTime() + e.offset * 6e4)), icon: e.icon, name: e.name, status: 'Finished' }; }),
        actions: ACU.btn({ label: 'Delete session', icon: 'trash', iconOnly: true, cls: 'acu-btn--icon', attrs: 'data-garage-delete' }) +
          '<span class="acu-session-card__end">' +
          // Generate report turns icon only below 1200px and in a card narrower than one row needs (CSS, C-23)
          ACU.btn({ label: 'Generate report', icon: 'reports', cls: 'acu-session-card__report', attrs: 'aria-label="Generate report"', href: AC.base + 'report-generation/?session=' + encodeURIComponent(v.id) + '&v=' + v.index }) +
          ACU.btn({ label: 'Resume session', variant: 'filled', attrs: 'data-garage-resume' }) + '</span>',
      });
    }
    function upDocuments(v) {
      if (!v.vin) return ACU.banner('Reports cannot be loaded because this vehicle has no VIN.', 'warning-outline', 'acu-banner--warning'); // something stops the task: warning
      return '<div class="acu-garage__filters">' + [['All', 3], ['Reports', 3], ['Photos', 0]].map(function (c) {
        return ACU.chip({ label: c[0], count: c[1], selected: c[0] === docFilter, disabled: c[0] === 'Photos', attrs: 'data-doc-filter="' + c[0] + '"' });
      }).join('') + '</div><div class="acu-garage__docs">' + G.documents.map(function (d) {
        return ACU.docCard({ kind: 'Report', name: sentence(d.name), date: d.date, attrs: 'data-garage-doc' });
      }).join('') + '</div>';
    }
    // Staging's mileage reading: read 16 min after the session start, no earlier visit to compare with in the demo
    function upMileage(v) {
      var read = new Date(v.date.getTime() + 16 * 6e4);
      return ACU.mileage({ value: G.mileage, read: dm(read) + ' · ' + hm(read), change: '— km' });
    }
    // Vehicle card at rest (C-09) and the vehicle's details as a table (C-25)
    function upCard(v) {
      var last = new Date(v.date.getTime() + 18 * 6e4), dir = AC.assets + 'images/award-concept/car/';
      return ACU.vehicleCard({
        status: upMileage(v), lastSeen: dm(last) + ', ' + hm(last),
        // for now every vehicle shows the one car render we have (the demo BMW), in both themes
        car: { dark: dir + 'bmw-3-series-2019-dark.webp', light: dir + 'bmw-3-series-2019-light.webp', alt: v.detailTitle },
      });
    }
    function upTable(v) {
      var last = new Date(v.date.getTime() + 18 * 6e4), vrm = v.vrm || '';
      var rows = [[], [], []];
      if (v.vin) rows[0].push({ label: 'VIN', value: esc(v.vin), action: 'copy', attrs: 'data-copy-vin' });
      rows[0].push({ label: 'Registration number', value: esc(vrm || '–'), action: 'edit', attrs: 'data-edit-vrm' }, { label: 'Mileage (last read)', value: '101010' });
      rows[1] = [['Brand', v.make], ['Model', v.model], ['Year model', v.year], ['Fuel type', v.fuel], ['Engine', v.engine]]
        .map(function (r) { return { label: r[0], value: esc(r[1]) }; });
      rows[2] = [{ label: 'Last seen', value: last.getDate() + ' ' + MONTHS[last.getMonth()] + ' ' + last.getFullYear() + ' - ' + hm(last) }, { label: 'Last worked by', value: esc(G.technician) }];
      return ACU.detailList(rows);
    }
    /* Work pane.
     * ≥ 1200: history column (Sessions | Documents) beside the fixed Vehicle details column (card + table).
     * < 1200: one scrolling column: the vehicle card, then Sessions | Documents | Details (the table). */
    function upDetail() {
      var v = vehicles[sel], wide = wideMq.matches;
      var t = tab === 'documents' ? 'documents' : tab === 'info' && !wide ? 'info' : 'sessions';
      var tabs = [{ label: 'Sessions', id: 'sessions' }, { label: 'Documents', id: 'documents' }].concat(wide ? [] : [{ label: 'Details', id: 'info' }])
        .map(function (x) { return { label: x.label, selected: t === x.id, attrs: 'data-garage-tab="' + x.id + '"' }; });
      var body = t === 'documents' ? upDocuments(v) : t === 'info' ? upTable(v) : upSessions(v);
      var head = '<div class="acu-garage__head"><div class="acu-garage__heading"><h2 class="acu-title acu-garage__name">' + esc(v.detailTitle) + '</h2>' +
        '<p class="acu-garage__meta">' + v.meta.map(esc).join(' · ') + '</p></div></div>';
      garage.querySelector('[data-garage-detail]').innerHTML = '<div class="acu-panels acu-garage__panels">' +
        (wide
          ? '<div class="acu-col acu-garage__history">' + head + ACU.tabs(tabs, { fill: true }) + '<div class="acu-col__scroll">' + body + '</div></div>' +
            '<div class="acu-col acu-garage__vehicle"><div class="acu-col__head">' + ACU.title('Vehicle details') + '</div>' +
              '<div class="acu-col__scroll">' + upCard(v) + upTable(v) + '</div></div>'
          : '<div class="acu-col acu-garage__history">' + head +
              '<div class="acu-col__scroll acu-garage__stack">' + upCard(v) + ACU.tabs(tabs, { fill: true }) + '<div class="acu-garage__tab-body">' + body + '</div></div></div>') +
        '</div>' +
        '<div class="acu-action-bar acu-garage__bar">' + ACU.btn({ label: 'Start new session', variant: 'filled', cls: 'acu-btn--primary', attrs: 'data-garage-new' }) + '</div>';
    }

    // < 840px on a vehicle: app bar = back to the list, vehicle title + details, EDIT (staging garage subroute)
    var appbar = document.querySelector('.ac-appbar'), appbarHtml = appbar ? appbar.innerHTML : '', appbarCls = appbar ? appbar.className : '';
    function syncShell() {
      var narrow = narrowMq.matches, detailOnly = narrow && onVehicle;
      garage.classList.toggle('is-on-vehicle', onVehicle);
      // uplift keeps the tab bar on the vehicle screen (C-03); the mirror hides it, as staging does
      var bn = document.querySelector('.ac-bottom-nav'); if (bn) bn.hidden = detailOnly && !UP;
      if (!appbar) return;
      if (detailOnly) {
        var v = vehicles[sel];
        appbar.className = 'ac-appbar' + (UP ? ' ac-appbar--uplift' : '');
        appbar.innerHTML = '<div>' + (UP
            // uplift: the library's icon-only button (C-05), size M
            ? ACU.btn({ label: 'Back', icon: 'arrow-back', iconOnly: true, href: GARAGE_URL, cls: 'acu-btn--icon', attrs: 'data-garage-back' })
            : '<a class="ac-icon-btn" href="' + GARAGE_URL + '" aria-label="Back" data-garage-back>' + icon('arrow-back', 'w-5 h-5') + '</a>') + '</div>' +
          '<div class="ac-appbar__center"><span class="ac-appbar__title">' + esc(v.detailTitle) + '</span><span class="ac-appbar__subtitle ac-body-s">' + v.meta.map(esc).join(' · ') + '</span></div>' +
          '<div class="ac-appbar__right">' + (UP
            ? '' // uplift: Details is a tab under the vehicle card (D-09)
            : (v.vin ? '<button type="button" class="ac-btn ac-btn--text" style="padding:0 8px;margin-right:-8px" data-garage-edit>Edit</button>' : '')) + '</div>';
      } else if (appbar.className !== appbarCls) {
        appbar.className = appbarCls; appbar.innerHTML = appbarHtml;
      }
    }
    function render() { renderList(); renderDetail(); syncShell(); setUrl(); }
    if (appbar) appbar.addEventListener('click', function (e) {
      if (e.target.closest('[data-garage-edit]')) { tab = 'info'; render(); }
      else if (e.target.closest('[data-garage-back]') && tab === 'info' && !UP) { e.preventDefault(); tab = 'sessions'; render(); }
    });
    narrowMq.addEventListener('change', render); xlMq.addEventListener('change', render); if (UP) wideMq.addEventListener('change', render);
    window.addEventListener('popstate', function () {
      var p = new URLSearchParams(location.search);
      onVehicle = p.has('v'); sel = Math.min(+p.get('v') || 0, G.vehicles.length - 1); tab = p.get('tab') || 'sessions'; render();
    });
    function editVrm(value, failed) {
      var v = vehicles[sel], current = v.index === 0 && !UP ? G.firstDetail.meta[0] : (v.vrm || '');
      value = value == null ? current : value;
      var body = (UP ? ACU.field({ label: 'VRM', value: value, error: 'Enter a valid registration number.', attrs: 'data-vrm-input' })
        : '<label class="flex flex-col gap-2"><span class="ac-body-s">VRM</span><span class="relative"><input class="ac-input" value="' + esc(value) + '" data-vrm-input autocomplete="off">' +
        '<span class="ac-login__err-icon hidden" data-vrm-err-icon>' + icon('error', 'w-5 h-5') + '</span></span><span class="ac-body-s hidden" style="color:var(--ac-text-danger)" data-vrm-err>Enter a valid registration number.</span></label>') +
        (failed ? '<div class="flex items-center gap-3 p-3 rounded-[6px] ac-body-s" style="background:var(--ac-bg-danger)"><span style="color:var(--ac-icon-danger)">' + icon('error') + '</span>The registration number could not be saved. Please try again.</div>' : '');
      var p = AC.dialog({ title: 'Edit registration number', body: body, wide: !!failed, uplift: UP,
        actions: [{ id: 'cancel', label: 'Cancel', variant: 'outlined' }, { id: 'save', label: 'Save & close', variant: 'filled' }], endActions: true });
      var ov = document.getElementById('ac-overlay');
      if (!failed) ov.querySelector('.ac-dialog').style.maxWidth = '366px';
      var inp = ov.querySelector('[data-vrm-input]'), save = ov.querySelector('[data-ac-action="save"]');
      inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
      // Staging accepts plates like ABC123 / ABC12A; anything else is invalid.
      var valid = function (s) { return /^[A-Z]{3}\d{2}[A-Z\d]$/.test(s); };
      function sync(touched) {
        var s = inp.value.trim().toUpperCase(), bad = touched && s && !valid(s);
        if (UP) {
          if (bad) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
          ov.querySelector('.acu-field__error').hidden = !bad;
        } else {
          inp.classList.toggle('ac-input--danger', !!bad);
          ov.querySelector('[data-vrm-err]').classList.toggle('hidden', !bad);
          ov.querySelector('[data-vrm-err-icon]').classList.toggle('hidden', !bad);
        }
        save.disabled = !s || !valid(s) || (s === current && !failed);
      }
      inp.addEventListener('input', function () { inp.value = inp.value.toUpperCase(); sync(true); });
      sync(false);
      p.then(function (a) {
        if (a !== 'save') return;
        var val = inp.value.trim().toUpperCase();
        notInDemo().then(function () { editVrm(val, true); });
      });
      // Clicking a disabled Save shows the validation message (staging marks the field on attempt).
      save.parentNode.addEventListener('click', function (e) { if (e.target === save && save.disabled) sync(true); }, true);
    }

    garage.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-garage-vehicle]'))) {
        sel = +t.getAttribute('data-garage-vehicle'); tab = 'sessions'; docFilter = 'All'; open = {}; if (sel === 0) open[0] = true;
        if (narrowMq.matches && !onVehicle) history.pushState(null, '', location.pathname + '?v=' + sel);
        onVehicle = true; render(); return;
      }
      if ((t = e.target.closest('[data-garage-tab]'))) { tab = t.getAttribute('data-garage-tab'); render(); return; }
      if (e.target.closest('[data-garage-toggle]')) { open[sel] = !open[sel]; renderDetail(); return; }
      if (e.target.closest('[data-garage-edit]')) { tab = 'info'; render(); return; }
      if (e.target.closest('[data-garage-close-info]')) { tab = 'sessions'; render(); return; }
      if (e.target.closest('[data-edit-vrm]')) { editVrm(); return; }
      if (e.target.closest('[data-copy-vin]')) { try { navigator.clipboard.writeText(vehicles[sel].vin); } catch (err) {} AC.snackbar('VIN copied'); return; }
      if (e.target.closest('[data-garage-resume]')) { errorDialog('Unable to resume session', 'The session could not be loaded. Please try again.'); return; }
      if (e.target.closest('[data-garage-delete]')) {
        AC.dialog({ icon: 'error', title: 'Delete session?', body: '<p class="ac-body-m">This session will be removed from the vehicle history.</p>',
          // uplift: Delete destroys data, so it confirms with filled danger (C-05)
          actions: [{ id: 'cancel', label: 'Cancel', variant: 'text' }, { id: 'delete', label: 'Delete', variant: UP ? 'danger-filled' : 'filled', icon: 'trash' }], uplift: UP })
          .then(function (a) { if (a === 'delete') notInDemo(); });
        return;
      }
      if (e.target.closest('[data-garage-doc]')) { errorDialog('Report download failed', 'We could not download this report. Please check your connection and try again.', 'error', 'Close'); return; }
      if ((t = e.target.closest('[data-doc-filter]'))) {
        var f = t.getAttribute('data-doc-filter');
        if (f === 'Photos') { AC.oops({ uplift: UP }); return; } // mirror only: uplift draws Photos disabled for now
        if (UP && f !== docFilter) { docFilter = f; renderDetail(); } // every demo document is a report, so both show the same list
        return;
      }
      if (e.target.closest('[data-garage-new]')) {
        var v = vehicles[sel];
        AC.startSession({ source: 'garage', title: v.title, secondary: v.vin ? (v.vrm || '***' + v.vin.slice(-4)) : v.vrm, bothEngines: true });
        location.href = AC.diagUrl('system-scan/');
      }
    });
    garage.querySelector('[data-garage-search]').addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); renderList(); });

    /* ---------- Frozen states for the Studio Canvas (uplift only) ----------
     * Inside the Canvas (AC.embedded), ?state= opens the page in one Garage state so the board can show
     * them side by side (studio.config.json → canvas.axes.garage). On phones "garage" is the list and
     * every other state is the vehicle screen.
     *   garage | documents | no-vin | details | edit-error | delete
     */
    var frozen = UP && AC.embedded ? new URLSearchParams(location.search).get('state') : null;
    if (frozen && frozen !== 'garage') {
      onVehicle = true;
      if (frozen === 'documents') tab = 'documents';
      if (frozen === 'no-vin') { sel = 1; tab = 'documents'; }
      if (frozen === 'details') tab = 'info';
    }
    render();
    if (frozen === 'edit-error') {
      editVrm('AB1');
      var bad = document.querySelector('#ac-overlay [data-vrm-input]');
      if (bad) bad.dispatchEvent(new Event('input')); // shows the message, as after typing
    }
    if (frozen === 'delete') { var del = garage.querySelector('[data-garage-delete]'); if (del) del.click(); }
  }

  /* ======================= Tech Data ======================= */
  var td = document.querySelector('[data-ac-techdata]');
  if (td) {
    if (AC.state.noVehicle) { td.querySelector('[data-td-none]').classList.remove('hidden'); }
    else notInDemo().then(function () { td.querySelector('[data-td-error]').classList.remove('hidden'); });
  }

  /* ======================= Report generation ======================= */
  var rep = document.querySelector('[data-ac-report]');
  if (rep) {
    var rp = new URLSearchParams(location.search);
    var session = rp.get('session'), R = D.report;
    var back = document.querySelector('[data-ac-back]');
    if (back && session) back.setAttribute('href', AC.garageUrl(rp.get('v') ? '?v=' + rp.get('v') : ''));
    if (back) back.addEventListener('click', function (e) { if (history.length > 1) { e.preventDefault(); history.back(); } });
    var today = new Date();
    rep.querySelector('input[type="date"]').value = today.getFullYear() + '-' + p2(today.getMonth() + 1) + '-' + p2(today.getDate());
    var vf = rep.querySelectorAll('[data-report-vehicle-fields] input');
    var vals = session ? [R.vehicle.vin, R.vehicle.model, R.vehicle.brand, R.vehicle.year, R.vehicle.registration, ''] : [D.vehicle.vin, '', '', '', '', ''];
    vf.forEach(function (inp, i) { inp.value = vals[i]; });
    var events = session ? R.events : [{ name: 'System Scan', result: 'FINISHED', checked: true, noTime: true }];
    var nowT = hm(today);
    rep.querySelector('[data-report-event-list]').innerHTML = events.map(function (ev, i) {
      return '<div class="grid grid-cols-[1fr_auto_auto] items-center gap-3 min-h-[48px]' + (i ? ' ac-divider-top' : '') + '">' +
        '<label class="flex items-center gap-2' + (ev.disabled ? ' opacity-40' : '') + '"><input type="checkbox" class="ac-checkbox ac-checkbox--brand" data-report-event' + (ev.checked ? ' checked' : '') + (ev.disabled ? ' disabled' : '') + '><span class="ac-label-m">' + esc(ev.name) + '</span></label>' +
        '<span class="ac-event-result' + (ev.warning ? ' is-warning' : '') + '">' + esc(ev.result) + '</span>' +
        '<time class="ac-body-m" style="color:var(--ac-text-subtlest)">' + (ev.disabled || ev.noTime ? '--:--' : nowT) + '</time></div>';
    }).join('');
    function count() { rep.querySelector('[data-report-count]').textContent = rep.querySelectorAll('[data-report-event]:checked').length; }
    count();
    var pages = rep.querySelector('[data-report-pages]'), empty = rep.querySelector('[data-report-empty]');
    var zoomSel = rep.querySelector('[data-zoom-select]'), ZOOMS = [50, 75, 100, 125, 150, 200];
    function applyZoom() { pages.style.setProperty('--ac-report-w', Math.round(595 * (+zoomSel.value) / 100) + 'px'); }
    function showPages() { empty.classList.add('hidden'); pages.classList.remove('hidden'); pages.classList.add('flex'); applyZoom(); }
    if (session) showPages();
    else errorDialog('Report generation failed', 'A valid session_id is required', 'error', 'Close');
    // < 840px: the preview is its own screen (staging /report-generation/:id/preview)
    var appTitle = document.querySelector('[data-ac-appbar-title]');
    function syncPreview() {
      var on = new URLSearchParams(location.search).has('preview');
      rep.classList.toggle('is-preview', on);
      if (appTitle) appTitle.textContent = on && window.matchMedia('(max-width: 839px)').matches ? 'Report preview' : 'Generate report';
    }
    syncPreview();
    window.addEventListener('popstate', syncPreview);
    window.matchMedia('(max-width: 839px)').addEventListener('change', syncPreview);

    rep.addEventListener('change', function (e) { if (e.target.matches('[data-report-event]')) count(); if (e.target === zoomSel) applyZoom(); });
    rep.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-zoom]'))) {
        var i = ZOOMS.indexOf(+zoomSel.value) + (+t.getAttribute('data-zoom'));
        zoomSel.value = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i))]; applyZoom(); return;
      }
      if (e.target.closest('[data-report-open-preview]')) {
        var u = new URLSearchParams(location.search); u.set('preview', '1');
        history.pushState(null, '', '?' + u.toString()); syncPreview(); return;
      }
      if (e.target.closest('[data-report-update]')) {
        if (!session) { errorDialog('Report generation failed', 'A valid session_id is required', 'error', 'Close'); return; }
        pages.style.opacity = '.35'; setTimeout(function () { pages.style.opacity = ''; }, 700); return;
      }
      if (e.target.closest('[data-report-save]')) {
        var toast = document.createElement('div');
        toast.className = 'ac-report-toast';
        toast.innerHTML = '<span class="ac-body-m">Report saved.</span><button type="button" aria-label="Close">' + icon('close', 'w-4 h-4') + '</button>';
        rep.querySelector('[data-report-preview]').parentNode.appendChild(toast);
        toast.querySelector('button').onclick = function () { toast.remove(); };
        setTimeout(function () { toast.remove(); }, 4000);
        return;
      }
      if (e.target.closest('[data-report-share]')) {
        errorDialog('Report download failed', 'We could not download your report. Please try again.', 'error', 'Close').then(function () { AC.oops(); });
        return;
      }
      if ((t = e.target.closest('[data-note-cmd]'))) { e.preventDefault(); document.execCommand(t.getAttribute('data-note-cmd')); }
    });
    rep.querySelector('[data-report-image-input]').addEventListener('change', function (e) {
      var wrap = rep.querySelector('[data-report-images]');
      [].forEach.call(e.target.files, function (f) {
        var img = document.createElement('img');
        img.className = 'ac-image-thumb'; img.alt = f.name; img.src = URL.createObjectURL(f);
        wrap.insertBefore(img, wrap.lastElementChild);
      });
      e.target.value = '';
    });
  }
})();
