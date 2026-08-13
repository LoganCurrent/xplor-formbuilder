import authAxios from './AuthAxios';

export const getContacts = async (params: Record<string, unknown>) => {
  const response = await authAxios.get('/contacts', { params });
  return response.data;
};

export const removeContacts = async (contactIds: (string | number)[]) => {
  const response = await authAxios.post('contacts/delete-multiple', {
    contact_ids: contactIds.join(','),
  });
  return response.data;
};

export const unarchiveContacts = async (contactIds: (string | number)[]) => {
  const response = await authAxios.post('contacts/unarchive', {
    ids: contactIds,
  });
  return response.data;
};

export const subscribeContacts = async (contactIds: (string | number)[]) => {
  const response = await authAxios.post('contacts/subscribe', {
    contact_ids: contactIds.join(','),
  });
  return response.data;
};

export const unsubscribeContacts = async (contactIds: (string | number)[]) => {
  const response = await authAxios.post('contacts/unsubscribe', {
    contact_ids: contactIds.join(','),
  });
  return response.data;
};

export const getContactSegments = async () => {
  const response = await authAxios.get('contacts/segments');
  return response.data;
};

export const addCustomTag = async (payload: Record<string, unknown>) => {
  const response = await authAxios.post('tags', payload);
  return response.data;
};

export const getCustomTags = async () => {
  const response = await authAxios.get('tags', {
    params: { type: 'custom' },
  });
  return response.data;
};

export const addContactCustomTagMass = async ({
  action,
  contactListId,
  allContacts = false,
  contactIds = [],
  tagIds = [],
}: {
  action: string;
  contactListId: string | number;
  allContacts?: boolean;
  contactIds?: (string | number)[];
  tagIds?: (string | number)[];
}) => {
  const response = await authAxios.post('contacts/tags-mass', {
    action,
    contact_list_id: contactListId,
    all_contacts: allContacts,
    contact_ids: contactIds,
    tag_ids: tagIds,
  });

  return response.data;
};
