import authAxios from './AuthAxios';

export async function getContact(uuid, offset = 0, filters = []) {
  const filtersQuery =
    filters.length > 0
      ? `&filters=${encodeURIComponent(JSON.stringify(filters))}`
      : '';

  const response = await authAxios.get(
    `contacts/${uuid}?offset=${offset}${filtersQuery}`
  );
  return response.data;
}

export async function editContact(id, contact) {
  const response = await authAxios.put(`contacts/${id}`, contact);
  return response.data;
}

export async function sendOneOffEmail(contactId, payload) {
  const response = await authAxios.post(
    `contacts/send-email/${contactId}`,
    payload
  );
  return response.data;
}

export async function getCustomTags() {
  const response = await authAxios.get('tags?type=custom');
  return response.data;
}

export async function addCustomTag(payload) {
  const response = await authAxios.post('tags', payload);
  return response.data;
}

export async function updateTag(tagId, payload) {
  const response = await authAxios.put(`tags/${tagId}`, payload);
  return response.data;
}

export async function deleteTag(tagId) {
  const response = await authAxios.delete(`tags/${tagId}`);
  return response.data;
}

export async function addContactCustomTag(payload) {
  const response = await authAxios.post('contacts/tags', payload);
  return response.data;
}

export async function addContactCustomTagMass(payload) {
  const response = await authAxios.post('contacts/tags-mass', payload);
  return response.data;
}

export async function removeContactCustomTag(contactTag) {
  const response = await authAxios.delete(`contacts/tags/${contactTag.uuid}`);
  return response.data;
}

export async function deleteContact(contactUuid) {
  const response = await authAxios.delete(`contacts/${contactUuid}`);
  return response.data;
}

export async function getContactSegments() {
  const response = await authAxios.get('contacts/segments');
  return response.data;
}

export async function getContacts(filter, page, sort = '', query = '') {
  const response = await authAxios.get('contacts/', {
    params: {
      page,
      filter,
      sort,
      query,
    },
  });
  return response.data;
}

export async function searchContacts(
  filter,
  query,
  { includeMobilePhone = false } = {}
) {
  const response = await authAxios.get('contacts/', {
    params: {
      query,
      filter,
      include_mobile_phone: includeMobilePhone ? 1 : undefined,
    },
  });
  return response.data;
}

export async function searchContactsFast(payload) {
  const response = await authAxios.post('contacts/search', payload);
  return response.data;
}

export async function addContact(contact) {
  contact.type = 'new';
  const response = await authAxios.post('contacts', contact);
  return response.data;
}

export async function addContactNote(payload) {
  const response = await authAxios.post('contacts/note', payload);
  return response.data;
}

export async function editContactNote(payload) {
  const response = await authAxios.post('contacts/note/edit', payload);
  return response.data;
}

export async function deleteContactNote(noteId) {
  const response = await authAxios.delete(`contacts/note/${noteId}`);
  return response.data;
}

export async function unsubContact(contact) {
  contact.type = 'unsubscribe';
  const response = await authAxios.post('contacts', contact);
  return response.data;
}

export async function uploadContacts(formData) {
  const response = await authAxios.post('contacts/upload', formData);
  return response.data;
}

export async function syncSegmentInProgress(segment_id) {
  const response = await authAxios.get(
    `v2/segments/${segment_id}/sync-segment-in-progress`
  );
  return response.data;
}

export async function syncSegmentGroupInProgress(segment_id) {
  const response = await authAxios.get(
    `v2/segments/${segment_id}/sync-segment-group-in-progress`
  );
  return response.data;
}

export async function uploadUnsubscribes(formData) {
  const response = await authAxios.post(
    'contacts/upload-unsubscribes',
    formData
  );
  return response.data;
}

export async function getContactLists(
  page,
  tagId = '',
  sortby = '',
  query = '',
  paginate = '',
  all = '',
  editor = ''
) {
  const response = await authAxios.get('contacts/lists/', {
    params: {
      page,
      tagId,
      paginate,
      query,
      all,
      editor,
      sortby,
    },
  });
  return response.data;
}

export async function getContactListsV2(page, query, paginate = 0) {
  const response = await authAxios.get('v2/contacts/lists', {
    params: {
      page,
      query,
      paginate,
    },
  });
  return response.data;
}

export async function getSegmentsPaginated({
  page = 1,
  limit = 20,
  query = '',
} = {}) {
  const response = await authAxios.get('v2/contacts/lists', {
    params: {
      paginate: 1,
      page,
      limit,
      query: query && query.trim() ? query : undefined,
    },
  });
  return response.data;
}

export async function deleteContactList(uuid, payload = {}) {
  const response = await authAxios.delete(`contacts/lists/${uuid}`, {
    data: payload,
  });
  return response.data;
}

export async function searchContactLists(query) {
  const response = await authAxios.get('contacts/lists/', {
    params: {
      query,
    },
  });
  return response.data;
}

export async function addContactList(payload) {
  const response = await authAxios.post('contacts/lists/', payload);
  return response.data;
}

export async function updateContactList(contactListId, payload) {
  const response = await authAxios.put(
    `contacts/lists/${contactListId}`,
    payload
  );
  return response.data;
}

export async function copyContactList(contactListUuid, payload = {}) {
  const response = await authAxios.post(
    `contacts/lists/copy/${contactListUuid}`,
    payload
  );
  return response.data;
}

export async function getContactListContacts(uuid, page, query, perPage = 10) {
  const response = await authAxios.get(`contacts/lists/${uuid}/contacts`, {
    params: {
      page,
      query,
      per_page: perPage,
    },
  });
  return response.data;
}

export async function unsubscribeContacts(payload) {
  const response = await authAxios.post('contacts/unsubscribe/', payload);
  return response.data;
}

