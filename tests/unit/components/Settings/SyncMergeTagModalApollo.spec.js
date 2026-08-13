import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import SyncMergeTagModal from '@/components/Settings/SyncMergeTagModal.vue';
import { createComponentStubs, createDefaultMocks } from 'tests/test-helpers';

describe('SyncMergeTagModal.vue', () => {
  let wrapper;
  const mocksOpts = createDefaultMocks();

  const renderComponent = () => {
    wrapper = render(SyncMergeTagModal, {
      propsData: {
        visible: false,
        mergeTag: {
          identifier: 'test_tag',
          label: 'Test Tag',
          value: 'Test Value',
        },
      },
      ...mocksOpts,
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

      const [modalTitle] = await screen.findAllByText(
        'Sync Changes to Child Accounts?'
      );
      expect(modalTitle).toBeInTheDocument();

      await flushPromises();

      await waitFor(() => {
        const header = modalTitle.closest('.xpl-modal__header');
        expect(header).toHaveClass('xpl-modal__header');
      });
    });
  });
});
