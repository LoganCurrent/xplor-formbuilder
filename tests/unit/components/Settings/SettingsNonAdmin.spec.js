import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import Settings from '@/components/Settings/Settings.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('Settings.vue', () => {
  let wrapper;
  const mocksOpts = createDefaultMocks();

  const renderComponent = () => {
    wrapper = render(Settings, {
      ...mocksOpts,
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
    it('should not render Twilio Compliance missing permission modal if user is an admin', async () => {
      mocksOpts.mocks.$store.state.user.current_account.pivot.permission =
        'admin';
      renderComponent();

      const [twilioComplianceTab, modalTitle] =
        await screen.findAllByText('Twilio Compliance');

      fireEvent.click(twilioComplianceTab);
      await flushPromises();

      expect(modalTitle).not.toBeVisible();
    });

    it('should render Twilio Compliance missing permission modal if not an admin', async () => {
      mocksOpts.mocks.$store.state.user.current_account.pivot.permission = '';
      mocksOpts.mocks.$store.getters.isBrandBotAdmin = false;

      renderComponent();

      const [twilioComplianceTab, modalTitle] =
        await screen.findAllByText('Twilio Compliance');

      expect(twilioComplianceTab).toBeInTheDocument();

      fireEvent.click(twilioComplianceTab);
      await flushPromises();

      expect(modalTitle).toBeInTheDocument();
    });

    it('should render the xpl-modal', async () => {
      renderComponent();

      const [twilioComplianceTab, modalTitle] =
        await screen.findAllByText('Twilio Compliance');

      expect(twilioComplianceTab).toBeInTheDocument();

      fireEvent.click(twilioComplianceTab);
      await flushPromises();

      await waitFor(() => {
        const header = modalTitle.closest('.xpl-modal__header');
        expect(header).toHaveClass('xpl-modal__header');
      });
    });
  });
});
