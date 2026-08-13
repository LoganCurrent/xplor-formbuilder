import authAxios from './AuthAxios';

export interface ChildAccountsParams {
  query?: string;
  page: number;
  per_page: number;
}

/** Child account ids as sent to bulk HQ sync endpoints (numeric ids or string keys). */
export type ChildAccountIdList = readonly (number | string)[];

/** Used by HQ form embed / sync UIs (`accounts.data`, `accounts.total`). */
export interface ChildAccountsResponse {
  accounts: {
    data: unknown[];
    total?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export type ChildAccountAccess = 'STANDARD' | 'READ_ONLY';

export interface UpdateChildPayload {
  status?: boolean;
  access?: ChildAccountAccess;
}

export interface MessageResponse {
  message: string;
}

export interface GetAllChildsResponse {
  children: unknown[];
  [key: string]: unknown;
}

/** Response from check-archive (e.g. `total_count` for archived forms). */
export interface CheckArchivedResponse {
  total_count?: number;
  [key: string]: unknown;
}

export const HqSyncMgmt = {
  /**
   * Get all the child accounts where the HQ form can be synced
   */
  childAccounts: async (
    hqFormID: number,
    params: ChildAccountsParams
  ): Promise<ChildAccountsResponse> => {
    const response = await authAxios.get<ChildAccountsResponse>(
      `/forms/${hqFormID}/access-management`,
      { params }
    );
    return response.data;
  },

  /**
   * Sync the HQForm into the given child account
   */
  syncChildAccount: async (
    hqFormID: number,
    childAccountId: number
  ): Promise<MessageResponse> => {
    const response = await authAxios.post<MessageResponse>(
      `/forms/${hqFormID}/sync-child`,
      {
        child_account_id: childAccountId,
      }
    );
    return response.data;
  },

  /**
   * Sync all the child accounts with the mentioned IDs
   */
  syncChildAccountsBulk: async (
    hqFormID: number,
    childAccountIds: ChildAccountIdList
  ): Promise<MessageResponse> => {
    const response = await authAxios.post<MessageResponse>(
      `/forms/${hqFormID}/sync-child-bulk`,
      { child_account_ids: [...childAccountIds] }
    );
    return response.data;
  },

  /**
   * Check if any child accounts have archived forms
   */
  checkArchived: async (
    hqFormID: number,
    childAccountIds: ChildAccountIdList
  ): Promise<CheckArchivedResponse> => {
    const response = await authAxios.post<CheckArchivedResponse>(
      `/forms/${hqFormID}/check-archive`,
      { child_account_ids: [...childAccountIds] }
    );
    return response.data;
  },

  /**
   * Update a child account with id
   */
  updateChildAccount: async (
    hqFormID: number,
    childAccountId: number,
    payload: UpdateChildPayload
  ): Promise<MessageResponse> => {
    const response = await authAxios.post<MessageResponse>(
      `/forms/${hqFormID}/update-child-bulk`,
      {
        child_account_ids: [childAccountId],
        ...payload,
      }
    );
    return response.data;
  },

  /**
   * Update all child accounts with ids
   */
  updateChildAccountsBulk: async (
    hqFormID: number,
    childAccountIds: ChildAccountIdList,
    payload: UpdateChildPayload
  ): Promise<MessageResponse> => {
    const response = await authAxios.post<MessageResponse>(
      `/forms/${hqFormID}/update-child-bulk`,
      {
        child_account_ids: [...childAccountIds],
        ...payload,
      }
    );
    return response.data;
  },

  /**
   * Get all the child accounts of the HQ account
   */
  getAllChilds: async (): Promise<GetAllChildsResponse> => {
    const response =
      await authAxios.get<GetAllChildsResponse>('/accounts/children');
    return response.data;
  },
};

export default HqSyncMgmt;
