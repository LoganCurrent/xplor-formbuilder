import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import HqSyncMgmt from '@/api/HqSync';

function axiosErrorWithMessage(message: string): AxiosError {
  return {
    isAxiosError: true as const,
    name: 'AxiosError',
    message: 'Request failed',
    response: {
      status: 500,
      statusText: 'Internal Server Error',
      data: { message },
      headers: {},
      config: {} as AxiosError['config'],
    },
    config: {} as AxiosError['config'],
    toJSON: () => ({}),
  } as unknown as AxiosError;
}

describe('@api/HqSync', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('retrieves all the child accounts data for access managements', async () => {
    const hqFormId = 123;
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
    await HqSyncMgmt.childAccounts(hqFormId, queryParams);
    expect(authAxios.get).toHaveBeenCalledWith(
      `/forms/${hqFormId}/access-management`,
      { params: queryParams }
    );
  });

  it('Correctly syncs hqForm to a child account', async () => {
    const hqFormId = 123;
    const childAccountId = 456;

    jest.spyOn(authAxios, 'post').mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });
    await HqSyncMgmt.syncChildAccount(hqFormId, childAccountId);
    expect(authAxios.post).toHaveBeenCalledWith(
      `/forms/${hqFormId}/sync-child`,
      {
        child_account_id: childAccountId,
      }
    );
  });

  it('Correctly syncs hqForm to multiple child accounts', async () => {
    const hqFormId = 123;
    const childAccountIds = [1, 2, 3];

    jest.spyOn(authAxios, 'post').mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });
    await HqSyncMgmt.syncChildAccountsBulk(hqFormId, childAccountIds);
    expect(authAxios.post).toHaveBeenCalledWith(
      `/forms/${hqFormId}/sync-child-bulk`,
      {
        child_account_ids: childAccountIds,
      }
    );
  });

  it('checks whether selected child accounts have archived forms', async () => {
    const hqFormId = 123;
    const childAccountIds = [1, 2, 3];

    jest.spyOn(authAxios, 'post').mockResolvedValueOnce({
      data: { total_count: 0 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    const result = await HqSyncMgmt.checkArchived(hqFormId, childAccountIds);

    expect(authAxios.post).toHaveBeenCalledWith(
      `/forms/${hqFormId}/check-archive`,
      { child_account_ids: childAccountIds }
    );
    expect(result).toEqual({ total_count: 0 });
  });

  it('Correctly updates access and publish status for a sync-ed form in a child account', async () => {
    const hqFormId = 123;
    const childAccountId = 456;
    const payload = { access: 'STANDARD' as const, status: true };

    jest.spyOn(authAxios, 'post').mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });
    await HqSyncMgmt.updateChildAccount(hqFormId, childAccountId, payload);
    expect(authAxios.post).toHaveBeenCalledWith(
      `/forms/${hqFormId}/update-child-bulk`,
      {
        child_account_ids: [childAccountId],
        ...payload,
      }
    );
  });

  it('Correctly bulk updates access and publish status for synced child forms', async () => {
    const hqFormId = 123;
    const childAccountIds = [1, 2, 3];
    const payload = { access: 'STANDARD' as const, status: true };

    jest.spyOn(authAxios, 'post').mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });
    await HqSyncMgmt.updateChildAccountsBulk(
      hqFormId,
      childAccountIds,
      payload
    );
    expect(authAxios.post).toHaveBeenCalledWith(
      `/forms/${hqFormId}/update-child-bulk`,
      {
        child_account_ids: childAccountIds,
        ...payload,
      }
    );
  });

  it('Gets all child accounts for the hq account', async () => {
    jest.spyOn(authAxios, 'get').mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });
    await HqSyncMgmt.getAllChilds();
    expect(authAxios.get).toHaveBeenCalledWith(`/accounts/children`);
  });

  describe('error propagation', () => {
    it('rejects with the AxiosError when getAllChilds fails', async () => {
      const err = axiosErrorWithMessage('Server refused');
      jest.spyOn(authAxios, 'get').mockRejectedValueOnce(err);

      await expect(HqSyncMgmt.getAllChilds()).rejects.toBe(err);
    });

    it('rejects with a non-Axios error unchanged', async () => {
      const err = new Error('network down');
      jest.spyOn(authAxios, 'get').mockRejectedValueOnce(err);

      await expect(HqSyncMgmt.getAllChilds()).rejects.toBe(err);
    });
  });
});
