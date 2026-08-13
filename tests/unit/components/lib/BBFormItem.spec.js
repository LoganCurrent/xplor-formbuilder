import { render, cleanup } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import BBFormItem from '@/components/lib/BBFormItem.vue';

describe('BBFormItem.vue', () => {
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

    it('renders div element with bb-form-item class', () => {
      const { container } = render(BBFormItem, {
        ...mocksOpts,
      });

      expect(container.querySelector('div.bb-form-item')).toBeInTheDocument();
    });

    it('passes attributes to div element', () => {
      const { container } = render(BBFormItem, {
        ...mocksOpts,
        attrs: {
          id: 'test-form-item',
          'data-testid': 'form-item',
        },
      });

      const div = container.querySelector('div.bb-form-item');
      expect(div).toHaveAttribute('id', 'test-form-item');
      expect(div).toHaveAttribute('data-testid', 'form-item');
    });

    it('renders slot content inside div element', () => {
      const { container } = render(BBFormItem, {
        ...mocksOpts,
        slots: {
          default: '<input type="text" class="slot-input" />',
        },
      });

      const div = container.querySelector('div.bb-form-item');
      expect(div.querySelector('.slot-input')).toBeInTheDocument();
    });

    it('has bb-form-item class on the div element', () => {
      const { container } = render(BBFormItem, {
        ...mocksOpts,
      });

      const div = container.querySelector('div');
      expect(div.classList.contains('bb-form-item')).toBe(true);
    });
    it('forwards all attrs using v-bind="$attrs"', () => {
      const { container } = render(BBFormItem, {
        ...mocksOpts,
        attrs: {
          'data-testid': 'my-form-item',
          role: 'group',
          'aria-label': 'Form field',
        },
      });

      const div = container.querySelector('div.bb-form-item');
      expect(div).toHaveAttribute('data-testid', 'my-form-item');
      expect(div).toHaveAttribute('role', 'group');
      expect(div).toHaveAttribute('aria-label', 'Form field');
    });
  });
});
