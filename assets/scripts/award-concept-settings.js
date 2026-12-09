/*
 * award-concept Settings (staging /settings/*, demo mode).
 * Demo mode toggle, Log out, Help, VCI certificate dialogs, profile "Oops", Language and
 * Appearance choices. Choices are kept in the shared demo state (AC.state.language / .appearance).
 */
(function () {
  var AC = window.AC;
  if (!AC) return;
  var S = AC.data.settings || {};

  /* ---------- Language label (menu row + user profile) ---------- */
  function language() { return AC.state.language || 'English'; }
  function paintLanguage() {
    document.querySelectorAll('[data-settings-language-label]').forEach(function (el) { el.textContent = language(); });
  }
  paintLanguage();

  /* ---------- Appearance ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function applyTheme() {
    var pref = AC.state.appearance || 'system';
    var light = pref === 'light' || (pref === 'system' && mq && mq.matches);
    document.documentElement.setAttribute('data-ac-theme', light ? 'light' : 'dark');
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', applyTheme);

  /* ---------- Radio option lists (Language, Appearance) ---------- */
  document.querySelectorAll('[data-settings-options]').forEach(function (list) {
    var key = list.getAttribute('data-settings-options');
    var current = key === 'language' ? language() : (AC.state.appearance || 'system');
    function paint() {
      list.querySelectorAll('.ac-set-option').forEach(function (opt) {
        var input = opt.querySelector('input');
        input.checked = input.value === current;
        opt.classList.toggle('is-selected', input.checked);
      });
    }
    paint();
    list.addEventListener('change', function (e) {
      if (!e.target.matches('input')) return;
      current = e.target.value;
      var patch = {}; patch[key] = current;
      AC.setState(patch);
      paint();
      if (key === 'language') paintLanguage();
      if (key === 'appearance') applyTheme();
    });
  });

  /* ---------- Demo mode toggle ---------- */
  var demo = document.querySelector('[data-settings-demo]');
  if (demo) {
    demo.addEventListener('change', function () {
      demo.checked = true; // stays on until the exit is confirmed
      AC.dialog({
        icon: 'info', title: 'Exit Demo Mode', body: '<p class="ac-body-m">You are about to exit the Demo Mode.</p>',
        actions: [{ id: 'cancel', label: 'Cancel' }, { id: 'exit', label: 'Exit', variant: 'filled' }],
      }).then(function (r) {
        if (r !== 'exit') return;
        AC.resetDemo();
        location.href = AC.base + 'login/';
      });
    });
  }

  /* ---------- Log out ---------- */
  var logout = document.querySelector('[data-settings-logout]');
  if (logout) {
    logout.addEventListener('click', function () {
      AC.dialog({
        title: 'Log Out', body: '<p class="ac-body-m">Are you sure you want to log out?</p>',
        actions: [{ id: 'cancel', label: 'Cancel' }, { id: 'logout', label: 'Log out', variant: 'filled' }],
      }).then(function (r) {
        if (r === 'logout') location.href = AC.base + 'login/';
      });
    });
  }

  /* ---------- Help (external) ---------- */
  var help = document.querySelector('[data-settings-help]');
  if (help) help.addEventListener('click', function () { window.open(S.helpUrl, '_blank', 'noopener'); });

  /* ---------- "Oops" for actions that are not available in demo mode ---------- */
  document.querySelectorAll('[data-settings-oops]').forEach(function (el) {
    el.addEventListener('click', function (e) { e.preventDefault(); AC.oops(); });
  });

  /* ---------- Company: Logo accordion ---------- */
  document.querySelectorAll('[data-settings-accordion]').forEach(function (item) {
    var head = item.querySelector('.ac-acc-head');
    head.addEventListener('click', function () {
      var open = item.classList.toggle('is-open');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* ---------- VCI details: "VCI certificate expiring" on the first visit ---------- */
  var details = document.querySelector('[data-settings-vci-details]');
  if (details) {
    var seen = false;
    try { seen = sessionStorage.getItem('award-concept-cert-warning') === '1'; } catch (e) {}
    if (!seen) {
      try { sessionStorage.setItem('award-concept-cert-warning', '1'); } catch (e) {}
      var until = new Date(details.getAttribute('data-cert-until') + 'T00:00:00');
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var days = Math.max(0, Math.round((until - today) / 86400000));
      AC.dialog({
        icon: 'warning', title: 'VCI certificate expiring',
        body: '<p class="ac-body-m">Your current certificate is about to expire. Renew it to avoid losing access to vehicle diagnostics.</p>' +
          '<p class="ac-body-m" style="color: var(--ac-text-warning)">Expires in ' + days + ' days</p>',
        actions: [{ id: 'cancel', label: 'Cancel' }, { id: 'renew', label: 'Renew certificate' }],
      }).then(function (r) {
        if (r === 'renew') location.href = AC.base + 'settings/vcis/' + S.vci.serial + '/certificate/';
      });
    }
  }

  /* ---------- Certificate: Renew fails in demo mode ---------- */
  var renew = document.querySelector('[data-settings-renew]');
  function certError() {
    AC.dialog({
      icon: 'error', title: 'Certificate Error', body: '<p class="ac-body-m">Not implemented</p>',
      actions: [{ id: 'cancel', label: 'Cancel' }, { id: 'retry', label: 'Retry', variant: 'filled' }],
    }).then(function (r) { if (r === 'retry') certError(); });
  }
  if (renew) renew.addEventListener('click', certError);
})();
