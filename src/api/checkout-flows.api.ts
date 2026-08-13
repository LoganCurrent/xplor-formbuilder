import authAxios from './AuthAxios';

export interface CheckoutFlowChildAccountsParams {
  query?: string;
  page: number;
  per_page: number;
}

export interface SyncChildAccountsPayload {
  sync?: boolean;
  [key: string]: unknown;
}

export const HqSyncMgmt = {
  /**
   * Get all the child accounts where the HQ Checkout Flow can be synced
   */
  childAccounts: async (
    hqCheckoutFlowId: number,
    params: CheckoutFlowChildAccountsParams
  ): Promise<unknown> => {
    const response = await authAxios.get(
      `/checkout-flows/${hqCheckoutFlowId}/access-management`,
      { params }
    );
    return response.data;
  },

  /**
   * Sync all the child accounts with the mentioned IDs
   * if the ID is singular, the operation will be sync and will immediately return the status
   * if the ID is plural, the operation will be async and will return a tracking id
   */
  syncChildAccounts: async (
    hqCheckoutFlowId: number,
    childAccountIds: number[],
    payload: SyncChildAccountsPayload
  ): Promise<unknown> => {
    const body: {
      account_ids: number[];
      sync?: boolean;
      [key: string]: unknown;
    } = {
      account_ids: childAccountIds,
      ...payload,
    };
    if (!body.sync) body.sync = false;
    const response = await authAxios.post(
      `/checkout-flows/${hqCheckoutFlowId}/sync-child`,
      body
    );
    return response.data;
  },

  /**
   * Get sync status for a (bulk) sync operation, using the tracking ID (Short polling)
   */
  getSyncStatus: async (reqTrackingId: number): Promise<unknown> => {
    const response = await authAxios.get(`/checkout-flows/sync-status`, {
      params: {
        request_tracking_id: reqTrackingId,
      },
    });
    return response.data;
  },
};

const CheckoutFlowsAPI = {
  HqSyncMgmt,
};

export default CheckoutFlowsAPI;
