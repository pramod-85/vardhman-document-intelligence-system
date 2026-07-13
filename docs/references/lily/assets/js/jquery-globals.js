/**
 * Ensures global aliases for jQuery exist on every page.
 *
 * Drupal loads jQuery in no-conflict mode, so `$` is not guaranteed.
 * The third-party Metronic bundles expect `$` to be present, so we map it
 * explicitly once Drupal's jQuery is available.
 */
(function assignJQueryAliases(win) {
  if (typeof win.jQuery !== 'undefined') {
    win.$ = win.jQuery;
  }
})(window);

