import { createApp, defineComponent } from 'vue';
import * as toastModule from '@/utils/useToast';
import apolloMessagePlugin from '@/utils/apollo-message-plugin';

const mockAddToast = jest.fn(() => 1);

const TestHost = defineComponent({ template: '<div />' });

describe('apollo-message-plugin', () => {
  let useToastSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    useToastSpy = jest.spyOn(toastModule, 'useToast').mockReturnValue({
      toasts: { value: [] },
      addToast: mockAddToast,
      dismissToast: jest.fn(),
    } as unknown as ReturnType<typeof toastModule.useToast>);
  });

  afterEach(() => {
    useToastSpy.mockRestore();
  });

  it('throws when install() is not given a Vue 3 app', () => {
    expect(() =>
      (apolloMessagePlugin as { install: (app: unknown) => void }).install(null)
    ).toThrow(/ApolloMessagePlugin/);
  });

  it('install registers $message on globalProperties', () => {
    const app = createApp(TestHost);
    app.use(apolloMessagePlugin);
    expect(typeof app.config.globalProperties.$message).toBe('function');
  });

  it.each([
    ['success', 'success', 'Hello'],
    ['warning', 'warning', 'Careful'],
    ['error', 'warning', 'Failed'],
    [undefined, 'neutral', 'Info'],
  ] as const)(
    'maps type %p to variant %p and passes string message as title',
    (type, expectedVariant, body) => {
      const app = createApp(TestHost);
      app.use(apolloMessagePlugin);
      const $message = app.config.globalProperties.$message as (opts: {
        type?: string;
        message?: string;
      }) => void;
      $message({ type, message: body });
      expect(mockAddToast).toHaveBeenCalledWith({
        variant: expectedVariant,
        title: body,
        caption: '',
        timeout: 5000,
      });
    }
  );

  it('passes object message through toMessageString before addToast', () => {
    const app = createApp(TestHost);
    app.use(apolloMessagePlugin);
    const $message = app.config.globalProperties.$message as (opts: {
      type?: string;
      message?: { message: string };
    }) => void;
    const payload = { message: 'From API' };
    $message({ type: 'error', message: payload });
    expect(mockAddToast).toHaveBeenCalledWith({
      variant: 'warning',
      title: {
        message: 'From API',
      },
      caption: '',
      timeout: 5000,
    });
  });

  it('passes caption to addToast when provided', () => {
    const app = createApp(TestHost);
    app.use(apolloMessagePlugin);
    const $message = app.config.globalProperties.$message as (opts: {
      type?: string;
      message?: string;
      caption?: string;
    }) => void;
    $message({
      type: 'error',
      message: 'Save failed',
      caption: 'Try again later',
    });
    expect(mockAddToast).toHaveBeenCalledWith({
      variant: 'warning',
      title: 'Save failed',
      caption: 'Try again later',
      timeout: 5000,
    });
  });

  it('defaults caption to empty string when omitted', () => {
    const app = createApp(TestHost);
    app.use(apolloMessagePlugin);
    const $message = app.config.globalProperties.$message as (opts: {
      type?: string;
      message?: string;
    }) => void;
    $message({ type: 'success', message: 'Saved' });
    expect(mockAddToast).toHaveBeenCalledWith(
      expect.objectContaining({ caption: '' })
    );
  });
});
