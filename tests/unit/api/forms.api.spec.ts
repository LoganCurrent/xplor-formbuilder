import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { AxiosError } from 'axios';
import authAxios from '@/api/AuthAxios';
import {
  archiveForm,
  copyForm,
  createForm,
  createMTWaiver,
  deleteForm,
  exportFormInsights,
  fetchFormCustomAnswers,
  formEmailDeveloper,
  getForm,
  getFormContacts,
  getFormFields,
  getFormInsights,
  getFormMBORequiredFields,
  getForms,
  getFormsSmall,
  getMTWaivers,
  getTemplateFormPreview,
  getTemplatesForm,
  getWaivers,
  getWaiversSmall,
  linkMTWaiver,
  publishForm,
  unarchiveForm,
  unlinkMTWaiver,
  unpublishForm,
  updateForm,
  uploadImageForm,
} from '@/api/forms.api';

jest.mock('@/api/AuthAxios');

function mockResponse<T>(data: T) {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as AxiosError['config'],
  };
}

describe('forms.api', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('createForm posts form payload', async () => {
    const payload = { name: 'Signup' };
    jest.mocked(authAxios.post).mockResolvedValueOnce(mockResponse({ id: 1 }));

    await expect(createForm(payload)).resolves.toEqual({ id: 1 });
    expect(authAxios.post).toHaveBeenCalledWith('forms', payload);
  });

  it('getForms fetches forms list', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ forms: [] }));

    await expect(getForms()).resolves.toEqual({ forms: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms');
  });

  it('getForm parses fields and settings JSON strings', async () => {
    jest.mocked(authAxios.get).mockResolvedValueOnce(
      mockResponse({
        form: {
          fields: '[{"id":1}]',
          settings: '{"theme":"dark"}',
        },
      })
    );

    const result = await getForm('uuid-1');
    expect(authAxios.get).toHaveBeenCalledWith('forms/uuid-1');
    expect(result.form.fields).toEqual([{ id: 1 }]);
    expect(result.form.settings).toEqual({ theme: 'dark' });
  });

  it('getFormMBORequiredFields fetches mindbody required fields', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ fields: [] }));

    await expect(getFormMBORequiredFields()).resolves.toEqual({ fields: [] });
    expect(authAxios.get).toHaveBeenCalledWith(
      'forms/mindbody/required-fields'
    );
  });

  it('getMTWaivers fetches waivers with form_uuid param', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ waivers: [] }));

    await expect(getMTWaivers('uuid-1')).resolves.toEqual({ waivers: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/marianatek/waivers', {
      params: { form_uuid: 'uuid-1' },
    });
  });

  it('createMTWaiver posts waiver payload', async () => {
    const payload = { name: 'Waiver' };
    jest.mocked(authAxios.post).mockResolvedValueOnce(mockResponse({ id: 2 }));

    await expect(createMTWaiver(payload)).resolves.toEqual({ id: 2 });
    expect(authAxios.post).toHaveBeenCalledWith(
      'forms/marianatek/waivers',
      payload
    );
  });

  it('linkMTWaiver puts waiver payload', async () => {
    const payload = { id: 2, form_uuid: 'uuid-1' };
    jest
      .mocked(authAxios.put)
      .mockResolvedValueOnce(mockResponse({ linked: true }));

    await expect(linkMTWaiver(payload)).resolves.toEqual({ linked: true });
    expect(authAxios.put).toHaveBeenCalledWith(
      'forms/marianatek/waivers',
      payload
    );
  });

  it('unlinkMTWaiver puts waiver payload', async () => {
    const payload = { id: 2, form_uuid: null };
    jest
      .mocked(authAxios.put)
      .mockResolvedValueOnce(mockResponse({ linked: false }));

    await expect(unlinkMTWaiver(payload)).resolves.toEqual({ linked: false });
    expect(authAxios.put).toHaveBeenCalledWith(
      'forms/marianatek/waivers',
      payload
    );
  });

  it('updateForm stringifies fields when present', async () => {
    const payload = { name: 'Form', fields: [{ id: 1 }] };
    jest
      .mocked(authAxios.put)
      .mockResolvedValueOnce(mockResponse({ updated: true }));

    await expect(updateForm(5, payload)).resolves.toEqual({ updated: true });
    expect(authAxios.put).toHaveBeenCalledWith('forms/5', {
      name: 'Form',
      fields: '[{"id":1}]',
    });
  });

  it('updateForm leaves payload unchanged when fields absent', async () => {
    const payload = { name: 'Form' };
    jest
      .mocked(authAxios.put)
      .mockResolvedValueOnce(mockResponse({ updated: true }));

    await expect(updateForm(5, payload)).resolves.toEqual({ updated: true });
    expect(authAxios.put).toHaveBeenCalledWith('forms/5', { name: 'Form' });
  });

  it('deleteForm deletes by id', async () => {
    jest
      .mocked(authAxios.delete)
      .mockResolvedValueOnce(mockResponse({ deleted: true }));

    await expect(deleteForm(5)).resolves.toEqual({ deleted: true });
    expect(authAxios.delete).toHaveBeenCalledWith('forms/5');
  });

  it('archiveForm posts archive endpoint', async () => {
    jest
      .mocked(authAxios.post)
      .mockResolvedValueOnce(mockResponse({ archived: true }));

    await expect(archiveForm(5)).resolves.toEqual({ archived: true });
    expect(authAxios.post).toHaveBeenCalledWith('forms/5/archive');
  });

  it('unarchiveForm posts unarchive endpoint', async () => {
    jest
      .mocked(authAxios.post)
      .mockResolvedValueOnce(mockResponse({ archived: false }));

    await expect(unarchiveForm(5)).resolves.toEqual({ archived: false });
    expect(authAxios.post).toHaveBeenCalledWith('forms/5/unarchive');
  });

  it('copyForm posts copy endpoint', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce(mockResponse({ id: 6 }));

    await expect(copyForm(5)).resolves.toEqual({ id: 6 });
    expect(authAxios.post).toHaveBeenCalledWith('forms/5/copy');
  });

  it('getFormContacts fetches stats with stat param', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ contacts: [] }));

    await expect(getFormContacts(5, 'views')).resolves.toEqual({
      contacts: [],
    });
    expect(authAxios.get).toHaveBeenCalledWith('forms/5/stats', {
      params: { stat: 'views' },
    });
  });

  it('formEmailDeveloper posts email-developer payload', async () => {
    const payload = { message: 'help' };
    jest
      .mocked(authAxios.post)
      .mockResolvedValueOnce(mockResponse({ sent: true }));

    await expect(formEmailDeveloper(payload)).resolves.toEqual({ sent: true });
    expect(authAxios.post).toHaveBeenCalledWith(
      'forms/email-developer',
      payload
    );
  });

  it('getFormsSmall uses default params', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ forms: [] }));

    await expect(getFormsSmall()).resolves.toEqual({ forms: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/small', {
      params: { type: '', archivedOnly: false },
    });
  });

  it('getFormsSmall accepts custom type and archivedOnly', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ forms: [] }));

    await expect(getFormsSmall('waiver', true)).resolves.toEqual({ forms: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/small', {
      params: { type: 'waiver', archivedOnly: true },
    });
  });

  it('getWaiversSmall fetches waivers-small', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ waivers: [] }));

    await expect(getWaiversSmall()).resolves.toEqual({ waivers: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/waivers-small');
  });

  it('getWaivers uses default archivedOnly', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ waivers: [] }));

    await expect(getWaivers()).resolves.toEqual({ waivers: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/waivers', {
      params: { archivedOnly: false },
    });
  });

  it('getWaivers accepts custom archivedOnly', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ waivers: [] }));

    await expect(getWaivers(true)).resolves.toEqual({ waivers: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/waivers', {
      params: { archivedOnly: true },
    });
  });

  it('getFormInsights fetches insights', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ insights: {} }));

    await expect(getFormInsights(5)).resolves.toEqual({ insights: {} });
    expect(authAxios.get).toHaveBeenCalledWith('forms/5/insights');
  });

  it('exportFormInsights fetches insights with export param', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ url: 'x' }));

    await expect(exportFormInsights(5)).resolves.toEqual({ url: 'x' });
    expect(authAxios.get).toHaveBeenCalledWith('forms/5/insights', {
      params: { export: true },
    });
  });

  it('getTemplatesForm fetches templates', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ templates: [] }));

    await expect(getTemplatesForm()).resolves.toEqual({ templates: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/templates');
  });

  it('publishForm posts publish payload', async () => {
    const payload = { form_id: 5 };
    jest
      .mocked(authAxios.post)
      .mockResolvedValueOnce(mockResponse({ published: true }));

    await expect(publishForm(payload)).resolves.toEqual({ published: true });
    expect(authAxios.post).toHaveBeenCalledWith('forms/publish', payload);
  });

  it('unpublishForm posts unpublish payload', async () => {
    const payload = { form_id: 5 };
    jest
      .mocked(authAxios.post)
      .mockResolvedValueOnce(mockResponse({ published: false }));

    await expect(unpublishForm(payload)).resolves.toEqual({ published: false });
    expect(authAxios.post).toHaveBeenCalledWith('forms/unpublish', payload);
  });

  it('getTemplateFormPreview posts preview payload', async () => {
    const payload = { template_id: 9 };
    jest
      .mocked(authAxios.post)
      .mockResolvedValueOnce(mockResponse({ html: '<div/>' }));

    await expect(getTemplateFormPreview(payload)).resolves.toEqual({
      html: '<div/>',
    });
    expect(authAxios.post).toHaveBeenCalledWith('forms/preview', payload);
  });

  it('uploadImageForm posts upload-image payload', async () => {
    const payload = { image: 'base64' };
    jest
      .mocked(authAxios.post)
      .mockResolvedValueOnce(mockResponse({ url: 'x' }));

    await expect(uploadImageForm(payload)).resolves.toEqual({ url: 'x' });
    expect(authAxios.post).toHaveBeenCalledWith('forms/upload-image', payload);
  });

  it('getFormFields fetches custom fields by form id', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ fields: [] }));

    await expect(getFormFields(5)).resolves.toEqual({ fields: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/custom-fields/5');
  });

  it('fetchFormCustomAnswers fetches answers by custom field id', async () => {
    jest
      .mocked(authAxios.get)
      .mockResolvedValueOnce(mockResponse({ answers: [] }));

    await expect(fetchFormCustomAnswers(7)).resolves.toEqual({ answers: [] });
    expect(authAxios.get).toHaveBeenCalledWith('forms/custom-fields/answers/7');
  });
});
