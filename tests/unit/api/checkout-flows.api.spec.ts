import { afterEach, describe, expect, it, jest } from '@jest/globals';
import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import CheckoutFlowsAPI from '@/api/checkout-flows.api';

describe('@api/checkout-flows.api', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('retrieves all the child accounts data for access managements', async () => {
    const checkoutFlowId = 123;
    const queryParams = { per_page: 10, page: 1, query: 'test' };
    jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
      data: {
        per_page: '10',
        total: 1,
        current_page: 1,
        last_page: 1,
        next_page_url: '',
        data: [],
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });
    await CheckoutFlowsAPI.HqSyncMgmt.childAccounts(
      checkoutFlowId,
      queryParams
    );
    expect(authAxios.get).toHaveBeenCalledWith(
      `/checkout-flows/${checkoutFlowId}/access-management`,
      { params: queryParams }
    );
  });

  describe('HqSyncMgmt.syncChildAccounts', () => {
    it('when `sync` is omitted or falsy, sets sync to false then POSTs merged body to sync-child', async () => {
      const hqCheckoutFlowId = 123;
      const childAccountIds = [1, 2, 3];
      const payload = { access: 'STANDARD', publish: true };

      jest.spyOn(authAxios, 'post').mockResolvedValueOnce({
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });
      await CheckoutFlowsAPI.HqSyncMgmt.syncChildAccounts(
        hqCheckoutFlowId,
        childAccountIds,
        payload
      );
      expect(authAxios.post).toHaveBeenCalledWith(
        `/checkout-flows/${hqCheckoutFlowId}/sync-child`,
        {
          account_ids: childAccountIds,
          ...payload,
          sync: false,
        }
      );
    });

    it('when `sync` is truthy, skips assigning sync=false and POSTs body with sync unchanged', async () => {
      const hqCheckoutFlowId = 456;
      const childAccountIds = [10];
      const payload = { sync: true, publish: false };

      jest.spyOn(authAxios, 'post').mockResolvedValueOnce({
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as AxiosError['config'],
      });

      await CheckoutFlowsAPI.HqSyncMgmt.syncChildAccounts(
        hqCheckoutFlowId,
        childAccountIds,
        payload
      );

      expect(authAxios.post).toHaveBeenCalledWith(
        `/checkout-flows/${hqCheckoutFlowId}/sync-child`,
        {
          account_ids: childAccountIds,
          sync: true,
          publish: false,
        }
      );
    });
  });

  it('Gets sync status when tracking ID is sent', async () => {
    const trackingId = 123;
    jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });
    await CheckoutFlowsAPI.HqSyncMgmt.getSyncStatus(trackingId);
    expect(authAxios.get).toHaveBeenCalledWith(`/checkout-flows/sync-status`, {
      params: {
        request_tracking_id: trackingId,
      },
    });
  });
});
