import authAxios from '@/api/AuthAxios';
import {
  updateEmailTemplatesSaved,
  deleteEmailTemplatesSaved,
  getTemplatePreview,
} from '@/api/templates.api';
import type { AxiosResponse } from 'axios';

jest.mock('@/api/AuthAxios');

describe('templates.api', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getTemplatePreview', () => {
    it('returns preview HTML for a template', async () => {
      const payload = {
        type: 'full',
        uuid: 'template-uuid-123',
        payload: JSON.stringify({ body: 'test' }),
      };

      const mockResponse: Partial<AxiosResponse> = {
        data: { html: '<html><body>Preview</body></html>' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      jest
        .mocked(authAxios.post)
        .mockResolvedValueOnce(mockResponse as AxiosResponse);

      const result = await getTemplatePreview(payload);

      expect(authAxios.post).toHaveBeenCalledWith('templates/preview', payload);
      expect(result).toEqual({ html: '<html><body>Preview</body></html>' });
    });
  });

  describe('updateEmailTemplatesSaved', () => {
    it('updates a template and returns success message', async () => {
      const templateId = 123;
      const payload = {
        brandbot: true,
        template: { name: 'Updated Template' },
        mjml: '<mjml></mjml>',
      };

      const mockResponse: Partial<AxiosResponse> = {
        data: { message: 'Template updated successfully' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce(mockResponse as AxiosResponse);

      const result = await updateEmailTemplatesSaved(templateId, payload);

      expect(authAxios.put).toHaveBeenCalledWith(
        `templates/${templateId}`,
        payload
      );
      expect(result).toEqual({ message: 'Template updated successfully' });
    });

    it('accepts template ID as a string', async () => {
      const templateId = 'abc-123';
      const payload = { template: { name: 'Test' } };

      const mockResponse: Partial<AxiosResponse> = {
        data: { message: 'Template updated' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      jest
        .mocked(authAxios.put)
        .mockResolvedValueOnce(mockResponse as AxiosResponse);

      await updateEmailTemplatesSaved(templateId, payload);

      expect(authAxios.put).toHaveBeenCalledWith(
        `templates/${templateId}`,
        payload
      );
    });
  });

  describe('deleteEmailTemplatesSaved', () => {
    it('deletes a template without brandbot param', async () => {
      const templateId = 456;

      const mockResponse: Partial<AxiosResponse> = {
        data: { message: 'Template deleted successfully' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      jest
        .mocked(authAxios.delete)
        .mockResolvedValueOnce(mockResponse as AxiosResponse);

      const result = await deleteEmailTemplatesSaved(templateId);

      expect(authAxios.delete).toHaveBeenCalledWith(
        `templates/${templateId}`,
        {
          params: {
            brandbot: null,
          },
        }
      );
      expect(result).toEqual({ message: 'Template deleted successfully' });
    });

    it('deletes a template with brandbot param set to true', async () => {
      const templateId = 789;
      const brandbot = true;

      const mockResponse: Partial<AxiosResponse> = {
        data: { message: 'Brandbot template deleted' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      jest
        .mocked(authAxios.delete)
        .mockResolvedValueOnce(mockResponse as AxiosResponse);

      const result = await deleteEmailTemplatesSaved(templateId, brandbot);

      expect(authAxios.delete).toHaveBeenCalledWith(
        `templates/${templateId}`,
        {
          params: {
            brandbot: true,
          },
        }
      );
      expect(result).toEqual({ message: 'Brandbot template deleted' });
    });

    it('accepts template ID as a string', async () => {
      const templateId = 'xyz-789';

      const mockResponse: Partial<AxiosResponse> = {
        data: { message: 'Template deleted' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      jest
        .mocked(authAxios.delete)
        .mockResolvedValueOnce(mockResponse as AxiosResponse);

      await deleteEmailTemplatesSaved(templateId);

      expect(authAxios.delete).toHaveBeenCalledWith(
        `templates/${templateId}`,
        {
          params: {
            brandbot: null,
          },
        }
      );
    });
  });
});