export async function subscribeContacts(payload) {
  const response = await authAxios.post('contacts/subscribe/', payload);
  return response.data;
}

export async function removeContacts(payload) {
  const response = await authAxios.post('contacts/delete-multiple', payload);
  return response.data;
}

export async function removeContactsFromList(contactListId, payload) {
  const response = await authAxios.post(
    `contacts/lists/${contactListId}/contacts/remove`,
    payload
  );
  return response.data;
}

export async function addContactContactList(payload) {
  const response = await authAxios.post('contacts/lists/add-contact', payload);
  return response.data;
}

export async function uploadContactsContactList(formData) {
  const response = await authAxios.post('contacts/lists/upload', formData);
  return response.data;
}

export async function getContactListsAvailableConditionTypes(
  vendor = 'mindbody'
) {
  const response = await authAxios.get(
    `contacts/lists/condition-types/${vendor}`
  );
  return response.data;
}

export async function getNumOfTodayCreatedContacts() {
  const response = await authAxios.get('contacts/todays-count');
  return response.data;
}

export async function contactEmailPerformance(contactUuid, typeUuid) {
  const response = await authAxios.get(
    `contacts/${contactUuid}/email/${typeUuid}/stats`
  );
  return response.data;
}

export async function contactCampaignEvents(contactId, campaignId) {
  const response = await authAxios.get(
    `contacts/${contactId}/campaigns/${campaignId}/events`
  );
  return response.data;
}

export async function newListGroup(payload) {
  const response = await authAxios.post('contacts/lists/list-groups', payload);
  return response.data;
}

export async function deleteListGroup(tagId, payload = {}) {
  const response = await authAxios.delete(
    `contacts/lists/list-groups/${tagId}`,
    {
      data: payload,
    }
  );
  return response.data;
}

export async function getListGroups() {
  const response = await authAxios.get('contacts/lists/list-groups');
  return response.data;
}

export async function getKeySegmentGroups() {
  const response = await authAxios.get('contacts/lists/list-groups-v2');
  return response.data;
}

export async function updateSegmentGroupOrder(payload) {
  const response = await authAxios.put(
    'contacts/lists/list-groups-order',
    payload
  );
  return response.data;
}

export async function getListsForEmails() {
  const response = await authAxios.get('contacts/lists/list-for-emails');
  return response.data;
}

export async function getListsForEmailsV2() {
  const response = await authAxios.get('v2/contacts/lists/list-for-emails');
  return response.data;
}

export async function getListForEmailsSubscribedCount(ids) {
  const response = await authAxios.get(`v2/contacts/lists/subscribed-counts`, {
    params: { ids },
  });
  return response.data;
}

export async function linkListToGroup(payload) {
  const response = await authAxios.post(
    'contacts/lists/link-list-groups',
    payload
  );
  return response.data;
}

export async function linkListToGroupWithResponse(payload) {
  const response = await authAxios.post(
    'contacts/lists/link-list-groups-response',
    payload
  );
  return response.data;
}

export async function exportContactList(payload) {
  const response = await authAxios.get('contacts/lists/export', {
    params: payload,
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'file.csv');
  document.body.appendChild(link);
  link.click();

  return response;
}

export async function stagesForContact(contactId) {
  const response = await authAxios.get(`contacts/funnels/${contactId}`);
  return response.data;
}

export async function validatePhoneNumber(contactId) {
  const response = await authAxios.put(`contacts/validate-phone/${contactId}`);
  return response.data;
}

export async function sendOptinEmail(contactId) {
  const response = await authAxios.put(`contacts/send-optin/${contactId}`);
  return response.data;
}

export async function unarchiveContacts(payload) {
  const response = await authAxios.post('contacts/unarchive', payload);
  return response.data;
}

export async function unarchiveContactsStatus(contactIds = []) {
  const response = await authAxios.get('contacts/unarchive-status', {
    params: {
      'contact_ids[]': contactIds,
    },
  });
  return response.data;
}

export async function getContactCampaigns(contactUuid) {
  const response = await authAxios.get(`contacts/${contactUuid}/campaigns`);
  return response.data;
}

export async function doNotDisturbUpdate({
  campaign_id,
  contact_ids,
  do_not_disturb,
  note,
  dnd_until,
}) {
  const response = await authAxios.put(`/contacts/do-not-disturb/update`, {
    campaign_id,
    contact_ids,
    do_not_disturb,
    note,
    dnd_until,
  });
  return response.data;
}

export async function updateDashboard(payload) {
  const response = await authAxios.patch(
    `tags/update-dashboard-visibility`,
    payload
  );
  return response.data;
}

export async function getTags(query = '') {
  const response = await authAxios.get(`tags${query ? `?${query}` : ''}`);
  return response.data;
}

export async function getSegmentsWithContacts(groupId) {
  const response = await authAxios.get(
    `/contacts/lists/segments-with-contacts?tag_id=${groupId}`
  );
  return response.data;
}

export async function updateSegmentGroupOrders(payload) {
  const response = await authAxios.put('/contacts/lists/order', payload);
  return response;
}

export async function removeSegmentFromGroup(contact_list_id) {
  const response = await authAxios.delete(
    `/contacts/lists/unlink-list-group/${contact_list_id}`
  );
  return response.data;
}

export async function getSegmentsWithContactsById(uuid) {
  const response = await authAxios.get(
    `/contacts/lists/segment-with-contacts/${uuid}`
  );
  return response.data;
}

export async function getContactList(uuid) {
  const response = await authAxios.get(`contacts/lists/${uuid}`);
  return response.data;
}

export async function saveSmartRule(payload) {
  const response = await authAxios.post('contacts/lists/smart-rule', payload);
  return response.data;
}
