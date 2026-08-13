import { render, fireEvent, waitFor, screen } from '@testing-library/vue';
import Forms from '@/components/Forms/Forms.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import * as api from '@/api';

jest.mock('@/api', () => ({
  getFormsSmall: jest.fn(),
}));

describe('Forms.vue', () => {
  beforeAll(() => {
    const forms = {
      current_page: 1,
      data: [
        {
          id: 11047,
          uuid: 'be5d88d1-2aaf-43a9-a959-571bb530f74a',
          name: 'HQ synced form',
          parent_form_id: 12345,
          access: 'READ_ONLY',
          updated_at: '2021-09-10 18:11:54',
          created_at: '2021-09-10 18:02:23',
        },
      ],
    };
    api.getFormsSmall.mockResolvedValue({ forms });
  });
  it('Case sensitive search input', async () => {
    const { container } = render(Forms, {
      propsData: {
        isWaiver: false,
      },
      ...createDefaultMocks(),
    });

    await waitFor(() => {
      const searchInput = container.querySelector(
        '[data-test-search-for-form] input'
      );
      expect(searchInput).toBeInTheDocument();
    });

    const searchInput = container.querySelector(
      '[data-test-search-for-form] input'
    );

    await fireEvent.update(searchInput, 'HQ SYNCED');
    await waitFor(() => {
      const filteredForms = container.querySelectorAll('.form-title-container');
      expect(filteredForms.length).toBe(1);
      expect(screen.getByText('HQ synced form')).toBeInTheDocument();
    });

    await fireEvent.update(searchInput, 'this must be a miss');
    await waitFor(() => {
      const filteredForms = container.querySelectorAll('.form-title-container');
      expect(filteredForms.length).toBe(0);
    });

    await fireEvent.update(searchInput, 'HQ SYNCED');
    await waitFor(() => {
      const filteredForms = container.querySelectorAll('.form-title-container');
      expect(filteredForms.length).toBe(1);
      expect(screen.getByText('HQ synced form')).toBeInTheDocument();
    });
  });
});
