import axios from 'axios';
import authAxios from './AuthAxios';

export const vendorIntegration = {
  create: async (payload: unknown) => {
    const response = await authAxios.put(`/forms/integrations`, payload);
    return response.data;
  },

  delete: async (integrationId: string | number) => {
    const response = await authAxios.delete(
      `/forms/integrations/${integrationId}`
    );
    return response.data;
  },

  get: async (formId: string | number) => {
    try {
      const response = await authAxios.get(`/forms/${formId}/integrations`);
      return response.data.integrations;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  getAvailableIntegrations: async () => {
    const response = await authAxios.get(`/forms/webhooks`);
    return response.data.webhooks;
  },
};
