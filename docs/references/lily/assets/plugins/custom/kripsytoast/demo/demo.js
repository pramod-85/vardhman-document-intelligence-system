/* Demo wiring — toastr-style playground. Exercises every KripsyToast API. */
(function () {
  'use strict';

  // ---- Helpers ---------------------------------------------------------
  var $ = function (sel) { return document.querySelector(sel); };
  var logEl = $('#log');
  var codeEl = $('#code');

  var lastToast = null;

  // ---- Theme toggle (data-theme on <html> + localStorage) --------------
  (function initTheme() {
    var root = document.documentElement;
    var toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    var labelEl = toggle.querySelector('.theme-toggle__label');

    var saved = localStorage.getItem('kt-demo-theme');
    if (saved === 'light' || saved === 'dark') {
      root.setAttribute('data-theme', saved);
    }
    syncLabel();

    toggle.addEventListener('click', function () {
      var current = root.getAttribute('data-theme');
      var effective = current || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      var next = effective === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('kt-demo-theme', next); } catch (e) { /* private mode — ignore */ }
      syncLabel();
    });

    function syncLabel() {
      if (!labelEl) return;
      var effective = root.getAttribute('data-theme')
                   || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      labelEl.textContent = effective === 'dark' ? 'Light mode' : 'Dark mode';
    }
  })();

  function log(line) {
    var stamp = new Date().toISOString().slice(11, 19);
    logEl.textContent = stamp + '  ' + line + '\n' + logEl.textContent;
  }

  function readForm() {
    var typeEl = document.querySelector('input[name="type"]:checked');
    var posEl  = document.querySelector('input[name="position"]:checked');
    var opts = {
      closeButton:        $('#closeButton').checked,
      debug:              $('#debug').checked,
      newestOnTop:        $('#newestOnTop').checked,
      progressBar:        $('#progressBar').checked,
      progressBarReverse: $('#progressBarReverse').checked,
      preventDuplicates:  $('#preventDuplicates').checked,
      tapToDismiss:       $('#tapToDismiss').checked,
      closeOnHover:       $('#closeOnHover').checked,
      escapeHtml:         $('#escapeHtml').checked,
      positionClass:      posEl ? posEl.value : 'kt-top-right',
      maxVisible:         clampInt($('#maxVisible').value, 1, 100, 5),
      showDuration:       clampInt($('#showDuration').value, 0, 60000, 300),
      hideDuration:       clampInt($('#hideDuration').value, 0, 60000, 1000),
      timeOut:            clampInt($('#timeOut').value, 0, 600000, 7000),
      extendedTimeOut:    clampInt($('#extendedTimeOut').value, 0, 600000, 2000),
      showEasing:         $('#showEasing').value || 'swing',
      hideEasing:         $('#hideEasing').value || 'linear',
      showMethod:         $('#showMethod').value || 'fadeIn',
      hideMethod:         $('#hideMethod').value || 'fadeOut'
    };

    // Per-toast callbacks wire only if the user enabled "add behavior on
    // toast click" OR "debug" (the latter mirrors every callback to the log).
    var onclickEnabled = $('#onclick').checked;
    var debug = $('#debug').checked;
    if (onclickEnabled || debug) {
      opts.onclick = function () { log('onclick fired'); };
    }
    if (debug) {
      opts.onShown      = function () { log('onShown fired'); };
      opts.onHidden     = function () { log('onHidden fired'); };
      opts.onCloseClick = function () { log('onCloseClick fired'); };
    }

    return {
      type:    typeEl ? typeEl.value : 'success',
      title:   $('#title').value,
      message: $('#message').value,
      options: opts
    };
  }

  function clampInt(value, min, max, fallback) {
    var n = parseInt(value, 10);
    if (isNaN(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  // ---- Code preview ----------------------------------------------------

  function updateCodePreview() {
    var spec = readForm();
    var optSnippet = stringifyOptions(spec.options);
    var titleArg = spec.title ? JSON.stringify(spec.title) : 'null';
    var messageArg = JSON.stringify(spec.message);
    var call =
      'KripsyToast.' + spec.type + '(\n' +
      '  ' + messageArg + ',\n' +
      '  ' + titleArg + ',\n' +
      '  ' + optSnippet + '\n' +
      ');';
    codeEl.textContent = call;
  }

  function stringifyOptions(opts) {
    var keys = Object.keys(opts);
    var lines = keys.map(function (k) {
      var v = opts[k];
      var printed = typeof v === 'function'
        ? 'function () { /* ... */ }'
        : JSON.stringify(v);
      return '    ' + k + ': ' + printed;
    });
    return '{\n' + lines.join(',\n') + '\n  }';
  }

  // ---- Actions ---------------------------------------------------------

  $('#show').addEventListener('click', function () {
    var spec = readForm();
    // Global options are also updated so subsequent calls without overrides
    // reflect the playground state.
    KripsyToast.configure({
      maxVisible:         spec.options.maxVisible,
      newestOnTop:        spec.options.newestOnTop,
      positionClass:      spec.options.positionClass,
      progressBar:        spec.options.progressBar,
      progressBarReverse: spec.options.progressBarReverse,
      escapeHtml:         spec.options.escapeHtml
    });
    lastToast = KripsyToast[spec.type](spec.message, spec.title || null, spec.options);
  });

  $('#clear').addEventListener('click', function () {
    var force = $('#forceClearIgnoreFocus').checked;
    KripsyToast.clear(undefined, { force: force });
  });

  $('#clear-last').addEventListener('click', function () {
    if (lastToast) KripsyToast.clear(lastToast);
  });

  $('#clear-log').addEventListener('click', function () { logEl.textContent = ''; });

  // Any form change refreshes the code preview.
  document.getElementById('playground').addEventListener('input', updateCodePreview);
  document.getElementById('playground').addEventListener('change', updateCodePreview);
  updateCodePreview();

  // ---- Global subscriber (mirrors every lifecycle event) --------------
  KripsyToast.subscribe(function (event) {
    var tail = event.reason ? ' (' + event.reason + ')' : '';
    log(event.state + tail + ' — ' + (event.type || '?'));
  });
})();
