import { render, screen, waitFor } from '@testing-library/vue';
import CreateAutomationSegment from '@/components/Campaigns/Campaign/CreateAutomationSegment';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

describe('CreateAutomationSegment.vue', () => {
  let wrapper;

  beforeEach(async () => {
    jest.clearAllMocks();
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

  const renderComponent = ({
    featureFlagsOverrides = {},
    stateOverrides = {},
    gettersOverrides = {},
    propsData = {},
  } = {}) => {
    wrapper = render(CreateAutomationSegment, {
      ...createDefaultMocks({
        featureFlags: { ...featureFlagsOverrides },
        getters: { ...gettersOverrides },
        state: { ...stateOverrides },
      }),
      stubs: ['router-view'],
      propsData: {
        openSidebar: jest.fn(),
        disabled: false,
        disabledReason: null,
        contact_list: [],
        ...propsData,
      },
    });
  };

  it('renders Apollo Tooltip around button', async () => {
    renderComponent({
      propsData: { disabled: true },
    });

    await flushPromises();

    const createButton = await screen.findByText('Create');
    expect(createButton).toBeInTheDocument();

    await waitFor(() => {
      const createButtonTooltip = createButton.closest(
        '.xpl-tooltip-container'
      );
      expect(createButtonTooltip).toBeTruthy();
    });
  });
});
