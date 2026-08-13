import { HqSyncMgmt } from '@/api/checkout-flows.api';
import CheckoutFlowHqSyncManager from '@/components/CheckoutFlows/CheckoutFlowHqSyncManager.vue';
import { mount, shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import CheckoutFlowsMock from 'tests/mock-data/checkout-flows.mock';
import { createDefaultMocks } from 'tests/test-helpers';
jest.mock('@/api/checkout-flows.api', () => {
  const CheckoutFlowsMock = jest.requireActual(
    'tests/mock-data/checkout-flows.mock.js'
  ).default;

  return {
    HqSyncMgmt: {
      childAccounts: jest
        .fn()
        .mockResolvedValue({ accounts: CheckoutFlowsMock.hqSyncChilds }),
      getSyncStatus: jest.fn().mockResolvedValue(CheckoutFlowsMock.syncStatus),
      syncChildAccounts: jest
        .fn()
        .mockResolvedValue({ request_tracking_id: 123 }),
    },
  };
});

describe('HqSyncManager.vue', () => {
  const propsData = {
    hqCheckoutFlow: CheckoutFlowsMock.hq,
  };
  const mocksOpts = createDefaultMocks();

  afterEach(() => jest.clearAllMocks());
  it('Renders properly from default state', async () => {
    const wrapper = shallowMount(CheckoutFlowHqSyncManager, {
      propsData,
      ...mocksOpts,
    });

    expect(wrapper.exists()).toBeTruthy();
  });

  it('Shows sync progress indicator for bulk sync operation', async () => {
    const wrapper = mount(CheckoutFlowHqSyncManager, {
      propsData,
      ...mocksOpts,
    });

    await flushPromises();
    expect(wrapper.exists()).toBeTruthy();
    // console.log(wrapper.html());

    await wrapper.find('th.row-select .xpl-checkbox').setChecked();
    const snackbar = wrapper.find('[data-test-hq-sync-snackbar]');

    await snackbar.find('button.sync-all-button').trigger('click');
    expect(HqSyncMgmt.getSyncStatus).toHaveBeenCalled();

    await flushPromises();
    const progressIndicator = wrapper.find('[data-test-hq-sync-progress]');
    expect(progressIndicator.exists()).toBe(true);
  });
  it('has publish and unblish dropdown options', async () => {
    const wrapper = mount(CheckoutFlowHqSyncManager, {
      propsData,
      ...mocksOpts,
    });

    await flushPromises();
    expect(wrapper.exists()).toBeTruthy();

    const publishButton = wrapper.findComponent({ name: 'ApolloSelect' });
    expect(publishButton.exists()).toBe(true);
  });
});
