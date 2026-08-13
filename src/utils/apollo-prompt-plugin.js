import { reactive } from 'vue';

// Reactive state for the prompt modal (Vue 3)
const promptState = reactive({
  visible: false,
  title: 'Prompt',
  promptMessage: '',
  inputValue: '',
  inputPlaceholder: '',
  confirmText: 'OK',
  cancelText: 'Cancel',
  inputPattern: null,
  inputErrorMessage: '',
  inputError: '',
});

let pendingResolve = null;
let pendingReject = null;

/**
 * Open the prompt modal and return a Promise.
 * Resolves with { value } when user confirms, rejects when user cancels or closes.
 *
 * @param {string} promptMessage - Label / prompt text (e.g. "Name")
 * @param {string|Object} [titleOrOptions] - Modal title, or options when called as $prompt(message, options)
 * @param {Object} [options] - inputValue, inputPlaceholder, inputPattern, inputErrorMessage, confirmButtonText, cancelButtonText
 * @returns {Promise<{ value: string }>}
 */
export function openPrompt(promptMessage, titleOrOptions, options = {}) {
  if (pendingResolve || pendingReject) {
    pendingReject?.(new Error('Prompt already open'));
    pendingResolve = pendingReject = null;
  }

  // Normalize: $prompt(message, options) or $prompt(message, title, options)
  const secondIsOptions =
    titleOrOptions &&
    typeof titleOrOptions === 'object' &&
    !Array.isArray(titleOrOptions) &&
    (titleOrOptions.confirmButtonText !== undefined ||
      titleOrOptions.inputValue !== undefined ||
      titleOrOptions.inputPattern !== undefined);
  const opts = secondIsOptions ? titleOrOptions : options;
  const actualTitle = secondIsOptions ? 'Prompt' : (titleOrOptions ?? 'Prompt');

  promptState.title = actualTitle;
  promptState.promptMessage = promptMessage;
  promptState.inputValue = opts.inputValue ?? '';
  promptState.inputPlaceholder = opts.inputPlaceholder ?? '';
  promptState.confirmText = opts.confirmButtonText ?? 'OK';
  promptState.cancelText = opts.cancelButtonText ?? 'Cancel';
  promptState.inputPattern = opts.inputPattern ?? null;
  promptState.inputErrorMessage = opts.inputErrorMessage ?? 'Invalid value';
  promptState.inputError = '';
  promptState.visible = true;

  return new Promise((resolve, reject) => {
    pendingResolve = resolve;
    pendingReject = reject;
  });
}

export function resolvePrompt(value) {
  if (pendingResolve) {
    pendingResolve({ value });
  }
  pendingResolve = null;
  pendingReject = null;
  promptState.visible = false;
  promptState.inputValue = '';
  promptState.inputError = '';
}

export function rejectPrompt() {
  if (pendingReject) {
    pendingReject();
  }
  pendingResolve = null;
  pendingReject = null;
  promptState.visible = false;
  promptState.inputValue = '';
  promptState.inputError = '';
}

export function setPromptValidationError(message) {
  promptState.inputError = message;
}

export const promptStore = {
  state: promptState,
  open: openPrompt,
  resolve: resolvePrompt,
  reject: rejectPrompt,
  setValidationError: setPromptValidationError,
};

export default {
  install(app) {
    app.config.globalProperties.$prompt = function (
      promptMessage,
      title,
      options
    ) {
      return openPrompt(promptMessage, title, options);
    };
  },
};
