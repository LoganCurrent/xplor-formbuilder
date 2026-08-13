import Invoice from '@/components/Settings/Invoice.vue';
import authAxios from '@/api/AuthAxios';
import FileSaver from 'file-saver';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('file-saver', () => ({
  saveAs: jest.fn(),
}));

describe('Invoice.vue', () => {
  let routeGuardCallback;

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('downloads invoice via authAxios when route is entered', async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/billing/invoice/inv-123': { invoice: 'pdf-binary-content' },
    });

    await Invoice.beforeRouteEnter(
      { params: { invoiceId: 'inv-123' } },
      {},
      (cb) => {
        routeGuardCallback = cb;
      }
    );

    const mocksOpts = createDefaultMocks();
    const wrapper = mount(Invoice, {
      ...mocksOpts,
      propsData: { invoiceId: 'inv-123' },
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/billing/invoice/inv-123'
    );
    expect(FileSaver.saveAs).toHaveBeenCalled();
  });
});
