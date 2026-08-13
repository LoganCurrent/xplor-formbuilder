import { render, waitFor, cleanup } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import ApolloInputDate from '@/components/lib/ApolloInputDate.vue';

describe('ApolloInputDate.vue', () => {
  let mocksOpts;

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.resetAllMocks();

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    cleanup();
    document
      .querySelectorAll('.flatpickr-calendar')
      .forEach((el) => el.remove());
  });

  it('renders input date properly and emits change when xpl-input fires valueChange', async () => {
    const { container, emitted } = render(ApolloInputDate, {
      props: {
        id: 'apollo-input-date-id',
        placeholder: 'Pick a date',
        value: '2025-07-22',
      },
      ...mocksOpts,
    });

    await waitFor(() => {
      const component = container.querySelector('xpl-input');
      expect(component).toBeInTheDocument();
      expect(component).toHaveAttribute('type', 'date');
    });

    const xplInput = container.querySelector('xpl-input');
    xplInput.dispatchEvent(
      new CustomEvent('valueChange', { detail: '2025-07-23' })
    );

    expect(emitted().change).toBeTruthy();
    expect(emitted().change[0][0]).toEqual('2025-07-23');
  });

  it('renders input date with range mode and emits parsed range when rangeSelected then valueChange fire', async () => {
    const { container, emitted } = render(ApolloInputDate, {
      props: {
        id: 'apollo-input-date-id',
        placeholder: 'Pick a date',
        value: ['2025-07-22', '2025-07-23'],
        mode: 'range',
      },
      ...mocksOpts,
    });

    await waitFor(() => {
      const component = container.querySelector('xpl-input');
      expect(component).toBeInTheDocument();
      expect(component).toHaveAttribute('type', 'date');
    });

    const xplInput = container.querySelector('xpl-input');
    xplInput.dispatchEvent(new CustomEvent('rangeSelected', { detail: {} }));
    xplInput.dispatchEvent(
      new CustomEvent('valueChange', {
        detail: '2025-07-01 to 2025-07-02',
      })
    );

    expect(emitted().change).toBeTruthy();
    expect(emitted().change[0][0]).toEqual(['2025-07-01', '2025-07-02']);
  });
});
