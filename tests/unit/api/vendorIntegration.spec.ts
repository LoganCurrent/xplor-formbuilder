import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import { vendorIntegration } from '@/api/vendorIntegration';
import { axiosHttpErr } from 'tests/test-helpers';

jest.mock('@/api/AuthAxios');

describe('vendorIntegration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('get returns integrations from response.data', async () => {
    jest.mocked(authAxios.get).mockResolvedValueOnce({
      data: { integrations: [{ id: 1 }] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(vendorIntegration.get(12)).resolves.toEqual([{ id: 1 }]);
    expect(authAxios.get).toHaveBeenCalledWith('/forms/12/integrations');
  });

  it('get returns null on HTTP 404', async () => {
    jest
      .mocked(authAxios.get)
      .mockRejectedValueOnce(axiosHttpErr(404, { message: 'Not found' }));

    await expect(vendorIntegration.get(99)).resolves.toBeNull();
  });

  it('get rethrows non-404 axios errors', async () => {
    const err = axiosHttpErr(500, { message: 'upstream fail' });
    jest.mocked(authAxios.get).mockRejectedValueOnce(err);

    await expect(vendorIntegration.get(1)).rejects.toBe(err);
  });

  it('delete removes integration', async () => {
    jest.mocked(authAxios.delete).mockResolvedValueOnce({
      data: { ok: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(vendorIntegration.delete(2)).resolves.toEqual({ ok: true });
    expect(authAxios.delete).toHaveBeenCalledWith('/forms/integrations/2');
  });

  it('create sends payload', async () => {
    const payload = { webhook_id: 1, form_id: 664 };
    jest.mocked(authAxios.put).mockResolvedValueOnce({
      data: { id: 9 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(vendorIntegration.create(payload)).resolves.toEqual({ id: 9 });
    expect(authAxios.put).toHaveBeenCalledWith('/forms/integrations', payload);
  });

  it('create propagates axios failure', async () => {
    const err = axiosHttpErr(400, { message: 'bad' });
    jest.mocked(authAxios.put).mockRejectedValueOnce(err);

    await expect(vendorIntegration.create({})).rejects.toBe(err);
  });

  it('getAvailableIntegrations returns webhooks', async () => {
    jest.mocked(authAxios.get).mockResolvedValueOnce({
      data: { webhooks: [{ id: 'w1' }] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(vendorIntegration.getAvailableIntegrations()).resolves.toEqual(
      [{ id: 'w1' }]
    );
    expect(authAxios.get).toHaveBeenCalledWith('/forms/webhooks');
  });
});
