describe('useToast', () => {
  let useToast: typeof import('@/utils/useToast').useToast;

  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    useToast = require('@/utils/useToast').useToast;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns shared singleton state', () => {
    const a = useToast();
    const b = useToast();
    expect(a).toBe(b);
    expect(a.toasts).toBeDefined();
    expect(a.addToast).toBeDefined();
    expect(a.dismissToast).toBeDefined();
  });

  it('addToast appends a toast with string title parsed through message-parser', () => {
    const { toasts, addToast } = useToast();
    addToast({
      variant: 'success',
      title: 'Saved',
      toastTitle: '',
      caption: '',
      timeout: 8000,
    });
    expect(toasts.value).toHaveLength(1);
    expect(toasts.value[0].variant).toBe('success');
    expect(toasts.value[0].title).toBe('Saved');
    expect(toasts.value[0].toastTitle).toBe('');
    expect(toasts.value[0].caption).toBe('');
  });

  it('dismissToast removes the toast and clears its timeout', () => {
    const { toasts, addToast, dismissToast } = useToast();
    const id = addToast({
      variant: 'neutral',
      title: 'x',
      toastTitle: '',
      caption: '',
      timeout: 60_000,
    });
    expect(toasts.value).toHaveLength(1);
    dismissToast(id);
    expect(toasts.value).toHaveLength(0);
  });

  it('auto-dismisses after timeout', () => {
    const { toasts, addToast } = useToast();
    addToast({
      variant: 'warning',
      title: 'go',
      toastTitle: '',
      caption: '',
      timeout: 1000,
    });
    expect(toasts.value).toHaveLength(1);
    jest.advanceTimersByTime(1000);
    expect(toasts.value).toHaveLength(0);
  });
});
