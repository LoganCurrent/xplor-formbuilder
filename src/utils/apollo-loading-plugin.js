import { reactive } from 'vue';

// Reactive state: show fullscreen loading when count > 0 (supports nested $loading() calls)
const loadingState = reactive({
  count: 0,
  text: 'Loading',
});

/**
 * Show fullscreen loading. Returns an object with close() to hide.
 * Matches Element UI Loading.service() API: const loading = this.$loading({ lock: true, text: 'Loading' }); ... loading.close();
 *
 * @param {Object} [options] - Optional. text shown below spinner; lock, spinner ignored.
 * @returns {{ close: function }}
 */
export function openLoading(options = {}) {
  loadingState.count += 1;
  if (options.text != null) {
    loadingState.text = options.text;
  }
  return {
    close() {
      if (loadingState.count > 0) {
        loadingState.count -= 1;
        if (loadingState.count === 0) {
          loadingState.text = 'Loading';
        }
      }
    },
  };
}

export const loadingStore = {
  state: loadingState,
  open: openLoading,
};

export default {
  install(app) {
    app.config.globalProperties.$loading = function (options) {
      return openLoading(options);
    };
  },
};
