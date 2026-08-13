import { createApp, h } from 'vue';
import XplLoadingOverlay from './XplLoadingOverlay.vue';

const createLoadingOverlay = () => {
  const container = document.createElement('div');
  const app = createApp({
    render() {
      return h(XplLoadingOverlay);
    },
  });
  const instance = app.mount(container);
  return {
    container,
    instance,
    unmount() {
      app.unmount();
    },
  };
};

// Vue 3 directive with beforeMount, updated, unmounted
const xplLoadingDirective = {
  beforeMount(el, binding) {
    handleValueChange(el, binding.value, binding.oldValue);
  },
  updated(el, binding) {
    handleValueChange(el, binding.value, binding.oldValue);
  },
  unmounted(el) {
    cleanup(el);
  },
};

// Helper functions
function setupElement(el) {
  el._initialPosition = el.style.position;
  el.style.position = 'relative';
}

function handleValueChange(el, value, oldValue) {
  if (value === oldValue) return;
  if (value) {
    el._loader = createLoadingOverlay();
    setupElement(el);
    el.appendChild(el._loader.container);
  } else if (el._loader) {
    el.style.position = el._initialPosition;
    el.removeChild(el._loader.container);
    el._loader.unmount();
  }
}

function cleanup(el) {
  if (el._loader) {
    el._loader.unmount();
    if (el.contains(el._loader.container)) {
      el.removeChild(el._loader.container);
    }
    el._loader = null;
  }
}

export default xplLoadingDirective;
