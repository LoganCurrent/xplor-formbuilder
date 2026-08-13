import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import StartsCreditPackageMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/StartsCreditPackageMT.vue';
import emitter from 'tiny-emitter/instance';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

const creditPackagesMock = [
  { id: '2', name: 'awesome package' },
  { id: '100', name: 'best package' },
];

const conditionProps = {
  editedRule: null,
  goalList: null,
  condition: {
    id: 1015,
    uuid: '928debf9-8856-41bf-8251-fbcb2776dd3c',
    name: 'Starts a Credit Package',
    description: 'Get all contacts who started a credit package.',
    long_description: 'Get all contacts who started a credit package.',
    category: 'visit',
    unique: false,
    vendor: 'marianatek',
    created_at: '2019-10-27 23:45:49',
    updated_at: '2019-10-27 23:45:49',
    deleted_at: null,
    real_time: false,
    is_logging_dev_version: false,
    run_dev_version_only: false,
    external_access_group_id: null,
  },
};

describe('StartsCreditPackageMT.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/credits': {
        credits: creditPackagesMock,
      },
    });
    emitter.emit = jest.fn();
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () =>
    render(StartsCreditPackageMT, {
      props: conditionProps,
      ...mocksOpts,
    });

  it('All credit packages are selected correctly', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.newCustomAutomationSegment = true;
    renderComponent();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);

    const exactly = await screen.findByLabelText('Exactly');
    fireEvent.click(exactly);

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeInTheDocument();
    expect(saveBtn).not.toBeDisabled();

    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(emitter.emit).toHaveBeenCalled();
    });
    const [eventName, payload] = emitter.emit.mock.calls[0];
    expect(eventName).toEqual('conditions_selection.commit');
    expect(payload.all_credit_packages).toBeTruthy();
    expect(payload.credit_packages.length).toEqual(0);
  });

  it('Specific credit packages are selected correctly', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.newCustomAutomationSegment = true;
    renderComponent();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);

    const exactly = await screen.findByLabelText('Exactly');
    fireEvent.click(exactly);

    const specificTypes = await screen.findByLabelText('Specific types');
    fireEvent.click(specificTypes);

    const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect).toBeInTheDocument();
    fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

    const creditPackage = await screen.findByText('awesome package');
    expect(creditPackage).toBeInTheDocument();
    fireEvent.click(creditPackage);

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeInTheDocument();
    expect(saveBtn).not.toBeDisabled();
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(emitter.emit).toHaveBeenCalled();
    });
    const [eventName, payload] = emitter.emit.mock.calls[1];
    expect(eventName).toEqual('conditions_selection.commit');
    expect(payload.all_credit_packages).toBeFalsy();
    expect(payload.credit_packages.length).toEqual(1);
    expect(payload.credit_package_option).toEqual('specific');
  });
});
