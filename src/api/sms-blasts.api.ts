import authAxios from './AuthAxios';

export async function createTargetedSMS(payload) {
  const response = await authAxios.post('apps/targeted-sms', payload);
  return response.data;
}

export async function getTargetedSMS() {
  const response = await authAxios.get('apps/targeted-sms');
  return response.data;
}

export async function getTargetedSMSSingle(uuid) {
  const response = await authAxios.get(`apps/targeted-sms/${uuid}`);
  return response.data;
}

export async function editTargetedSingle(id, payload) {
  const response = await authAxios.put(`apps/targeted-sms/${id}`, payload);
  return response.data;
}

export async function deleteTargetedSingle(id) {
  const response = await authAxios.delete(`apps/targeted-sms/${id}`);
  return response.data;
}

export async function pushTargetedSMS(payload) {
  const response = await authAxios.post('apps/targeted-sms/push', payload);
  return response.data;
}
