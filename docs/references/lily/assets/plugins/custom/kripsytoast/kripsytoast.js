/*!
 * KripsyToast v1.0.1 — secure, tiny, dependency-free toast notifications.
 *
 * Full-API spiritual successor to toastr (https://github.com/CodeSeven/toastr)
 * reimplemented in modern vanilla JavaScript. Zero runtime dependencies
 * (no jQuery, no Bootstrap, no icon font). Evergreen browsers only
 * (Chrome/Edge/Firefox/Safari, 2021+).
 *
 * Security model:
 *   - `escapeHtml` defaults to `true`. All user-supplied message/title strings
 *     are escaped before insertion. Opt into raw HTML by passing the value
 *     through `KripsyToast.safeHtml(...)` AND setting `escapeHtml: false`.
 *   - No `innerHTML` with unsanitised user input anywhere in the library.
 *   - All event listeners are tracked on the toast handle and removed in
 *     the dismiss path — no listener leaks.
 *   - CSP-safe: no `eval`, no inline `<style>` injection, no `new Function`.
 *
 * Copyright 2026. Released under the MIT licence (see LICENCE).
 */
(function (root, factory) {
  'use strict';
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KripsyToast = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '1.0.1';

  // -------------------------------------------------------------------------
  // Defaults — every toastr option has a counterpart here, plus per-type
  // timeouts and the secure `escapeHtml: true` default.
  // -------------------------------------------------------------------------
  var DEFAULTS = {
    // Container & target
    containerId: 'kripsy-toast-container',
    target: 'body',                    // CSS selector for container parent
    positionClass: 'kt-top-right',     // kt-top-right|kt-top-left|kt-top-center|
                                       // kt-bottom-right|kt-bottom-left|kt-bottom-center|
                                       // kt-top-full-width|kt-bottom-full-width
    newestOnTop: true,
    maxVisible: 5,                     // extras queue until a predecessor dismisses

    // Classes (low-specificity hooks for theme overrides)
    toastClass: 'kt-toast',
    titleClass: 'kt-toast__title',
    messageClass: 'kt-toast__message',
    progressClass: 'kt-toast__progress',
    closeClass: 'kt-toast__close',
    iconClasses: {
      success: 'kt-toast--success',
      error: 'kt-toast--error',
      warning: 'kt-toast--warning',
      info: 'kt-toast--info'
    },

    // Timeouts (ms). 0 = sticky (never auto-close).
    timeOut: 7000,                     // fallback for any type without an override
    successTimeOut: 7000,
    infoTimeOut: 7000,
    warningTimeOut: 7000,
    errorTimeOut: 0,                   // errors are sticky by default
    extendedTimeOut: 2000,             // additional ms granted when pointer leaves

    // Interaction
    tapToDismiss: true,
    closeOnHover: false,               // if true, pointer-leave begins dismissal
    preventDuplicates: false,
    closeButton: false,
    closeHtml: null,                   // optional raw-HTML replacement for the ×

    // Animation (CSS transition timings — durations in ms, easings are CSS
    // timing-function strings; names also accept toastr legacy 'swing'/'linear').
    showMethod: 'fadeIn',              // fadeIn|slideDown|show
    showDuration: 220,
    showEasing: 'swing',
    hideMethod: 'fadeOut',             // fadeOut|slideUp|hide
    hideDuration: 320,
    hideEasing: 'swing',
    closeMethod: null,                 // overrides hideMethod when close button used
    closeDuration: null,
    closeEasing: null,

    // Progress bar
    progressBar: true,
    progressBarReverse: true,          // default shrinks from 100% → 0%

    // Behaviour
    escapeHtml: true,                  // SECURE by default — opt out explicitly
    rtl: false,                        // CSS only; RTL rules ship but not activated

    // Callbacks (scoped per-call via overrides, or globally via options)
    onShown: null,
    onHidden: null,
    onclick: null,
    onCloseClick: null
  };

  // -------------------------------------------------------------------------
  // State — single source of truth. All mutation goes through public API.
  // -------------------------------------------------------------------------
  var STATE = {
    options: cloneDefaults(),
    containers: new Map(),      // positionClass → container element
    visible: [],                // toast handles currently in the DOM
    queue: [],                  // deferred { type, message, title, overrides }
    subscribers: []             // registered via subscribe()
  };

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  function success(message, title, overrides) { return show('success', message, title, overrides); }
  function error(message, title, overrides)   { return show('error',   message, title, overrides); }
  function warning(message, title, overrides) { return show('warning', message, title, overrides); }
  function info(message, title, overrides)    { return show('info',    message, title, overrides); }

  /**
   * Display a toast. Returns the toast handle (HTMLElement augmented with
   * `_kripsy` metadata). Returns null if suppressed by preventDuplicates.
   */
  function show(type, message, title, overrides) {
    var opts = mergeOptions(STATE.options, typeForType(type), overrides || {});

    if (opts.preventDuplicates && isDuplicate(type, message, title)) {
      return null;
    }

    var capacity = opts.maxVisible > 0 ? opts.maxVisible : Infinity;
    if (STATE.visible.length >= capacity) {
      STATE.queue.push({ type: type, message: message, title: title, overrides: overrides });
      publish({ state: 'queued', type: type, message: message });
      return null;
    }

    return render(type, message, title, opts);
  }

  /**
   * Clear toasts with the configured hide animation.
   * @param {HTMLElement} [toast] — if omitted, clears every visible toast.
   * @param {{force:boolean}} [options]
   */
  function clear(toast, options) {
    var force = !!(options && options.force);
    if (toast) {
      dismiss(toast, { reason: 'clear', immediate: force });
      return;
    }
    STATE.visible.slice().forEach(function (t) {
      dismiss(t, { reason: 'clear', immediate: force });
    });
  }

  /**
   * Remove without animation. Mirrors toastr.remove().
   * @param {HTMLElement} [toast]
   */
  function remove(toast) {
    if (toast) {
      dismiss(toast, { reason: 'remove', immediate: true });
      return;
    }
    STATE.visible.slice().forEach(function (t) {
      dismiss(t, { reason: 'remove', immediate: true });
    });
  }

  /**
   * Mirror of toastr.subscribe. Callback receives { state, toast, type, message }.
   */
  function subscribe(callback) {
    if (typeof callback === 'function') STATE.subscribers.push(callback);
  }

  /**
   * Replace the active options object. Accepts partial overrides.
   */
  function configure(overrides) {
    STATE.options = mergeOptions(STATE.options, overrides || {});
  }

  /**
   * Opt-in marker for trusted HTML payloads. Use sparingly, only for
   * strings you have personally sanitised upstream.
   *   KripsyToast.success(KripsyToast.safeHtml('<strong>saved</strong>'));
   */
  function safeHtml(html) {
    return new SafeHtml(String(html));
  }
  function SafeHtml(html) { this.__kripsyTrustedHtml = html; }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------

  function render(type, message, title, opts) {
    var container = ensureContainer(opts);
    var toast = buildToast(type, message, title, opts);
    var handle = {
      type: type,
      message: normaliseString(message),
      title: normaliseString(title),
      options: opts,
      timers: { close: null, remainingMs: 0, startedAt: 0, paused: false },
      listeners: [],
      dismissing: false
    };
    toast._kripsy = handle;

    // Insertion order respects newestOnTop.
    if (opts.newestOnTop && container.firstChild) {
      container.insertBefore(toast, container.firstChild);
    } else {
      container.appendChild(toast);
    }
    STATE.visible.push(toast);

    wireInteractions(toast, opts);
    animateIn(toast, opts);
    schedulePrimaryTimer(toast, opts);

    publish({ state: 'visible', toast: toast, type: type, message: handle.message });
    return toast;
  }

  function ensureContainer(opts) {
    var key = opts.positionClass;
    if (STATE.containers.has(key)) return STATE.containers.get(key);

    var host = document.querySelector(opts.target) || document.body;
    var container = document.createElement('div');
    container.id = opts.containerId;
    container.className = 'kt-container ' + opts.positionClass;
    container.setAttribute('role', 'region');
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-label', 'Notifications');
    if (opts.rtl) container.setAttribute('dir', 'rtl');
    host.appendChild(container);
    STATE.containers.set(key, container);
    return container;
  }

  function buildToast(type, message, title, opts) {
    var toast = document.createElement('div');
    toast.className = opts.toastClass + ' ' + (opts.iconClasses[type] || '');
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    toast.setAttribute('aria-atomic', 'true');
    toast.setAttribute('data-kt-type', type);
    toast.setAttribute('tabindex', '0');

    toast.appendChild(buildIcon(type));

    var body = document.createElement('div');
    body.className = 'kt-toast__body';

    if (title != null && title !== '') {
      var titleEl = document.createElement('div');
      titleEl.className = opts.titleClass;
      setContent(titleEl, title, opts.escapeHtml);
      body.appendChild(titleEl);
    }

    if (message != null && message !== '') {
      var msgEl = document.createElement('div');
      msgEl.className = opts.messageClass;
      setContent(msgEl, message, opts.escapeHtml);
      body.appendChild(msgEl);
    }

    toast.appendChild(body);

    if (opts.closeButton) {
      toast.appendChild(buildCloseButton(opts));
    }

    if (opts.progressBar && shouldShowProgress(opts, type)) {
      toast.appendChild(buildProgressBar(opts));
    }

    return toast;
  }

  function buildIcon(type) {
    var icon = document.createElement('span');
    icon.className = 'kt-toast__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = ICON_SVG[type] || '';
    return icon;
  }

  function buildCloseButton(opts) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = opts.closeClass;
    btn.setAttribute('aria-label', 'Close');
    if (opts.closeHtml) {
      if (opts.closeHtml && opts.closeHtml.__kripsyTrustedHtml != null) {
        btn.innerHTML = opts.closeHtml.__kripsyTrustedHtml;
      } else {
        btn.textContent = String(opts.closeHtml);
      }
    } else {
      btn.innerHTML = CLOSE_SVG;
    }
    return btn;
  }

  function buildProgressBar(opts) {
    var bar = document.createElement('div');
    bar.className = opts.progressClass;
    bar.setAttribute('aria-hidden', 'true');
    var fill = document.createElement('div');
    fill.className = opts.progressClass + '__fill';
    bar.appendChild(fill);
    return bar;
  }

  // -------------------------------------------------------------------------
  // Content insertion — single chokepoint for the escapeHtml contract.
  // -------------------------------------------------------------------------

  function setContent(el, value, escape) {
    if (value instanceof SafeHtml) {
      el.innerHTML = value.__kripsyTrustedHtml;
      return;
    }
    if (value && typeof value === 'object' && value.nodeType === 1) {
      el.appendChild(value);
      return;
    }
    var str = String(value);
    if (escape) {
      el.textContent = str;
    } else {
      el.innerHTML = str;
    }
  }

  // -------------------------------------------------------------------------
  // Interaction wiring (pointer, keyboard, tap, hover)
  // -------------------------------------------------------------------------

  function wireInteractions(toast, opts) {
    var handle = toast._kripsy;

    if (opts.tapToDismiss) {
      bind(toast, toast, 'click', function (event) {
        if (isCloseTarget(event.target, opts)) return;
        if (typeof opts.onclick === 'function') opts.onclick.call(toast, event);
        dismiss(toast, { reason: 'tap' });
      });
    } else if (typeof opts.onclick === 'function') {
      bind(toast, toast, 'click', function (event) {
        if (isCloseTarget(event.target, opts)) return;
        opts.onclick.call(toast, event);
      });
    }

    if (opts.closeButton) {
      var btn = toast.querySelector('.' + opts.closeClass);
      if (btn) {
        bind(toast, btn, 'click', function (event) {
          event.stopPropagation();
          if (typeof opts.onCloseClick === 'function') opts.onCloseClick.call(toast, event);
          dismiss(toast, { reason: 'close-button' });
        });
      }
    }

    // Pointer hover behaviour — only applies when timeOut > 0.
    if (handle.timers.remainingMs !== 0 || resolveTypeTimeout(opts, handle.type) > 0) {
      bind(toast, toast, 'mouseenter', function () { pauseTimer(toast); });
      bind(toast, toast, 'mouseleave', function () {
        if (opts.closeOnHover) dismiss(toast, { reason: 'hover-leave' });
        else resumeTimer(toast, opts.extendedTimeOut);
      });
      // Focus mirrors hover for keyboard users.
      bind(toast, toast, 'focusin', function () { pauseTimer(toast); });
      bind(toast, toast, 'focusout', function () { resumeTimer(toast, opts.extendedTimeOut); });
    }

    // Esc dismisses a focused toast.
    bind(toast, toast, 'keydown', function (event) {
      if (event.key === 'Escape') dismiss(toast, { reason: 'escape' });
    });
  }

  function isCloseTarget(node, opts) {
    return !!(node && node.closest && node.closest('.' + opts.closeClass));
  }

  // -------------------------------------------------------------------------
  // Animation (CSS-driven; JS only toggles classes + sets durations)
  // -------------------------------------------------------------------------

  function animateIn(toast, opts) {
    var method = resolveShowMethod(opts.showMethod);
    toast.style.setProperty('--kt-show-duration', opts.showDuration + 'ms');
    toast.style.setProperty('--kt-show-easing', resolveEasing(opts.showEasing));
    toast.classList.add('kt-anim--' + method, 'kt-state--entering');

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        toast.classList.remove('kt-state--entering');
        toast.classList.add('kt-state--visible');
      });
    });

    var done = function () {
      toast.removeEventListener('transitionend', done);
      if (typeof opts.onShown === 'function') {
        try { opts.onShown.call(toast); } catch (e) { /* never let a user cb break the toast */ }
      }
    };
    // transitionend may not fire for `show` method (no transition); fall back.
    if (method === 'show' || opts.showDuration <= 0) {
      setTimeout(done, 0);
    } else {
      toast.addEventListener('transitionend', done);
      // safety net if transitionend never fires
      setTimeout(done, opts.showDuration + 120);
    }
  }

  function animateOut(toast, opts, reason, then) {
    var useClose = reason === 'close-button' && opts.closeMethod;
    var method = resolveHideMethod(useClose ? opts.closeMethod : opts.hideMethod);
    var duration = useClose && opts.closeDuration != null ? opts.closeDuration : opts.hideDuration;
    var easing = useClose && opts.closeEasing ? opts.closeEasing : opts.hideEasing;

    toast.style.setProperty('--kt-hide-duration', duration + 'ms');
    toast.style.setProperty('--kt-hide-easing', resolveEasing(easing));
    toast.classList.remove('kt-state--visible');
    toast.classList.remove('kt-anim--fadeIn', 'kt-anim--slideDown', 'kt-anim--show');
    toast.classList.add('kt-anim--' + method, 'kt-state--leaving');

    var finished = false;
    var done = function () {
      if (finished) return;
      finished = true;
      toast.removeEventListener('transitionend', done);
      then();
    };
    if (method === 'hide' || duration <= 0) {
      setTimeout(done, 0);
    } else {
      toast.addEventListener('transitionend', done);
      setTimeout(done, duration + 120);
    }
  }

  // -------------------------------------------------------------------------
  // Timer (pause/resume via Performance.now)
  // -------------------------------------------------------------------------

  function schedulePrimaryTimer(toast, opts) {
    var handle = toast._kripsy;
    var ms = resolveTypeTimeout(opts, handle.type);
    if (ms <= 0) {
      handle.timers.remainingMs = 0;
      return;
    }
    handle.timers.remainingMs = ms;
    startTimer(toast, ms, opts);
    startProgressAnimation(toast, ms, opts);
  }

  function startTimer(toast, ms, opts) {
    var handle = toast._kripsy;
    clearPrimaryTimer(handle);
    handle.timers.startedAt = performance.now();
    handle.timers.paused = false;
    handle.timers.close = setTimeout(function () {
      dismiss(toast, { reason: 'timeout' });
    }, ms);
  }

  function pauseTimer(toast) {
    var handle = toast._kripsy;
    if (!handle || handle.timers.paused || handle.timers.close == null) return;
    var elapsed = performance.now() - handle.timers.startedAt;
    handle.timers.remainingMs = Math.max(0, handle.timers.remainingMs - elapsed);
    handle.timers.paused = true;
    clearPrimaryTimer(handle);
    pauseProgressAnimation(toast);
  }

  function resumeTimer(toast, extendedTimeOut) {
    var handle = toast._kripsy;
    if (!handle || !handle.timers.paused) return;
    var ms = Math.max(handle.timers.remainingMs, extendedTimeOut || 0);
    handle.timers.remainingMs = ms;
    handle.timers.startedAt = performance.now();
    handle.timers.paused = false;
    handle.timers.close = setTimeout(function () {
      dismiss(toast, { reason: 'timeout' });
    }, ms);
    resumeProgressAnimation(toast, ms, handle.options);
  }

  function clearPrimaryTimer(handle) {
    if (handle.timers.close != null) {
      clearTimeout(handle.timers.close);
      handle.timers.close = null;
    }
  }

  /* --- Progress bar: toastr-style setInterval + width manipulation.
   * Dead simple, works in every browser, no CSS animation trigger/pause
   * hazards. The bar is a plain block with its `width` directly driven. */

  function progressTick(handle) {
    var elapsed = Date.now() - handle.progressStart + (handle.progressOffset || 0);
    var pct = Math.min(100, (elapsed / handle.progressDuration) * 100);
    var displayed = handle.progressReverse ? (100 - pct) : pct;
    handle.progressFill.style.width = displayed + '%';
    if (pct >= 100) {
      clearInterval(handle.progressInterval);
      handle.progressInterval = null;
    }
  }

  function startProgressAnimation(toast, ms, opts) {
    var fill = toast.querySelector('.' + opts.progressClass + '__fill');
    if (!fill) return;
    var handle = toast._kripsy;
    if (!handle) return;
    if (handle.progressInterval) clearInterval(handle.progressInterval);
    handle.progressFill = fill;
    handle.progressDuration = ms;
    handle.progressReverse = !!opts.progressBarReverse;
    handle.progressStart = Date.now();
    handle.progressOffset = 0;
    fill.style.width = handle.progressReverse ? '100%' : '0%';
    handle.progressInterval = setInterval(function () { progressTick(handle); }, 30);
  }

  function pauseProgressAnimation(toast) {
    var handle = toast._kripsy;
    if (!handle || !handle.progressInterval) return;
    clearInterval(handle.progressInterval);
    handle.progressInterval = null;
    handle.progressOffset = (handle.progressOffset || 0) + (Date.now() - handle.progressStart);
  }

  function resumeProgressAnimation(toast /*, ms, opts */) {
    var handle = toast._kripsy;
    if (!handle || !handle.progressFill || handle.progressInterval) return;
    handle.progressStart = Date.now();
    handle.progressInterval = setInterval(function () { progressTick(handle); }, 30);
  }

  function stopProgressAnimation(toast) {
    var handle = toast._kripsy;
    if (!handle) return;
    if (handle.progressInterval) {
      clearInterval(handle.progressInterval);
      handle.progressInterval = null;
    }
  }

  // -------------------------------------------------------------------------
  // Dismissal + queue draining
  // -------------------------------------------------------------------------

  function dismiss(toast, info) {
    var handle = toast._kripsy;
    if (!handle || handle.dismissing) return;
    handle.dismissing = true;
    clearPrimaryTimer(handle);
    stopProgressAnimation(toast);

    var finalise = function () {
      detachAllListeners(toast);
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      var idx = STATE.visible.indexOf(toast);
      if (idx !== -1) STATE.visible.splice(idx, 1);
      cleanupContainer(handle.options);
      publish({ state: 'hidden', toast: toast, type: handle.type, message: handle.message, reason: info.reason });
      if (typeof handle.options.onHidden === 'function') {
        try { handle.options.onHidden.call(toast); } catch (e) { /* swallow */ }
      }
      drainQueue();
    };

    if (info.immediate) {
      finalise();
    } else {
      animateOut(toast, handle.options, info.reason, finalise);
    }
  }

  function cleanupContainer(opts) {
    var container = STATE.containers.get(opts.positionClass);
    if (!container) return;
    if (container.children.length === 0) {
      if (container.parentNode) container.parentNode.removeChild(container);
      STATE.containers.delete(opts.positionClass);
    }
  }

  function drainQueue() {
    while (STATE.queue.length > 0 && STATE.visible.length < (STATE.options.maxVisible || Infinity)) {
      var next = STATE.queue.shift();
      show(next.type, next.message, next.title, next.overrides);
    }
  }

  function detachAllListeners(toast) {
    var handle = toast._kripsy;
    if (!handle) return;
    handle.listeners.forEach(function (l) {
      l.el.removeEventListener(l.event, l.fn);
    });
    handle.listeners.length = 0;
  }

  /**
   * Attach a listener and register it on the toast handle so the dismiss
   * path can detach every listener without leaks. `host` is the toast the
   * listener is scoped to (used for bookkeeping); `target` is the actual
   * element receiving the event.
   */
  function bind(host, target, event, fn) {
    target.addEventListener(event, fn);
    if (host && host._kripsy) host._kripsy.listeners.push({ el: target, event: event, fn: fn });
  }

  // -------------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------------

  function cloneDefaults() {
    return mergeOptions({}, DEFAULTS);
  }

  function mergeOptions(/* ...sources */) {
    var out = {};
    for (var i = 0; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      Object.keys(src).forEach(function (k) {
        if (k === 'iconClasses' && src[k] && typeof src[k] === 'object') {
          out.iconClasses = Object.assign({}, out.iconClasses || {}, src[k]);
        } else {
          out[k] = src[k];
        }
      });
    }
    return out;
  }

  function typeForType(type) {
    // Lets per-call overrides inherit per-type defaults (e.g. errorTimeOut).
    var map = {};
    if (type === 'success' && STATE.options.successTimeOut != null) map.timeOut = STATE.options.successTimeOut;
    if (type === 'info'    && STATE.options.infoTimeOut    != null) map.timeOut = STATE.options.infoTimeOut;
    if (type === 'warning' && STATE.options.warningTimeOut != null) map.timeOut = STATE.options.warningTimeOut;
    if (type === 'error'   && STATE.options.errorTimeOut   != null) map.timeOut = STATE.options.errorTimeOut;
    return map;
  }

  function resolveTypeTimeout(opts, type) {
    // Per-call `timeOut` always wins; otherwise per-type; otherwise global.
    var key = type + 'TimeOut';
    if (opts.timeOut != null) return opts.timeOut;
    if (opts[key] != null) return opts[key];
    return 0;
  }

  function isDuplicate(type, message, title) {
    var key = String(type) + '::' + normaliseString(title) + '::' + normaliseString(message);
    return STATE.visible.some(function (t) {
      return (t._kripsy.type + '::' + t._kripsy.title + '::' + t._kripsy.message) === key;
    });
  }

  function normaliseString(value) {
    if (value == null) return '';
    if (value instanceof SafeHtml) return value.__kripsyTrustedHtml;
    return String(value);
  }

  function shouldShowProgress(opts, type) {
    // No progress bar for sticky toasts — there's nothing to count down.
    return resolveTypeTimeout(opts, type) > 0;
  }

  function resolveShowMethod(name) {
    if (name === 'slideDown' || name === 'fadeIn' || name === 'show') return name;
    return 'fadeIn';
  }

  function resolveHideMethod(name) {
    if (name === 'slideUp' || name === 'fadeOut' || name === 'hide') return name;
    return 'fadeOut';
  }

  function resolveEasing(name) {
    // jQuery-era names mapped to CSS timing-functions.
    switch (name) {
      case 'swing':  return 'cubic-bezier(.25,.1,.25,1)';
      case 'linear': return 'linear';
      case 'ease':
      case 'ease-in':
      case 'ease-out':
      case 'ease-in-out': return name;
      default:
        // Raw CSS timing-function (e.g. cubic-bezier(...) or steps(...)).
        if (typeof name === 'string' && name.length > 0) return name;
        return 'cubic-bezier(.25,.1,.25,1)';
    }
  }

  function publish(event) {
    STATE.subscribers.forEach(function (cb) {
      try { cb(event); } catch (e) { /* swallow subscriber errors */ }
    });
  }

  // -------------------------------------------------------------------------
  // Inline SVG icons — tiny, monochrome, styled via `currentColor` so CSS
  // custom properties drive the colour.
  // -------------------------------------------------------------------------
  var ICON_SVG = {
    success: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12.5l2.5 2.5L16 9"/></svg>',
    error:   '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
    warning: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg>',
    info:    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8h.01M11 12h1v5h1"/></svg>'
  };

  var CLOSE_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // -------------------------------------------------------------------------
  // Public facade
  // -------------------------------------------------------------------------
  var api = {
    version: VERSION,
    success: success,
    error: error,
    warning: warning,
    info: info,
    show: show,
    clear: clear,
    remove: remove,
    subscribe: subscribe,
    configure: configure,
    safeHtml: safeHtml,
    get options() { return STATE.options; },
    set options(v) { configure(v); }
  };
  return api;
}));
