import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import {
  activateCheckoutFlow,
  archiveCheckoutFlow,
  checkoutFlowAbandonAllTimeContacts,
  checkoutFlowInsights,
  checkoutFlowPurchasesAllTimeContacts,
  checkoutFlowRecoveredAllTimeContacts,
  checkoutFlows,
  createCheckoutFlow,
  deleteCheckoutFlow,
  getCheckoutFlow,
  getCheckoutFlowPricingOptions,
  getCheckoutFlowStats,
  getChildAccountsDailyLandingPageSales,
  getChildAccountsTotalDailyLandingPageSales,
  getDailyRevenue,
  getLandingPageTemplatePreview,
  getLandingPageTemplates,
  getRequiredFields,
  publishCheckoutFlow,
  unpublishCheckoutFlow,
  unarchiveCheckoutFlow,
  updateCheckoutFlow,
  uploadDefaultCheckoutFlow,
  uploadImageCheckoutFlow,
} from '@/api/checkout-flows.legacy.api';

jest.mock('@/api/AuthAxios');

const checkoutFlow = {
  id: 1,
  uuid: 'flow-uuid',
  name: 'Test Landing Page',
};

function axiosResponse<T>(data: T) {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as AxiosError['config'],
  };
}

describe('checkout-flows.legacy.api', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('getDailyRevenue returns response.data', async () => {
    const response = { stats: { total_amount: 1000 } };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(getDailyRevenue()).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/daily-revenue'
    );
  });

  it('createCheckoutFlow posts payload and returns response.data', async () => {
    const payload = { name: 'New Page' };
    const response = { checkoutflow: checkoutFlow };
    jest.mocked(authAxios.post).mockResolvedValueOnce(axiosResponse(response));

    await expect(createCheckoutFlow(payload)).resolves.toEqual(response);
    expect(authAxios.post).toHaveBeenCalledWith('checkout-flows', payload);
  });

  it('checkoutFlows passes params and returns response.data', async () => {
    const response = { checkoutflows: [checkoutFlow] };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(checkoutFlows({ archived: true })).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith('checkout-flows', {
      params: { archived: true },
    });
  });

  it('getCheckoutFlow fetches by id and returns response.data', async () => {
    const response = { checkoutflow: checkoutFlow };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(getCheckoutFlow(1)).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith('checkout-flows/1');
  });

  it('publishCheckoutFlow posts payload and returns response.data', async () => {
    const payload = { checkoutflow_id: 1 };
    const response = 'Published';
    jest.mocked(authAxios.post).mockResolvedValueOnce(axiosResponse(response));

    await expect(publishCheckoutFlow(payload)).resolves.toEqual(response);
    expect(authAxios.post).toHaveBeenCalledWith(
      'checkout-flows/publish',
      payload
    );
  });

  it('unpublishCheckoutFlow posts payload and returns response.data', async () => {
    const payload = { checkoutflow_id: 1 };
    const response = 'Unpublished';
    jest.mocked(authAxios.post).mockResolvedValueOnce(axiosResponse(response));

    await expect(unpublishCheckoutFlow(payload)).resolves.toEqual(response);
    expect(authAxios.post).toHaveBeenCalledWith(
      'checkout-flows/unpublish',
      payload
    );
  });

  it('updateCheckoutFlow puts payload and returns response.data', async () => {
    const payload = { settings: { name: 'Updated' } };
    const response = { message: 'Updated' };
    jest.mocked(authAxios.put).mockResolvedValueOnce(axiosResponse(response));

    await expect(updateCheckoutFlow(payload, 1)).resolves.toEqual(response);
    expect(authAxios.put).toHaveBeenCalledWith('checkout-flows/1', payload);
  });

  it('uploadImageCheckoutFlow posts form data and returns response.data', async () => {
    const formData = new FormData();
    const response = { url: 'https://assets.example/logo.png' };
    jest.mocked(authAxios.post).mockResolvedValueOnce(axiosResponse(response));

    await expect(uploadImageCheckoutFlow(formData)).resolves.toEqual(response);
    expect(authAxios.post).toHaveBeenCalledWith(
      'checkout-flows/upload-image',
      formData
    );
  });

  it('uploadDefaultCheckoutFlow posts form data and returns response.data', async () => {
    const formData = new FormData();
    const response = 'Logo uploaded';
    jest.mocked(authAxios.post).mockResolvedValueOnce(axiosResponse(response));

    await expect(uploadDefaultCheckoutFlow(formData)).resolves.toEqual(response);
    expect(authAxios.post).toHaveBeenCalledWith(
      'checkout-flows/upload-default',
      formData
    );
  });

  it('getCheckoutFlowPricingOptions returns response.data', async () => {
    const response = { pricing_options: [{ id: 1, name: 'Option' }] };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(getCheckoutFlowPricingOptions()).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/pricing-options'
    );
  });

  it('deleteCheckoutFlow deletes by id and returns response.data', async () => {
    const response = { message: 'Deleted' };
    jest.mocked(authAxios.delete).mockResolvedValueOnce(axiosResponse(response));

    await expect(deleteCheckoutFlow(1)).resolves.toEqual(response);
    expect(authAxios.delete).toHaveBeenCalledWith('checkout-flows/1');
  });

  it('archiveCheckoutFlow posts checkoutflow_id and returns response.data', async () => {
    const response = { message: 'Archived' };
    jest.mocked(authAxios.post).mockResolvedValueOnce(axiosResponse(response));

    await expect(archiveCheckoutFlow(1)).resolves.toEqual(response);
    expect(authAxios.post).toHaveBeenCalledWith('checkout-flows/archive', {
      checkoutflow_id: 1,
    });
  });

  it('unarchiveCheckoutFlow posts checkoutflow_id and returns response.data', async () => {
    const response = { message: 'Unarchived' };
    jest.mocked(authAxios.post).mockResolvedValueOnce(axiosResponse(response));

    await expect(unarchiveCheckoutFlow(1)).resolves.toEqual(response);
    expect(authAxios.post).toHaveBeenCalledWith('checkout-flows/unarchive', {
      checkoutflow_id: 1,
    });
  });

  it('getLandingPageTemplates returns response.data', async () => {
    const response = { templates: [{ id: 12, name: 'Default' }] };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(getLandingPageTemplates()).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith('checkout-flows/templates');
  });

  it('getLandingPageTemplatePreview transforms html and returns string', async () => {
    const payload = {
      checkoutflow_uuid: 'flow-uuid',
      template_id: 12,
    };
    jest.mocked(authAxios.post).mockResolvedValueOnce(
      axiosResponse({
        html: '<div>/prod/{{ subdomain }}</div>',
      })
    );

    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';

    await expect(
      getLandingPageTemplatePreview(payload, 'myshop')
    ).resolves.toEqual('<div>/staging/myshop</div>');
    expect(authAxios.post).toHaveBeenCalledWith(
      'checkout-flows/preview',
      payload
    );

    process.env.NODE_ENV = originalEnv;
  });

  it('getRequiredFields passes refresh param and returns response.data', async () => {
    const response = {
      fields: [{ id: 1, name: 'First Name', required: true }],
    };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(getRequiredFields(true)).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/required-fields',
      { params: { refresh: true } }
    );
  });

  it('activateCheckoutFlow posts payload and returns response.data', async () => {
    const payload = { account_id: 1234 };
    const response = { message: 'Activated' };
    jest.mocked(authAxios.post).mockResolvedValueOnce(axiosResponse(response));

    await expect(activateCheckoutFlow(payload)).resolves.toEqual(response);
    expect(authAxios.post).toHaveBeenCalledWith(
      'checkout-flows/activate',
      payload
    );
  });

  it('getCheckoutFlowStats returns response.data', async () => {
    const response = {
      stats: { amount: 100, incomplete: 5, recovered: 25 },
    };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(getCheckoutFlowStats(1)).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith('checkout-flows/1/stats');
  });

  it('checkoutFlowInsights returns csv string response.data', async () => {
    const response = 'uuid,name\n1,Test';
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(checkoutFlowInsights(1)).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith('checkout-flows/1/insights');
  });

  it('checkoutFlowPurchasesAllTimeContacts passes page param', async () => {
    const response = {
      contacts: { data: [{ uuid: 'c-1', email: 'a@b.com' }] },
    };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(checkoutFlowPurchasesAllTimeContacts(1, 2)).resolves.toEqual(
      response
    );
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/1/all-time-contacts',
      { params: { page: 2 } }
    );
  });

  it('checkoutFlowAbandonAllTimeContacts passes page param', async () => {
    const response = { contacts: { data: [] } };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(checkoutFlowAbandonAllTimeContacts(1, 3)).resolves.toEqual(
      response
    );
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/1/all-time-abandon-contacts',
      { params: { page: 3 } }
    );
  });

  it('checkoutFlowRecoveredAllTimeContacts passes page param', async () => {
    const response = { contacts: { data: [] } };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(checkoutFlowRecoveredAllTimeContacts(1, 4)).resolves.toEqual(
      response
    );
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/1/all-time-recovered-contacts',
      { params: { page: 4 } }
    );
  });

  it('getChildAccountsDailyLandingPageSales omits sort params when incomplete', async () => {
    const response = {
      data: [{ account_name: 'A', daily_sales_amount: 10 }],
      pagination: {
        total: 1,
        page_size: 10,
        last_page: 1,
        current_page: 1,
      },
    };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(
      getChildAccountsDailyLandingPageSales(1, 10, 'name', null)
    ).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/child-accounts-daily-sales',
      {
        params: {
          page: 1,
          limit: 10,
          sort_field: undefined,
          order: undefined,
        },
      }
    );
  });

  it('getChildAccountsDailyLandingPageSales passes sort params when provided', async () => {
    const response = {
      data: [],
      pagination: {
        total: 0,
        page_size: 10,
        last_page: 1,
        current_page: 1,
      },
    };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(
      getChildAccountsDailyLandingPageSales(2, 25, 'account_name', 'asc')
    ).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/child-accounts-daily-sales',
      {
        params: {
          page: 2,
          limit: 25,
          sort_field: 'account_name',
          order: 'asc',
        },
      }
    );
  });

  it('getChildAccountsTotalDailyLandingPageSales returns response.data', async () => {
    const response = { stats: { total_amount: 500 } };
    jest.mocked(authAxios.get).mockResolvedValueOnce(axiosResponse(response));

    await expect(
      getChildAccountsTotalDailyLandingPageSales()
    ).resolves.toEqual(response);
    expect(authAxios.get).toHaveBeenCalledWith(
      'checkout-flows/child-accounts-total-daily-sales'
    );
  });
});
