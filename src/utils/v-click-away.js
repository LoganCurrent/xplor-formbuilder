/**
 * Click-away directive: calls binding.value(event) when the user clicks
 * outside the element (Vue 3: mounted / unmounted).
 */
function createHandler(el, binding) {
  return function handler(event) {
    if (!(el === event.target || el.contains(event.target))) {
      const value = binding.value;
      if (typeof value === 'function') {
        value(event);
      }
    }
  };
}

function setup(el, binding) {
  el.__clickOutsideHandler__ = createHandler(el, binding);
  setTimeout(() => {
    document.addEventListener('click', el.__clickOutsideHandler__);
  }, 0);
}

function teardown(el) {
  document.removeEventListener('click', el.__clickOutsideHandler__);
  el.__clickOutsideHandler__ = null;
}

export default {
  mounted(el, binding) {
    setup(el, binding);
  },
  unmounted(el) {
    teardown(el);
  },
};
