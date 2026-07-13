# KripsyToast — changelog

## 1.0.1 — 2026-04-24

### Fixed

- **Progress bar reliability.** Reverted from CSS `@keyframes` + `rAF` class
  toggles (which intermittently failed to start the animation and silently
  de-synced on pause / resume) to toastr's proven technique: `setInterval`
  at ~30 ms tick driving `element.style.width` directly. Cannot fail to
  start; pause / resume tracks elapsed time in JS so the bar resumes from
  the exact paused position. 40 lines of JS replace ~30 lines of fragile
  CSS animation shorthand.

### Changed

- Visual palette updated to match the classic toastr look: full-colour
  background per type (green `#51a351`, red `#bd362f`, orange `#f89406`,
  blue `#2f96b4`) with white foreground text and white icon / close
  button. Replaces the earlier accent-border-on-surface design.
- Progress track / fill simplified to a plain `<div>` with a `width`
  attribute; no `transform`, no keyframes, no play-state.

## 1.0.0 — 2026-04-23

Initial release. Replaces `toastr` 2.1.4 (vendored, unmaintained since 2015).

### Features

- Four toast types (`success`, `error`, `warning`, `info`) with the
  toastr-compatible `(message, title?, overrides?)` signature.
- Eight positions (`kt-top-*`, `kt-bottom-*`, plus `*-full-width`).
- Global options (`KripsyToast.options`) and per-call overrides.
- Callbacks: `onShown`, `onHidden`, `onclick`, `onCloseClick`.
- Programmatic `clear(toast?, { force })` and `remove(toast?)`.
- Event subscription via `KripsyToast.subscribe()`.
- Queue discipline: max 5 concurrent, extras queue automatically.
- Progress bar (reverse by default).
- Per-type timeouts: `successTimeOut`, `infoTimeOut`, `warningTimeOut`,
  `errorTimeOut` (sticky by default).
- `extendedTimeOut` on pointer-leave / focus-out.
- `preventDuplicates` matched against `type + title + message`.
- Three animation methods per direction: `fadeIn`/`fadeOut`,
  `slideDown`/`slideUp`, `show`/`hide`.
- Secure-by-default HTML handling (`escapeHtml: true`). Opt-in raw HTML via
  `KripsyToast.safeHtml(str)`.
- Mobile-first CSS. 44 × 44 CSS-px close button. `prefers-reduced-motion`
  and `prefers-color-scheme: dark` honoured.
- Standalone stylesheet — no Bootstrap, no icon font dependency.
- UMD wrapper — works as script-tag, AMD, or CommonJS.

### Behavioural differences from toastr

| Aspect                     | toastr 2.1.4                 | KripsyToast 1.0.0                         |
| -------------------------- | ---------------------------- | ----------------------------------------- |
| `escapeHtml`               | `false` (default)            | `true` (default)                          |
| `errorTimeOut`             | same as `timeOut` (5000 ms)  | `0` (sticky — user must dismiss)          |
| `timeOut`                  | 5000 ms                      | 7000 ms                                   |
| Easings                    | jQuery easings               | CSS timing-functions (`swing` mapped)     |
| Close button size (mobile) | small, hard to tap           | 44 × 44 CSS-px — meets WCAG 2.5.5         |
| Max concurrent             | unlimited                    | 5 (configurable via `maxVisible`)         |
| Progress direction         | forward (0% → 100%)          | reverse (100% → 0%; toggle via option)    |
| Position class prefix      | `toast-top-right`            | `kt-top-right`                            |
| CSS framework              | requires toastr.css (shared) | standalone, CSS custom-property themeable |

### Not included (planned for later)

- Sound effects (toastr had `options.preventOpenDuplicates` mixed with
  audio cues — deferred until a specific need arises).
- Right-to-left layout activation (CSS shim ships; v1 ships LTR-first).
- i18n of library strings (only string is the close button `aria-label`;
  pipe your translation layer at call-site if needed).
