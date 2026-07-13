/**
 * @file
 * Drupal messenger → KripsyToast bridge.
 *
 * Two delivery paths are handled:
 *
 * 1. **Synchronous page load** — messages that the messenger service had
 *    queued when the HTML page was built are serialised into
 *    `drupalSettings.lily.toastMessages` by `lily_page_attachments_alter()`
 *    and fired as toasts on `Drupal.behaviors.lilyKripsyToastMessages.attach`.
 *
 * 2. **AJAX responses** — any `.messages` element injected into the DOM
 *    after page load (Drupal's `insert` AJAX command, the `Drupal.Message`
 *    API, or a direct DOM replace) is caught by a MutationObserver and
 *    converted into a toast.
 *
 * Layout rules (both paths):
 *   - Text length > 100 chars OR mobile viewport (≤ 480 px) → full-width
 *     toast. Otherwise: default top-center.
 *   - Error toasts are sticky (no auto-close); all other types 7 seconds.
 *
 * The standard `<div class="messages">` HTML is preserved in the DOM as a
 * graceful fallback — just hidden once a toast has successfully fired.
 * If JS is disabled, the library fails to load, or CSP blocks this file,
 * users still see the messages via standard Drupal HTML rendering.
 *
 * ----------------------------------------------------------------------
 * MARKUP CONTRACT — DO NOT BREAK
 * ----------------------------------------------------------------------
 *
 * This bridge consumes the markup that Drupal core's
 * `core/modules/system/templates/status-messages.html.twig` produces:
 *
 *   <div data-drupal-messages>
 *     <div data-drupal-messages-fallback class="hidden messages-list">…</div>
 *     <div class="messages-list" role="contentinfo">
 *       <div class="messages messages--error" role="alert">…</div>
 *       <div class="messages messages--warning" role="alert">…</div>
 *       <div class="messages messages--status" role="status">…</div>
 *     </div>
 *   </div>
 *
 * The bridge depends on the following selectors:
 *
 *   - `.messages`                            (MutationObserver target)
 *   - `.messages--error|--warning|--status`  (type detection in typeFromClass)
 *   - `[data-drupal-messages]`               (sync-path HTML fallback to hide)
 *   - `[data-drupal-messages-fallback]`      (sync-path HTML fallback to hide)
 *   - `.messages-list`                       (sync-path HTML fallback to hide)
 *
 * If any theme override of `status-messages.html.twig` (or any module-level
 * template using `#theme: 'status_messages'`) emits markup that does NOT
 * include these classes, this bridge's AJAX path goes silent and the sync
 * path fails to hide the server-rendered HTML — both regressions look
 * "kripsytoast is not in use" to the user. See learning entry
 * `docs/learning/drupal/2026-04-27-theme-overrides-and-bridge-libraries.md`
 * for the failure mode in detail. Test a sync message AND an AJAX message
 * after editing any messages template.
 */
