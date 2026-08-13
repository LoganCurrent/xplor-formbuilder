import { render, cleanup, fireEvent } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import BBForm from '@/components/lib/BBForm.vue';

describe('BBForm.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('rendering', () => {
    beforeEach(() => {
      mocksOpts = createDefaultMocks();
    });

    it('renders native form element', () => {
      const { container } = render(BBForm, {
        ...mocksOpts,
      });

      expect(container.querySelector('form')).toBeInTheDocument();
    });

    it('passes attributes to native form element', () => {
      const { container } = render(BBForm, {
        ...mocksOpts,
        attrs: {
          id: 'test-form',
        },
      });

      const form = container.querySelector('form');
      expect(form).toHaveAttribute('id', 'test-form');
    });

    it('renders slot content inside native form element', () => {
      const { container } = render(BBForm, {
        ...mocksOpts,
        slots: {
          default: '<div class="slot-content">Form Content</div>',
        },
      });

      const form = container.querySelector('form');
      expect(form.querySelector('.slot-content')).toBeInTheDocument();
      expect(form.querySelector('.slot-content').textContent).toBe(
        'Form Content'
      );
    });

    it('calls submit handler when form is submitted', async () => {
      const submitHandler = jest.fn();

      const WrapperComponent = {
        components: { BBForm },
        template: `
          <BBForm @submit.prevent="onSubmit">
            <button type="submit">Submit</button>
          </BBForm>
        `,
        methods: {
          onSubmit() {
            submitHandler();
          },
        },
      };

      const { container } = render(WrapperComponent, {
        ...mocksOpts,
      });

      const form = container.querySelector('form');
      await fireEvent.submit(form);

      expect(submitHandler).toHaveBeenCalled();
    });

    it('forwards data attributes to native form element', () => {
      const { container } = render(BBForm, {
        ...mocksOpts,
        attrs: {
          'data-testid': 'my-form',
          autocomplete: 'off',
        },
      });

      const form = container.querySelector('form');
      expect(form).toHaveAttribute('data-testid', 'my-form');
      expect(form).toHaveAttribute('autocomplete', 'off');
    });

    it('forwards all attrs using v-bind="$attrs"', () => {
      const { container } = render(BBForm, {
        ...mocksOpts,
        attrs: {
          'data-testid': 'my-form',
          autocomplete: 'off',
          method: 'post',
        },
      });

      const form = container.querySelector('form');
      expect(form).toHaveAttribute('data-testid', 'my-form');
      expect(form).toHaveAttribute('autocomplete', 'off');
      expect(form).toHaveAttribute('method', 'post');
    });
  });
});
