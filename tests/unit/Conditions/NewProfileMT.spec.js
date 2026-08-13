import { fireEvent, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { mount } from '@vue/test-utils';
import NewProfileMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/NewProfileMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('NewProfileMT.vue ', () => {
  let wrapper;

  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'new-profile-uuid',
      name: 'New Profile',
      description: '',
      vendor: 'marianatek',
    },
    editedRule: null,
    cancelProps: { label: 'Back', onClick: jest.fn() },
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/linked-locations': {
        locations: [{ name: 'Yoga', id: 123 }],
      },
    });
  });

  const renderComponent = () => {
    const mocksOpts = createDefaultMocks({
      featureFlags: { newCustomAutomationSegment: true },
    });
    wrapper = mount(NewProfileMT, {
      attachTo: document.body,
      props: defaultProps,
      ...mocksOpts,
    });
    return wrapper;
  };

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    wrapper.unmount();
    wrapper = undefined;
  });

  it('Renders enabled Save Condition button only when timeframe is selected with preselected Any location', async () => {
    renderComponent();

    // Check that Any location is preselected
    const anyLocationRadio = await screen.findByLabelText(
      'Any location in my account'
    );
    expect(anyLocationRadio).toBeChecked();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    const relativeRadio = await screen.findByLabelText('Relative to today');
    expect(relativeRadio).toBeInTheDocument();
    fireEvent.click(relativeRadio);

    const exactlyRadio = await screen.findByLabelText('Exactly');
    expect(exactlyRadio).toBeInTheDocument();
    fireEvent.click(exactlyRadio);

    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });
  });

  it('Renders enabled Save Condition button when all information for specific new profile are selected', async () => {
    renderComponent();

    const relativeRadio = await screen.findByLabelText('Relative to today');
    expect(relativeRadio).toBeInTheDocument();
    fireEvent.click(relativeRadio);

    const exactlyRadio = await screen.findByLabelText('Exactly');
    expect(exactlyRadio).toBeInTheDocument();
    fireEvent.click(exactlyRadio);

    const specificLocationRadio = await screen.findByLabelText(
      'Specific location(s) in my account'
    );
    expect(specificLocationRadio).toBeInTheDocument();
    fireEvent.click(specificLocationRadio);

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    // Filterable ApolloSelect options are not reliably queryable in JSDOM (web components).
    // Selecting a location is equivalent to setting the bound multiselect state.
    await flushPromises();
    await wrapper.setData({
      selectedHomeLocations: [{ name: 'Yoga', id: 123 }],
    });
    await nextTick();

    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });
  });
});
