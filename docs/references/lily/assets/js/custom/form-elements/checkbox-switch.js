// document.querySelectorAll('input[type=checkbox][data-toggle="toggle"]').forEach(function (ele) {
//   ele.bootstrapToggle();
// });
var observer = new MutationObserver(function (mutations) {
  // For the sake of...observation...let's output the mutation to console to see how this all works
  mutations.forEach(function (mutation) {
    if (mutation.type == 'childList' && mutation.addedNodes.length > 0 && typeof (mutation.addedNodes[0]) == 'object') {
      if (typeof (mutation.addedNodes[0].className) == 'string' && mutation.addedNodes[0].className.search('ui-dialog') >= 0) {
        document.querySelectorAll('input[type=checkbox][data-toggle="toggle"]').forEach(function (ele) {
          ele.bootstrapToggle();
        });
      }
    }
  });
});

// Notify me of everything!
var observerConfig = {
  attributes: true,
  childList: true,
  characterData: true
};

// Node, config
// In this case we'll listen to all changes to body and child nodes
var targetNode = document.body;
observer.observe(targetNode, observerConfig);
