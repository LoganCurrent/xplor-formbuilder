/**
 * Vue plugin that adds $copyText to copy text to the clipboard.
 * Usage: this.$copyText('text to copy').then(...).catch(...)
 */
export default {
  install(app) {
    app.config.globalProperties.$copyText = function (text) {
      if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        return navigator.clipboard.writeText(String(text));
      }
      return Promise.reject(new Error('Clipboard API not available'));
    };
  },
};
