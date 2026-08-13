import authAxios from './AuthAxios';

export async function createForm(payload) {
  const response = await authAxios.post('forms', payload);
  return response.data;
}

export async function getForms() {
  const response = await authAxios.get('forms');
  return response.data;
}

export async function getForm(formUuid) {
  const { data } = await authAxios.get(`forms/${formUuid}`);
  data.form.fields = JSON.parse(data.form.fields);
  data.form.settings = JSON.parse(data.form.settings);
  return data;
}

export async function getFormMBORequiredFields() {
  const response = await authAxios.get('forms/mindbody/required-fields');
  return response.data;
}

export async function getMTWaivers(formUuid) {
  const response = await authAxios.get('forms/marianatek/waivers', {
    params: {
      form_uuid: formUuid,
    },
  });
  return response.data;
}

export async function createMTWaiver(payload) {
  const response = await authAxios.post('forms/marianatek/waivers', payload);
  return response.data;
}

export async function linkMTWaiver(payload) {
  const response = await authAxios.put('forms/marianatek/waivers', payload);
  return response.data;
}

export async function unlinkMTWaiver(payload) {
  const response = await authAxios.put('forms/marianatek/waivers', payload);
  return response.data;
}

export async function updateForm(formId, payload) {
  if (payload.fields) payload.fields = JSON.stringify(payload.fields);
  const response = await authAxios.put(`forms/${formId}`, payload);
  return response.data;
}

export async function deleteForm(formId) {
  const response = await authAxios.delete(`forms/${formId}`);
  return response.data;
}

export async function archiveForm(formId) {
  const response = await authAxios.post(`forms/${formId}/archive`);
  return response.data;
}

export async function unarchiveForm(formId) {
  const response = await authAxios.post(`forms/${formId}/unarchive`);
  return response.data;
}

export async function copyForm(formId) {
  const response = await authAxios.post(`forms/${formId}/copy`);
  return response.data;
}

export async function getFormContacts(formId, stat) {
  const response = await authAxios.get(`forms/${formId}/stats`, {
    params: {
      stat,
    },
  });
  return response.data;
}

export async function formEmailDeveloper(payload) {
  const response = await authAxios.post('forms/email-developer', payload);
  return response.data;
}

export async function getFormsSmall(type = '', archivedOnly = false) {
  const response = await authAxios.get('forms/small', {
    params: {
      type,
      archivedOnly,
    },
  });
  return response.data;
}

export async function getWaiversSmall() {
  const response = await authAxios.get('forms/waivers-small');
  return response.data;
}

export async function getWaivers(archivedOnly = false) {
  const response = await authAxios.get('forms/waivers', {
    params: {
      archivedOnly,
    },
  });
  return response.data;
}

export async function getFormInsights(formId) {
  const response = await authAxios.get(`forms/${formId}/insights`);
  return response.data;
}

export async function exportFormInsights(formId) {
  const response = await authAxios.get(`forms/${formId}/insights`, {
    params: {
      export: true,
    },
  });
  return response.data;
}

export async function getTemplatesForm() {
  const response = await authAxios.get('forms/templates');
  return response.data;
}

export async function publishForm(payload) {
  const response = await authAxios.post('forms/publish', payload);
  return response.data;
}

export async function unpublishForm(payload) {
  const response = await authAxios.post('forms/unpublish', payload);
  return response.data;
}

export async function getTemplateFormPreview(payload) {
  const response = await authAxios.post('forms/preview', payload);
  return response.data;
}

export async function uploadImageForm(payload) {
  const response = await authAxios.post('forms/upload-image', payload);
  return response.data;
}

export async function getFormFields(formId) {
  const response = await authAxios.get(`forms/custom-fields/${formId}`);
  return response.data;
}

export async function fetchFormCustomAnswers(customFieldId) {
  const response = await authAxios.get(
    `forms/custom-fields/answers/${customFieldId}`
  );
  return response.data;
}
