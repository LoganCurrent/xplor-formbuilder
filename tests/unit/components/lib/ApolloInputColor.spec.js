import { render, cleanup } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import ApolloInputColor from '@/components/lib/ApolloInputColor.vue';

describe('ApolloInputColor.vue', () => {
  let mocksOpts;

  beforeEach(async () => {
    jest.clearAllMocks();

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('rendering', () => {
    it('renders xpl-input with type="color"', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          value: '#ff0000',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveAttribute('type', 'color');
    });

    it('renders without errors when v-model is empty', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: '',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveAttribute('value', '');
    });

    it('prefixes bare 6-digit hex with # for type=color', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: 'ed1d83',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveAttribute('value', '#ed1d83');
    });

    it('handles rgb values', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: 'rgb(74, 74, 74)',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveAttribute('value', 'rgb(74, 74, 74)');
    });

    it('accepts 4-character hex values like #RGBA', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: '#F009',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveAttribute('value', 'rgba(255, 0, 0, 0.600)');
    });

    it('rejects "transparent" as an unparseable color value', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: 'transparent',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).not.toHaveAttribute('value');
    });

    it('rejects CSS keyword color values like "none"', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: 'none',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).not.toHaveAttribute('value');
    });

    it('passes through valid 6-digit hex with #', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: '#000000',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveAttribute('value', '#000000');
    });

    it('passes through valid 8-digit hex with #', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: '#ff000080',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveAttribute('value', '#ff000080');
    });

    it('passes through rgba values', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: 'rgba(255, 0, 0, 0.5)',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveAttribute('value', 'rgba(255, 0, 0, 0.5)');
    });

    it('passes through hsl values', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: 'hsl(120, 100%, 50%)',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveAttribute('value', 'hsl(120, 100%, 50%)');
    });

    it('accepts 3-character hex values like #RGB', async () => {
      const { container } = render(ApolloInputColor, {
        props: {
          modelValue: '#F00',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();
      expect(xplInput).toHaveAttribute('value', 'rgba(255, 0, 0, 1)');
    });
  });

  describe('event handling', () => {
    it('one valueChange emits change, input, and update:modelValue exactly once each', async () => {
      const { container, emitted } = render(ApolloInputColor, {
        props: {
          modelValue: '#ff0000',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();

      // xpl-input type=color forwards inner picker updates as valueChange, not inputChange
      xplInput.dispatchEvent(
        new CustomEvent('valueChange', {
          detail: '#00ff00',
        })
      );

      expect(emitted()['update:modelValue']).toHaveLength(1);
      expect(emitted().input).toHaveLength(1);
      expect(emitted().change).toHaveLength(1);

      expect(emitted()['update:modelValue'][0][0]).toEqual('#00ff00');
      expect(emitted().input[0][0]).toEqual('#00ff00');
      expect(emitted().change[0][0]).toEqual('#00ff00');
    });

    it('emits update:modelValue with # when modelValue is bare hex and xpl-input reports #', async () => {
      const { container, emitted } = render(ApolloInputColor, {
        props: {
          modelValue: 'ff0000',
        },
        ...mocksOpts,
      });

      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toHaveAttribute('value', '#ff0000');

      // After normalize passes #ff0000 to xpl-input, the picker emits the hashed value
      xplInput.dispatchEvent(
        new CustomEvent('valueChange', {
          detail: '#ff0000',
        })
      );

      expect(emitted()['update:modelValue']).toHaveLength(1);
      expect(emitted()['update:modelValue'][0][0]).toBe('#ff0000');
    });
  });
});
