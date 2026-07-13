/**
 * Restores the jQuery UI close icon markup if Drupal skips it.
 *
 * jQuery UI dialogs may lose the close-button icon (<span class="ui-icon">)
 * when the dialog is reopened. This script re-injects the icon on every
 * dialog open event, not just the first.
 */
(function ($, Drupal) {
  'use strict';

  function decorateCloseButton($button) {
    if (!$button.length) {
      return;
    }

    // If the icon span already exists inside this button, skip.
    if ($button.find('.ui-button-icon').length) {
      return;
    }

    var label = Drupal.t('Close');

    $button
      .addClass('ui-button ui-corner-all ui-button-icon-only')
      .attr({
        'aria-label': label,
        title: label,
        type: 'button'
      })
      .empty()
      .append(
        $('<span>', {
          'class': 'ui-button-icon ui-icon ui-icon-closethick',
          text: ''
        }),
        $('<span>', {
          'class': 'ui-button-icon-space',
          text: label
        })
      );
  }

  function decorateAll() {
    $('.ui-dialog-titlebar-close').each(function () {
      decorateCloseButton($(this));
    });
  }

  Drupal.behaviors.lilyDialogCloseButton = {
    attach: function (context) {
      // Handle close buttons already present in the attached context.
      $(context)
        .find('.ui-dialog-titlebar-close')
        .each(function () {
          decorateCloseButton($(this));
        });
    }
  };

  function closeKtMenuDropdowns() {
    if (typeof KTMenu !== 'undefined' && KTMenu.hideDropdowns) {
      KTMenu.hideDropdowns();
    }
  }

  // Bind once at document-ready: listen to both Drupal and jQuery UI events.
  $(function () {
    // Drupal's custom event — fires when an AJAX dialog is first created.
    $(document).on('dialog:aftercreate', function () {
      closeKtMenuDropdowns();
      setTimeout(decorateAll, 0);
    });

    // jQuery UI's own event — fires every time any dialog is opened,
    // including reopens of the same dialog container.
    $(document).on('dialogopen', function () {
      closeKtMenuDropdowns();
      setTimeout(decorateAll, 0);
    });
  });

})(jQuery, Drupal);
