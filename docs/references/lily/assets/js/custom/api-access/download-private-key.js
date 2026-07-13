(function (Drupal) {
  Drupal.behaviors.downloadPrivateKey = {
    attach: function (context, settings) {
      const buttons = once('downloadPrivateKey', '.download-private-key', context);

      buttons.forEach(function (button) {
        // Initialize Bootstrap tooltip
        const tooltip = new bootstrap.Tooltip(button);

        button.addEventListener('click', function () {
          const keyElement = button.closest('td').querySelector('.private-key');
          const publicKey = keyElement.textContent.trim();
          downloadKey(publicKey);
          function downloadKey(key) {
            const blob = new Blob([key], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'private_key.pub';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }
        });
      });
    }
  };
})(Drupal);
