import { useToast } from '@/utils/useToast';
import { MessageVariant, Message } from '@/utils/message-parser';

type MessageOptions = {
  type?: MessageVariant | 'error';
  message?: Message;
  caption?: string;
};

const DEFAULT_TIMEOUT = 5000;

function addMessage(
  variant: MessageVariant,
  message: Message,
  caption?: string
) {
  const { addToast } = useToast();
  return addToast({
    variant,
    title: message,
    caption,
    timeout: DEFAULT_TIMEOUT,
  });
}

export default {
  install(app) {
    if (!app?.config?.globalProperties) {
      throw new Error(
        'ApolloMessagePlugin: install() did not receive a valid Vue 3 app instance. ' +
          'Ensure ApolloComponents is used via app.use() after createApp().'
      );
    }
    const $message = function ({ type, message, caption }: MessageOptions) {
      const variant =
        type === 'error' || type === 'warning'
          ? 'warning'
          : type === 'success'
            ? 'success'
            : 'neutral';

      return addMessage(variant, message, caption ?? '');
    };

    app.config.globalProperties.$message = $message;
  },
};
