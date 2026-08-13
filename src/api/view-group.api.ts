import authAxios from './AuthAxios';

export async function saveViewGroup(payload) {
  const response = await authAxios.post('/view-group', payload);
  return response.data;
}

export async function getAllViewGroup() {
  const response = await authAxios.get('/view-group');
  return response.data;
}

export async function getViewGroup(id) {
  const response = await authAxios.get(`/view-group/${id}`);
  return response.data;
}

export async function updateViewGroup(id, payload) {
  const response = await authAxios.patch(`/view-group/${id}`, payload);
  return response.data;
}

export async function deleteViewGroup(id) {
  const response = await authAxios.delete(`/view-group/${id}`);
  return response.data;
}

export async function getCampaignsForViewGroup(id) {
  const response = await authAxios.get(`/view-group/get-campaigns/${id}`);
  return response.data;
}

export async function linkCampaignToViewGroup(payload) {
  const response = await authAxios.post('/view-group/link-campaigns/', payload);
  return response.data;
}
