import { render, screen, waitFor } from '@testing-library/vue';

import ConfirmDeleteMergeTagModal from '@/components/Settings/ConfirmDeleteMergeTagModal.vue';
import { createComponentStubs, createDefaultMocks } from 'tests/test-helpers';

describe('ConfirmDeleteMergeTagModal.vue', () => {
  let wrapper;

  const renderComponent = () => {
    wrapper = render(ConfirmDeleteMergeTagModal, {
      propsData: {
        mergeTag: { label: 'Test Tag' },
        tab: 'franchise',
      },
      ...createDefaultMocks(),
      stubs: createComponentStubs(),
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    // Clean up any existing wrapper
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  describe('Component initialization', () => {
    it('should render the xpl-modal', async () => {
      renderComponent();

      const modalTitle = await screen.findByText('Delete Merge Tag');
      expect(modalTitle).toBeInTheDocument();

      await waitFor(() => {
        const header = modalTitle.closest('.xpl-modal__header');
        expect(header).toBeTruthy();
        expect(header).toHaveClass('xpl-modal__header');
      });
    });
  });
});
