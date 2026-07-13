## Third-party Libraries Audit

| Library / Asset | Version in `manage_lei` bundle | Status in Lily | Project page / Notes |
| --- | --- | --- | --- |
| KeenIcons (duotone/outline/solid) | KeenThemes bundle | **Now vendored** (`assets/vendor/keenicons`) | https://preview.keenthemes.com/html/keenicons/ |
| Font Awesome | 6.x | Vendored (`assets/vendor/fontawesome`) | https://fontawesome.com/ |
| Bootstrap Icons | 1.x | **Pending** | https://icons.getbootstrap.com/ |
| Line Awesome | 1.3.x | **Pending** | https://icons8.com/line-awesome |
| CKEditor 5 builds (classic/inline/balloon/balloon-block/document) | 35.x | **Pending** (`assets/plugins/custom/ckeditor`) | https://ckeditor.com/ckeditor-5/ |
| CookieAlert | n/a | **Pending** (`assets/plugins/custom/cookiealert`) | https://github.com/Wruczek/Bootstrap-Cookie-Alert |
| Cropper.js | 1.5.x | **Pending** (`assets/plugins/custom/cropper`) | https://github.com/fengyuanchen/cropperjs |
| Shopify Draggable | 1.0.x | **Pending** (`assets/plugins/custom/draggable`) | https://shopify.github.io/draggable/ |
| Flot Charts | 0.8.x | **Pending** (`assets/plugins/custom/flotcharts`) | http://www.flotcharts.org/ |
| Form Repeater | KeenThemes helper | **Pending** (`assets/plugins/custom/formrepeater`) | https://github.com/DubFriend/jquery.repeater |
| FsLightbox | 3.x | **Pending** (`assets/plugins/custom/fslightbox`) | https://fslightbox.com/javascript |
| FullCalendar | 5/6 | **Pending** (`assets/plugins/custom/fullcalendar`) | https://fullcalendar.io/ |
| jKanban | 1.3.x | **Pending** (`assets/plugins/custom/jkanban`) | https://github.com/riktar/jkanban |
| jsTree | 3.3.x | **Pending** (`assets/plugins/custom/jstree`) | https://www.jstree.com/ |
| Leaflet | 1.9.x | **Pending** (`assets/plugins/custom/leaflet`) | https://leafletjs.com/ |
| PrismJS | 1.29.x | **Pending** (`assets/plugins/custom/prismjs`) | https://prismjs.com/ |
| TinyMCE | 6.x | **Pending** (`assets/plugins/custom/tinymce`) | https://www.tiny.cloud/ |
| Typed.js | 2.1.x | **Pending** (`assets/plugins/custom/typedjs`) | https://github.com/mattboldt/typed.js |
| Vis Timeline | 7.7.x | **Pending** (`assets/plugins/custom/vis-timeline`) | https://visjs.github.io/vis-timeline/ |
| Flatpickr | 4.6.13 | **Pending** (currently only inside `plugins.bundle.js`) | https://flatpickr.js.org/ |
| noUiSlider | 15.x | **Pending** (`plugins.bundle.js`) | https://refreshless.com/nouislider/ |
| Inputmask | 5.x | **Pending** (`plugins.bundle.js`) | https://github.com/RobinHerbots/Inputmask |
| Tagify | 4.x | **Pending** (`plugins.bundle.js`) | https://github.com/yairEO/tagify |
| Clipboard.js | 2.x | **Pending** (`plugins.bundle.js`) | https://clipboardjs.com/ |
| Dropzone | 5.x | **Pending** (`plugins.bundle.js`) | https://www.dropzone.dev/ |
| SweetAlert2 | 11.4.8 | **Pending** (`plugins.bundle.js`) | https://sweetalert2.github.io/ |
| ApexCharts | 3.36.0 | **Pending** (`plugins.bundle.js`) | https://apexcharts.com/ |
| FormValidation.io + plugins | 1.x | **Pending** (`plugins.bundle.js`) | https://formvalidation.io/ |
| Select2 | 4.1.0-rc.0 | Vendored (`assets/vendor/select2`) | https://select2.org/ |
| Daterangepicker | 3.1 | Vendored (`assets/vendor/daterangepicker`) | https://www.daterangepicker.com/ |
| Tiny Slider | 2.9.4 | Vendored (`assets/vendor/tiny-slider`) | https://github.com/ganlanyuan/tiny-slider |
| ~~Toastr~~ | ~~2.1.4~~ | **Removed 2026-04-24**. Replaced by in-house `KripsyToast` (see `assets/plugins/custom/kripsytoast/`) — jQuery-independent, CSP-safe, actively maintained. | ~~https://codeseven.github.io/toastr/~~ |
| Axios | 1.6.8 | Vendored (`assets/vendor/axios`) | https://axios-http.com/ |
| Moment.js | 2.30.1 | Vendored (`assets/vendor/moment`) | https://momentjs.com/ |
| CountUp.js | 2.6.2 | Vendored (`assets/vendor/countup`) | https://inorganik.github.io/countUp.js/ |
| Autosize | 6.0.1 | Vendored (`assets/vendor/autosize`) | https://github.com/jackmoore/autosize |
| Smooth Scroll | 16.1.3 | Vendored (`assets/vendor/smooth-scroll`) | https://github.com/cferdinandi/smooth-scroll |
| Lozad.js | 1.16.0 | Vendored (`assets/vendor/lozad`) | https://github.com/ApoorvSaxena/lozad.js |

## In-house libraries

| Library | Version | Location | Purpose |
| --- | --- | --- | --- |
| KripsyToast | 1.0.1 | `assets/plugins/custom/kripsytoast/` | Secure, dependency-free toast notifications. Replaces vendored toastr 2.1.4 (last updated 2015). Ships with minified pair for drop-in reuse in non-Drupal projects; Drupal itself loads the readable source and relies on core aggregation for production builds. |