(function (Drupal, drupalSettings) {
  'use strict';

  var LONG_MESSAGE_THRESHOLD = 100;
  var MOBILE_MAX_WIDTH = 480;
  var PROCESSED_ATTR = 'data-kripsytoast-processed';

  /**
   * @param {string} type Drupal message type (status, warning, error, info).
   * @returns {string} KripsyToast method name.
   */
  function kripsyMethod(type) {
    switch (type) {
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'status':
        return 'success';
      default:
        return 'info';
    }
  }

  function isMobile() {
    try {
      return window.matchMedia('(max-width: ' + MOBILE_MAX_WIDTH + 'px)').matches;
    }
    catch (e) {
      return (window.innerWidth || 0) <= MOBILE_MAX_WIDTH;
    }
  }

  /**
   * Strip HTML to measure user-facing length honestly —
   * "<em>Saved.</em>" is 7 chars of copy, not 18 chars of markup.
   */
  function textLength(html) {
    if (!html) return 0;
    var tmp = document.createElement('div');
    tmp.innerHTML = String(html);
    return (tmp.textContent || tmp.innerText || '').trim().length;
  }

  function positionFor(html) {
    if (textLength(html) > LONG_MESSAGE_THRESHOLD || isMobile()) {
      return 'kt-top-full-width';
    }
    return 'kt-top-center';
  }

  function optionsFor(type) {
    var isError = type === 'error';
    return {
      timeOut: isError ? 0 : 7000,
      extendedTimeOut: isError ? 0 : 2000,
      closeButton: true,
      progressBar: !isError,
      progressBarReverse: true,
      escapeHtml: false
    };
  }

  /**
   * Fire a toast of the given type. Returns true on success.
   */
  function fireToast(type, html, title) {
    if (!window.KripsyToast) return false;
    var method = kripsyMethod(type);
    if (typeof window.KripsyToast[method] !== 'function') return false;

    var opts = optionsFor(method);
    opts.positionClass = positionFor(html);

    try {
      window.KripsyToast[method](html, title || '', opts);
      return true;
    }
    catch (e) {
      if (window.console && console.warn) {
        console.warn('KripsyToast bridge failed to fire toast:', type, html, e);
      }
      return false;
    }
  }

  /**
   * Hide the HTML messages container without removing it from the DOM.
   * The node stays in the tree for a11y tools that may have indexed it.
   */
  function hideNode(node) {
    node.setAttribute('hidden', 'hidden');
    node.style.display = 'none';
  }

  function hideInitialHtmlFallback() {
    var containers = document.querySelectorAll(
      '[data-drupal-messages], [data-drupal-messages-fallback], .messages-list, .region-highlighted .messages'
    );
    for (var i = 0; i < containers.length; i++) {
      hideNode(containers[i]);
    }
  }

  /**
   * Detect the Drupal message type from a `.messages` element's classes.
   */
  function typeFromClass(node) {
    if (node.classList.contains('messages--error') ||
        node.classList.contains('error')) {
      return 'error';
    }
    if (node.classList.contains('messages--warning') ||
        node.classList.contains('warning')) {
      return 'warning';
    }
    if (node.classList.contains('messages--status') ||
        node.classList.contains('status')) {
      return 'status';
    }
    return 'info';
  }

  /**
   * Extract the user-visible message HTML from a `.messages` node,
   * stripping Drupal's visually-hidden type heading (e.g.
   * `<h2 class="visually-hidden">Error message</h2>`).
   */
  function extractMessageHtml(node) {
    var clone = node.cloneNode(true);
    var hidden = clone.querySelectorAll(
      '.visually-hidden, .visually-hidden-focusable, [class*="visually-hidden"]'
    );
    for (var i = 0; i < hidden.length; i++) {
      hidden[i].parentNode.removeChild(hidden[i]);
    }
    return (clone.innerHTML || '').trim();
  }

  /**
   * Convert a `.messages` DOM node into a toast and hide the original.
   * No-ops if we've already processed this node.
   */
  function convertHtmlMessageToToast(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.getAttribute && node.getAttribute(PROCESSED_ATTR)) return;
    if (node.setAttribute) node.setAttribute(PROCESSED_ATTR, '1');

    var html = extractMessageHtml(node);
    if (!html) return;

    var type = typeFromClass(node);
    if (fireToast(type, html)) {
      hideNode(node);
    }
  }

  /**
   * Recursively scan a subtree for `.messages` nodes and convert each.
   * Handles both a `.messages` added directly and any `.messages`
   * descendants (e.g. when a whole `[data-drupal-messages]` container
   * is replaced via an AJAX `insert` command).
   */
  function scanForMessages(node) {
    if (!node || node.nodeType !== 1) return;

    if (node.matches && node.matches('.messages')) {
      convertHtmlMessageToToast(node);
    }

    if (node.querySelectorAll) {
      var nested = node.querySelectorAll('.messages');
      for (var i = 0; i < nested.length; i++) {
        convertHtmlMessageToToast(nested[i]);
      }
    }
  }

  /**
   * Set up the MutationObserver for AJAX-delivered messages.
   *
   * Watches the entire document body for added `.messages` nodes. This
   * catches Drupal's `insert` AJAX command, `Drupal.Message` API calls,
   * BigPipe placeholder replacement, and any custom code that injects a
   * message via DOM manipulation — the only contract required is the
   * `.messages` class, which is a Drupal core convention.
   *
   * Idempotent — subsequent calls are no-ops.
   */
  function setupAjaxObserver() {
    if (window._lilyKripsyToastObserverActive) return;
    if (typeof MutationObserver === 'undefined') return;
    if (!document.body) return;

    window._lilyKripsyToastObserverActive = true;

    var observer = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var added = mutations[i].addedNodes;
        if (!added || !added.length) continue;
        for (var j = 0; j < added.length; j++) {
          scanForMessages(added[j]);
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  Drupal.behaviors.lilyKripsyToastMessages = {
    attach: function (context, settings) {
      if (!window.KripsyToast) {
        // Reachable only when the dependency chain is broken — kripsytoast.js
        // failed to load (404, parse error, CSP block), the global was
        // deleted by other code, or the library declaration in
        // lily.libraries.yml lost its `lily/kripsytoast` dependency.
        // All three cases are real bugs and deserve to be loud, not silent.
        if (window.console && console.warn) {
          console.warn(
            'lily/kripsytoast-drupal-messages: window.KripsyToast is not defined; ' +
            'check that lily/kripsytoast loaded successfully before this bridge.'
          );
        }
        return;
      }

      // Install the AJAX observer once per page, regardless of whether the
      // initial render had any sync messages — it needs to be ready for
      // later AJAX responses.
      setupAjaxObserver();

      // Only process synchronous messages on the initial document attach.
      if (context !== document) return;

      var payload = (settings && settings.lily && settings.lily.toastMessages) || null;
      if (!payload || !payload.length) return;

      // Prevent re-firing on BigPipe placeholder replacement or AJAX that
      // re-runs behaviours against the document.
      if (settings.lily._toastMessagesFired) return;
      settings.lily._toastMessagesFired = true;

      var fired = 0;
      for (var i = 0; i < payload.length; i++) {
        var msg = payload[i];
        if (!msg || !msg.message) continue;
        if (fireToast(msg.type, msg.message, msg.title)) {
          fired++;
        }
      }

      if (fired > 0) {
        hideInitialHtmlFallback();
      }
    }
  };

})(Drupal, drupalSettings);
