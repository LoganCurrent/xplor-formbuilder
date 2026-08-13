import authAxios from './AuthAxios';

export async function getClassSchedule() {
  const response = await authAxios.get('/class-reminders');
  return response.data;
}

export async function getClassScheduleAdmin() {
  const response = await authAxios.get('/class-reminders/admin');
  return response.data;
}

export async function getClassDetail(classUuid) {
  const response = await authAxios.get(`/class-reminders/${classUuid}`);
  return response.data;
}

export async function updateClassDetail(classUuid, payload) {
  const response = await authAxios.put(
    `/class-reminders/${classUuid}`,
    payload
  );
  return response.data;
}

export async function getClassRoster(payload) {
  const response = await authAxios.post('/class-reminders/roster', payload);
  return response.data;
}

export async function getClassReminderSettings() {
  const response = await authAxios.get('/class-reminders/settings');
  return response.data;
}

export async function updateClassRemindersSettings(payload) {
  const response = await authAxios.post('/class-reminders/settings', payload);
  return response.data;
}

export async function refreshSchedule() {
  const response = await authAxios.post('/class-reminders/refresh');
  return response.data;
}

export async function getClassRemindersTemplates(filter = 'brandbot') {
  const response = await authAxios.get(
    `/class-reminders/templates?filter=${filter}`
  );
  return response.data;
}

export async function classRemindersSendTestSMS(payload) {
  const response = await authAxios.post('/class-reminders/sms-test', payload);
  return response.data;
}

export async function classRemindersSendTestEmail(payload) {
  const response = await authAxios.post('/class-reminders/email-test', payload);
  return response.data;
}

export async function getCovidTemplate() {
  const response = await authAxios.get('/class-reminders/covid');
  return response.data;
}

export async function saveCovidTemplate(payload) {
  const response = await authAxios.post('/class-reminders/covid', payload);
  return response.data;
}

export async function getSheerIDPrograms() {
  const response = await authAxios.get('/sheerid-programs');
  return response.data;
}

export async function getSheerIDProgram(programUuid) {
  const response = await authAxios.get(`/sheerid-programs/${programUuid}`);
  return response.data;
}

export async function updateSheerIDSettings(payload) {
  const response = await authAxios.post('/sheerid-programs/settings', payload);
  return response.data;
}

export async function getSheerIDSettings() {
  const response = await authAxios.get('/sheerid-programs/settings');
  return response.data;
}

export async function getSheerIDProgramStats(uuid) {
  const response = await authAxios.get(`/sheerid-programs/stats/${uuid}`);
  return response.data;
}

export async function getSheerIDProgramStatsDetails(uuid, filter = '') {
  const response = await authAxios.get(
    `/sheerid-programs/stats/${uuid}/details?filter=${filter}`
  );
  return response.data;
}

export async function getSheerIDTemplates(templateFilter) {
  const response = await authAxios.get(
    `/sheerid-programs/templates?filter=${templateFilter}`
  );
  return response.data;
}

export async function createNewSheerIDProgram(payload) {
  const response = await authAxios.post('/sheerid-programs', payload);
  return response.data;
}

export async function updateSheerIDProgram(programId, payload) {
  const response = await authAxios.put(
    `/sheerid-programs/${programId}`,
    payload
  );
  return response.data;
}

export async function deleteSheerIDProgram(programId) {
  const response = await authAxios.delete(`/sheerid-programs/${programId}`);
  return response.data;
}
