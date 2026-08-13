import { ref } from 'vue';
import {
  toMessageString,
  Message,
  MessageVariant,
} from '@/utils/message-parser';

type AddToastOptions = {
  variant: MessageVariant;
  title: Message;
  toastTitle: string;
  caption?: string | Message;
  timeout: number;
};

let toastState = null;

/**
 * Singleton toast API. Only App.vue should render <ApolloToast> for the returned toasts;
 * other components must call useToast() only for addToast/dismissToast, not to render toasts
 * (otherwise the same toast would render once per component).
 */
export function useToast() {
  if (!toastState) {
    const toasts = ref([]);
    const dismissToast = (id) => {
      const toDismiss = toasts.value.findIndex((t) => t.id === id);
      if (toDismiss !== -1) {
        clearTimeout(toasts.value[toDismiss].dismissHandler);
        const updatedToasts = [...toasts.value];
        updatedToasts.splice(toDismiss, 1);
        toasts.value = updatedToasts;
      }
    };
    const addToast = ({
      variant = 'success',
      title = '',
      toastTitle = '',
      caption = '',
      timeout = 8000,
    }: AddToastOptions) => {
      const id = Date.now() + Math.random();
      toasts.value.push({
        id,
        variant,
        title: toMessageString(variant, title),
        toastTitle,
        caption: caption ? toMessageString(variant, caption) : '',
        timeout,
        dismissHandler: setTimeout(() => dismissToast(id), timeout),
      });
      return id;
    };
    toastState = { toasts, addToast, dismissToast };
  }
  return toastState;
}
