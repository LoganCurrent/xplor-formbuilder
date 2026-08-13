import { reactive } from 'vue';

/*
 * Reactive state for the confirm modal (Vue 3)
 */
const confirmState = reactive({
  visible: false,
  title: 'Confirm',
  message: '',
  confirmText: 'Continue',
  cancelText: 'Cancel',
  /**
   * If set, user must type this exact string to enable the confirm button (e.g. 'delete')
   * Example: verification: 'delete'
   */
  verification: null,
  /**
   * only warning is supported currently
   * Example: type: 'warning'
   */
  type: null,
});

let pendingResolve = null;
let pendingReject = null;

/**
 * Open the confirm modal and return a Promise.
 * Resolves when user clicks confirm, rejects when user cancels or closes.
 *
 * @param {string} message - Body text
 * @param {string} [title='Confirm'] - Modal title
 * @param {Object} [options] - { confirmButtonText, cancelButtonText, type, verification }
 *   - verification: string user must type to enable confirm (e.g. 'delete')
 * @returns {Promise<void>}
 */
export function openConfirm(message, title, options = {}) {
  if (pendingResolve || pendingReject) {
    pendingReject?.(new Error('Confirm already open'));
    pendingResolve = pendingReject = null;
  }

  confirmState.title = title ?? 'Confirm';
  confirmState.message = message;
  confirmState.confirmText = options.confirmButtonText ?? 'Continue';
  confirmState.cancelText = options.cancelButtonText ?? 'Cancel';
  confirmState.verification = options.verification ?? null;
  confirmState.type = options.type ?? null;
  confirmState.visible = true;

  return new Promise((resolve, reject) => {
    pendingResolve = resolve;
    pendingReject = reject;
  });
}

export function resolveConfirm() {
  if (pendingResolve) {
    pendingResolve();
  }
  pendingResolve = null;
  pendingReject = null;
  confirmState.visible = false;
  confirmState.verification = null;
  confirmState.type = null;
}

export function rejectConfirm() {
  if (pendingReject) {
    pendingReject();
  }
  pendingResolve = null;
  pendingReject = null;
  confirmState.visible = false;
  confirmState.verification = null;
  confirmState.type = null;
}

export const confirmStore = {
  state: confirmState,
  open: openConfirm,
  resolve: resolveConfirm,
  reject: rejectConfirm,
};

export default {
  install(app) {
    app.config.globalProperties.$confirm = function (message, title, options) {
      return openConfirm(message, title, options);
    };
  },
};
