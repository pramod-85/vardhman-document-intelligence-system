# KripsyToast

Secure, tiny, dependency-free toast notifications in modern JavaScript.

A spiritual successor to [toastr](https://github.com/CodeSeven/toastr) that
preserves the full API surface but ships without jQuery, without Bootstrap,
without an icon font, and with secure defaults. Evergreen browsers only
(Chrome/Edge/Firefox/Safari, 2021+).

---

## Why

`toastr` hasn't been updated since 2015. It depends on jQuery and defaults
to `escapeHtml: false` (XSS-prone). `KripsyToast` keeps the ergonomic API
we like — `KripsyToast.success(msg, title?, opts?)` — while:

- Escaping HTML **by default**. Opt into raw HTML with `safeHtml()`.
- Using **CSS transitions** instead of jQuery easings.
- Shipping **one JS + one CSS file**, no icon font, no Bootstrap.
- Supporting **per-type timeouts** (errors sticky, others 7 s by default).
- Being **mobile-first** — 44 × 44 CSS-px tap target for the close button.
- Capping **visible toasts at 5** with an automatic queue.

---

## Install

Drop the folder `/kripsytoast/` into any project. From plain HTML:

```html
<link rel="stylesheet" href="/path/to/kripsytoast.css">
<script src="/path/to/kripsytoast.js"></script>
```

From a Drupal theme (as used in ManageLEI):

```yaml
# lily.libraries.yml
kripsytoast:
  version: VERSION
  css:
    theme:
      assets/plugins/custom/kripsytoast/kripsytoast.css: {}
  js:
    assets/plugins/custom/kripsytoast/kripsytoast.js: { minified: false }
```

Attach the library on demand from `lily.theme`:

```php
function lily_preprocess_page(&$variables) {
  $route = \Drupal::routeMatch()->getRouteName();
  $routes = [
    // Add routes here as new callers are introduced.
  ];
  if (in_array($route, $routes, TRUE)) {
    $variables['#attached']['library'][] = 'lily/kripsytoast';
  }
}
```

Builds shipped:

| File                   | Purpose                              |
| ---------------------- | ------------------------------------ |
| `kripsytoast.js`       | Readable source, for local debugging |
| `kripsytoast.min.js`   | Minified, for production             |
| `kripsytoast.css`      | Readable stylesheet                  |
| `kripsytoast.min.css`  | Minified stylesheet                  |

---

## Quick start

```javascript
KripsyToast.success('Folder created.');
KripsyToast.error('Please try again later.', 'Something went wrong');
KripsyToast.warning('My name is Inigo Montoya.');
KripsyToast.info('Preview updated.', 'Preview!', { timeOut: 3000 });

KripsyToast.clear();   // dismiss all (animated)
KripsyToast.remove();  // dismiss all (immediate)
```

---

## API

### `KripsyToast.success(message, title?, overrides?) → HTMLElement | null`
### `KripsyToast.error(message, title?, overrides?) → HTMLElement | null`
### `KripsyToast.warning(message, title?, overrides?) → HTMLElement | null`
### `KripsyToast.info(message, title?, overrides?) → HTMLElement | null`

Display a toast. Returns the toast element (augmented with a `_kripsy`
handle) on success, or `null` if the call was suppressed by
`preventDuplicates` or deferred to the queue.

### `KripsyToast.show(type, message, title?, overrides?)`

Same, but `type` is supplied as a string.

### `KripsyToast.clear(toast?, { force?: boolean }) → void`

Dismiss the given toast, or every visible toast, using the hide animation.
Pass `{ force: true }` to skip the animation.

### `KripsyToast.remove(toast?) → void`

Dismiss without animation. Equivalent to `clear(toast, { force: true })`.

### `KripsyToast.subscribe((event) => void) → void`

Register a subscriber. The event object has the shape:

```ts
{ state: 'queued' | 'visible' | 'hidden', toast?, type?, message?, reason? }
```

### `KripsyToast.configure(partial) → void`

Merge `partial` into the active global options. Equivalent to
`KripsyToast.options = partial` but never replaces the whole object.

### `KripsyToast.safeHtml(html) → SafeHtml`

Mark a string as trusted HTML. The string will be inserted verbatim via
`innerHTML`; the caller is responsible for sanitisation. Use sparingly.

### `KripsyToast.options`

The active options object. Mutating it via `KripsyToast.options = { ... }`
is equivalent to `configure()`.

### `KripsyToast.version`

Semver string of the current build.

---

## Options

| Option                | Type                          | Default                 | Notes                                                                    |
| --------------------- | ----------------------------- | ----------------------- | ------------------------------------------------------------------------ |
| `containerId`         | string                        | `kripsy-toast-container`| Element id of the container div                                          |
| `target`              | string (CSS selector)         | `body`                  | Where the container is mounted                                           |
| `positionClass`       | string                        | `kt-top-right`          | `kt-top-right`, `kt-top-left`, `kt-top-center`, `kt-bottom-right`, `kt-bottom-left`, `kt-bottom-center`, `kt-top-full-width`, `kt-bottom-full-width` |
| `newestOnTop`         | boolean                       | `true`                  | Stack direction                                                          |
| `maxVisible`          | number                        | `5`                     | Extras queue until a predecessor dismisses                               |
| `toastClass`          | string                        | `kt-toast`              | BEM-root class. Override for custom styling.                             |
| `titleClass`          | string                        | `kt-toast__title`       |                                                                          |
| `messageClass`        | string                        | `kt-toast__message`     |                                                                          |
| `progressClass`       | string                        | `kt-toast__progress`    |                                                                          |
| `closeClass`          | string                        | `kt-toast__close`       |                                                                          |
| `iconClasses`         | object                        | per-type BEM modifiers  | `{ success, error, warning, info }`                                      |
| `timeOut`             | ms (0 = sticky)               | `7000`                  | Per-call override — wins over per-type.                                  |
| `successTimeOut`      | ms                            | `7000`                  |                                                                          |
| `infoTimeOut`         | ms                            | `7000`                  |                                                                          |
| `warningTimeOut`      | ms                            | `7000`                  |                                                                          |
| `errorTimeOut`        | ms                            | `0`                     | **Sticky by default** — errors need user acknowledgement.                |
| `extendedTimeOut`     | ms                            | `2000`                  | Extra time after pointer leaves the toast.                               |
| `tapToDismiss`        | boolean                       | `true`                  | Clicking anywhere on the body dismisses.                                 |
| `closeOnHover`        | boolean                       | `false`                 | If `true`, pointer-leave begins dismissal.                               |
| `preventDuplicates`   | boolean                       | `false`                 | Matched against `type + title + message`.                                |
| `closeButton`         | boolean                       | `false`                 | Shows a `44 × 44` × button.                                              |
| `closeHtml`           | string / `safeHtml(...)`      | `null`                  | Replace the built-in SVG. Strings are text-escaped; use `safeHtml()` to opt into raw HTML. |
| `showMethod`          | `fadeIn` / `slideDown` / `show`| `fadeIn`               |                                                                          |
| `hideMethod`          | `fadeOut` / `slideUp` / `hide`| `fadeOut`               |                                                                          |
| `closeMethod`         | same as hideMethod            | `null`                  | Overrides `hideMethod` when the user hits the close button.              |
| `showDuration`        | ms                            | `220`                   |                                                                          |
| `hideDuration`        | ms                            | `320`                   |                                                                          |
| `closeDuration`       | ms                            | `null`                  |                                                                          |
| `showEasing`          | CSS easing / `swing` / `linear`| `swing`                |                                                                          |
| `hideEasing`          | CSS easing                    | `swing`                 |                                                                          |
| `closeEasing`         | CSS easing                    | `null`                  |                                                                          |
| `progressBar`         | boolean                       | `true`                  | Automatically hidden for sticky toasts.                                  |
| `progressBarReverse`  | boolean                       | `true`                  | Shrinks left-to-right (100% → 0%).                                       |
| `escapeHtml`          | boolean                       | `true`                  | **Secure by default.** Set to `false` + use `safeHtml()` for raw HTML.   |
| `rtl`                 | boolean                       | `false`                 | Adds `dir="rtl"` to the container. CSS rules ship but v1 is LTR-first.   |
| `onShown`             | function                      | `null`                  | `function() { /* this === toast element */ }`                            |
| `onHidden`            | function                      | `null`                  |                                                                          |
| `onclick`             | function                      | `null`                  |                                                                          |
| `onCloseClick`        | function                      | `null`                  |                                                                          |

---

## Security model

1. **Escape by default.** `escapeHtml` is `true` unless you explicitly flip
   it. User-controlled strings are routed through `textContent`, never
   `innerHTML`.
2. **Opt-in trusted HTML.** Call `KripsyToast.safeHtml(str)` and set
   `escapeHtml: false` for the one call. You own sanitisation upstream.
3. **No listener leaks.** Every listener is tracked on the toast handle
   and detached when the toast is removed — including queued-then-drained
   toasts.
4. **CSP-safe.** No `eval`, no `new Function`, no inline `<style>` or
   `<script>` injection. Works under strict CSP.

---

## Theme integration (CSS overrides)

Every knob is a CSS custom property on `.kt-container`. Override from your
theme stylesheet — no `!important`, no specificity battles:

```css
.my-theme .kt-container {
  --kt-z-index:     9999;
  --kt-radius:      12px;
  --kt-width:       min(100% - 2rem, 420px);

  --kt-color-bg:         var(--my-theme-surface);
  --kt-color-text:       var(--my-theme-text);
  --kt-color-success:    var(--my-theme-green);
  --kt-color-error:      var(--my-theme-red);
}
```

Or target a single type:

```css
.my-theme .kt-toast--error {
  --kt-accent: #ff3b30;
  border-left-width: 6px;
}
```

---

## Migrating from toastr

The API is drop-in compatible for the common cases. In the ManageLEI
file manager, the migration was a mechanical rewrite:

```diff
-toastr.options = {
-  "closeButton": true,
-  "debug": false,
-  "newestOnTop": false,
-  "progressBar": true,
-  "positionClass": "toast-top-right",
-  "preventDuplicates": false,
-  "onclick": null,
-  "showDuration": "300",
-  "hideDuration": "1000",
-  "timeOut": "5000",
-  "extendedTimeOut": "1000",
-  "showEasing": "swing",
-  "hideEasing": "linear",
-  "showMethod": "fadeIn",
-  "hideMethod": "fadeOut"
-};
-toastr.success(rowInput.value + ' was created!');
+KripsyToast.success(rowInput.value + ' was created!', null, { closeButton: true });
```

Position class names changed (`toast-top-right` → `kt-top-right`). Everything
else is identical. See `CHANGELOG.md` for a full diff of behavioural
differences.

---

## Drupal integration (lily theme)

The bridge lives in `assets/js/kripsytoast-drupal-messages.js` and handles
two delivery paths.

**Synchronous page-load messages.** Attached on-demand by
`lily_page_attachments_alter()` in `lily.theme`, which runs **before CSS/JS
aggregation** so the asset is part of the production bundle. The hook
serialises `\Drupal::messenger()->all()` into
`drupalSettings.lily.toastMessages`, attaches the bridge library only when
the payload is non-empty, and leaves the messages in the messenger queue so
the standard `<div class="messages">` HTML still renders as a fallback.

**AJAX-delivered messages.** Auto-attached on every page that loads
`core/drupal.ajax` via `libraries-extend` in `lily.info.yml`. The bridge
installs a `MutationObserver` on `document.body` that catches any new
`.messages` node inserted into the DOM — Drupal's `insert` AJAX command,
the `Drupal.Message` API, BigPipe placeholder replacement, or any custom
code using the Drupal `.messages` class. Each new node is converted to a
toast and hidden.

Rules the bridge applies (both paths):

- Every Drupal message type becomes a toast (`status → success`,
  `warning → warning`, `error → error`, anything else → `info`).
- Messages longer than **100 characters** use a full-width position.
- On mobile viewports (≤ 480 px), **all** toasts are full-width.
- Error toasts are sticky; all other types auto-dismiss after 7 s with a
  reverse progress bar.
- The standard `<div class="messages">` HTML is **kept as a fallback** —
  it's hidden by JS after toasts render, but remains visible if JS is
  disabled, blocked by CSP, or the library fails to load.
- Nodes already handled are tagged with `data-kripsytoast-processed="1"`,
  so the observer never double-fires.

---

## Custom-module JS (fallback pattern)

KripsyToast is **not** loaded globally. If a custom module's JS needs to fire
a client-side notification on a page that might not have KripsyToast
available, use the runtime-check pattern rather than assuming the global:

```js
function notify(type, message) {
  if (window.KripsyToast && typeof window.KripsyToast[type] === 'function') {
    window.KripsyToast[type](message);
    return;
  }
  // Safe fallback — always available, never silent.
  window.alert(message);
}

notify('success', 'Saved.');
```

Prefer the server-side path when possible: add a message via
`\Drupal::messenger()->addStatus()` / `addWarning()` / `addError()` and let
the lily bridge convert it on the next page render. That way you get the
length/mobile rules for free and the HTML fallback comes built-in.

If a module genuinely needs client-side-only toasts on a specific page,
attach `lily/kripsytoast` explicitly via `#attached['library']` on that
page's render array — don't add it as a global dependency.

---

## Accessibility

- Toasts use `role="status"` (or `role="alert"` for `error`) with
  `aria-atomic="true"`.
- Container has `role="region"` + `aria-live="polite"`.
- `Escape` dismisses a focused toast.
- Close button is 44 × 44 CSS pixels — meets WCAG 2.5.5 target size.
- Hover-pause also triggers on `focusin`, so keyboard users get the same
  reading time as pointer users.
- `prefers-reduced-motion: reduce` is honoured — animations collapse to 1 ms.
- `prefers-color-scheme: dark` ships sensible dark defaults.

---

## Licence

MIT — see `LICENCE`.
