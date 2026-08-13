import { fireEvent, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { mount } from '@vue/test-utils';
import CreditPackageExpirationMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/CreditPackageExpirationMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('CreditPackageExpirationMT.vue', () => {
  let wrapper;

  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'credit-package-expiration-uuid',
      name: 'Credit Package Expiration',
      description: '',
      vendor: 'marianatek',
    },
    editedRule: null,
    cancelProps: { label: 'Back', onClick: jest.fn() },
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/credits': {
        credits: [
          { id: '5555', name: 'Package 1' },
          { id: '3', name: 'Package 2' },
        ],
      },
    });
  });

  const renderComponent = () => {
    const mocksOpts = createDefaultMocks({
      featureFlags: { newCustomAutomationSegment: true },
    });
    wrapper = mount(CreditPackageExpirationMT, {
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

  it('Renders enabled Save Condition button after timeframe is selecteed with Any package option preselected', async () => {
    renderComponent();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);
    await screen.findByText('IN THE PAST');

    const withinTheLast = await screen.findByLabelText('Within the last');
    fireEvent.click(withinTheLast);

    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });

  it('Renders enabled Save Condition button after package selection with time frame preselected', async () => {
    renderComponent();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);
    await screen.findByText('IN THE PAST');

    const withinTheLast = await screen.findByLabelText('Within the last');
    fireEvent.click(withinTheLast);

    const specificTypes = await screen.findByLabelText(
      'Specific types of credit packages'
    );
    fireEvent.click(specificTypes);

    await screen.findByText('Which Credit Package?');
    expect(saveBtn).toBeDisabled();
    expect(await screen.findByLabelText('Any credit package')).toBeChecked();

    const lessThan = await screen.findByLabelText('Less Than');
    fireEvent.click(lessThan);
    await waitFor(() => expect(saveBtn).not.toBeDisabled());

    const specificPackages = await screen.findByLabelText(
      'Specific credit package(s)'
    );
    fireEvent.click(specificPackages);
    await nextTick();
    await flushPromises();
    await waitFor(() => {
      expect(screen.getByTestId('sidebar-footer-save-button')).toBeDisabled();
    });

    // Filterable ApolloSelect options are not reliably queryable in JSDOM (web components).
    // Selecting a package is equivalent to setting the bound multiselect state.
    await wrapper.setData({
      selectedPackages: [{ id: '5555', name: 'Package 1' }],
    });
    await nextTick();

    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });
});
