import { render, cleanup } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import ApolloInputTime from '@/components/lib/ApolloInputTime.vue';

describe('ApolloInputTime.vue', () => {
  let mocksOpts;

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.resetAllMocks();

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('rendering', () => {
    it('renders xpl-input with type="time"', async () => {
      const { container } = render(ApolloInputTime, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveProperty('type', 'time');
    });

    it('renders with default props', async () => {
      const { container } = render(ApolloInputTime, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveProperty('min', '00:00');
      expect(xplInput).toHaveProperty('max', '23:59');
      expect(xplInput).toHaveProperty('step', 30);
      expect(xplInput).toHaveProperty('timeFormat', '24h');
    });
  });

  describe('props', () => {
    it('passes min prop to xpl-input', async () => {
      const { container } = render(ApolloInputTime, {
        props: {
          min: '08:00',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveProperty('min', '08:00');
    });

    it('passes max prop to xpl-input', async () => {
      const { container } = render(ApolloInputTime, {
        props: {
          max: '17:00',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveProperty('max', '17:00');
    });

    it('passes step prop to xpl-input', async () => {
      const { container } = render(ApolloInputTime, {
        props: {
          step: 15,
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveProperty('step', 15);
    });

    it('passes timeFormat prop to xpl-input', async () => {
      const { container } = render(ApolloInputTime, {
        props: {
          timeFormat: '12h',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveProperty('timeFormat', '12h');
    });

    it('accepts 24h time format', async () => {
      const { container } = render(ApolloInputTime, {
        props: {
          timeFormat: '24h',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveProperty('timeFormat', '24h');
    });
  });

  describe('event handling', () => {
    it('emits change, input, and update:modelValue when valueChange fires', async () => {
      const { container, emitted } = render(ApolloInputTime, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();

      // Simulate the valueChange event from xpl-input
      const valueChangeEvent = new CustomEvent('valueChange', {
        detail: '14:30',
      });
      xplInput.dispatchEvent(valueChangeEvent);

      expect(emitted().change).toBeTruthy();
      expect(emitted().change[0][0]).toEqual('14:30');
      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toEqual('14:30');
      expect(emitted()['update:modelValue']).toBeTruthy();
      expect(emitted()['update:modelValue'][0][0]).toEqual('14:30');
    });

    it('emits blur event when blurEvent fires', async () => {
      const { container, emitted } = render(ApolloInputTime, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');

      const blurEvent = new CustomEvent('blurEvent', {
        detail: { target: xplInput },
      });
      xplInput.dispatchEvent(blurEvent);

      expect(emitted().blur).toBeTruthy();
    });

    it('forwards focus event', async () => {
      const { container, emitted } = render(ApolloInputTime, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');

      const focusEvent = new Event('focus');
      xplInput.dispatchEvent(focusEvent);

      expect(emitted().focus).toBeTruthy();
    });

    it('forwards keydown event', async () => {
      const { container, emitted } = render(ApolloInputTime, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');

      const keydownEvent = new KeyboardEvent('keydown', { key: 'Enter' });
      xplInput.dispatchEvent(keydownEvent);

      expect(emitted().keydown).toBeTruthy();
    });

    it('forwards keyup event', async () => {
      const { container, emitted } = render(ApolloInputTime, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');

      const keyupEvent = new KeyboardEvent('keyup', { key: 'Enter' });
      xplInput.dispatchEvent(keyupEvent);

      expect(emitted().keyup).toBeTruthy();
    });

    it('forwards keypress event', async () => {
      const { container, emitted } = render(ApolloInputTime, {
        props: {},
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');

      const keypressEvent = new KeyboardEvent('keypress', { key: 'a' });
      xplInput.dispatchEvent(keypressEvent);

      expect(emitted().keypress).toBeTruthy();
    });
  });

  describe('attribute forwarding', () => {
    it('forwards additional attributes to xpl-input', async () => {
      const { container } = render(ApolloInputTime, {
        props: {},
        attrs: {
          placeholder: 'Select time',
          disabled: true,
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveProperty('placeholder', 'Select time');
      expect(xplInput).toHaveProperty('disabled', true);
    });

    it('does not forward value attribute directly (handled separately)', async () => {
      const { container } = render(ApolloInputTime, {
        props: {},
        attrs: {
          value: '10:00',
          placeholder: 'Time',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      // value is omitted from attrs and set via ref
      expect(xplInput).toHaveProperty('placeholder', 'Time');
    });
  });
});
