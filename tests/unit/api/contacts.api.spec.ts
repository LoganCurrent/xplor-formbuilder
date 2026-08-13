import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import {
  addContactCustomTagMass,
  addCustomTag,
  getContactSegments,
  getContacts,
  getCustomTags,
  removeContacts,
  subscribeContacts,
  unarchiveContacts,
  unsubscribeContacts,
} from '@/api/contacts.api';

jest.mock('@/api/AuthAxios');

function axiosErr(message: string): AxiosError {
  return {
    isAxiosError: true as const,
    name: 'AxiosError',
    message: 'fail',
    response: {
      status: 500,
      statusText: 'Error',
      data: { message },
      headers: {},
      config: {} as AxiosError['config'],
    },
    config: {} as AxiosError['config'],
    toJSON: () => ({}),
  } as unknown as AxiosError;
}

describe('contacts.api', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('getContacts returns response.data', async () => {
    jest.mocked(authAxios.get).mockResolvedValueOnce({
      data: { items: [], total: 0 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(getContacts({ page: 1 })).resolves.toEqual({
      items: [],
      total: 0,
    });
    expect(authAxios.get).toHaveBeenCalledWith('/contacts', {
      params: { page: 1 },
    });
  });

  it('getContacts propagates axios errors', async () => {
    const err = axiosErr('nope');
    jest.mocked(authAxios.get).mockRejectedValueOnce(err);

    await expect(getContacts({})).rejects.toBe(err);
  });

  it('removeContacts posts contact ids', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce({
      data: { deleted: 2 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(removeContacts([1, 2])).resolves.toEqual({ deleted: 2 });
    expect(authAxios.post).toHaveBeenCalledWith('contacts/delete-multiple', {
      contact_ids: '1,2',
    });
  });

  it('getContactSegments fetches segments list', async () => {
    jest.mocked(authAxios.get).mockResolvedValueOnce({
      data: { segments: [] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(getContactSegments()).resolves.toEqual({ segments: [] });
    expect(authAxios.get).toHaveBeenCalledWith('contacts/segments');
  });

  it('unarchiveContacts posts ids array', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce({
      data: { ok: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(unarchiveContacts([10, 20])).resolves.toEqual({ ok: true });
    expect(authAxios.post).toHaveBeenCalledWith('contacts/unarchive', {
      ids: [10, 20],
    });
  });

  it('subscribeContacts posts joined contact_ids', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(subscribeContacts([1])).resolves.toEqual({});
    expect(authAxios.post).toHaveBeenCalledWith('contacts/subscribe', {
      contact_ids: '1',
    });
  });

  it('unsubscribeContacts posts joined contact_ids', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(unsubscribeContacts([3, 4])).resolves.toEqual({});
    expect(authAxios.post).toHaveBeenCalledWith('contacts/unsubscribe', {
      contact_ids: '3,4',
    });
  });

  it('addCustomTag posts payload', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce({
      data: { id: 9 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(addCustomTag({ name: 'vip' })).resolves.toEqual({ id: 9 });
    expect(authAxios.post).toHaveBeenCalledWith('tags', { name: 'vip' });
  });

  it('getCustomTags gets tags with type custom', async () => {
    jest.mocked(authAxios.get).mockResolvedValueOnce({
      data: [],
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(getCustomTags()).resolves.toEqual([]);
    expect(authAxios.get).toHaveBeenCalledWith('tags', {
      params: { type: 'custom' },
    });
  });

  it('addContactCustomTagMass uses defaults', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce({
      data: { queued: 1 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(
      addContactCustomTagMass({
        action: 'add',
        contactListId: 5,
      })
    ).resolves.toEqual({ queued: 1 });
    expect(authAxios.post).toHaveBeenCalledWith('contacts/tags-mass', {
      action: 'add',
      contact_list_id: 5,
      all_contacts: false,
      contact_ids: [],
      tag_ids: [],
    });
  });

  it('addContactCustomTagMass passes optional arrays and allContacts', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {} as AxiosError['config'],
    });

    await expect(
      addContactCustomTagMass({
        action: 'remove',
        contactListId: 'cl',
        allContacts: true,
        contactIds: [1, 2],
        tagIds: [9],
      })
    ).resolves.toEqual({});
    expect(authAxios.post).toHaveBeenCalledWith('contacts/tags-mass', {
      action: 'remove',
      contact_list_id: 'cl',
      all_contacts: true,
      contact_ids: [1, 2],
      tag_ids: [9],
    });
  });
});
