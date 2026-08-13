import authAxios from './AuthAxios';
import type { GetCustomEventNamesResponse } from './types/custom-events.api.types';

export async function getCustomEventNames() {
  const response = await authAxios.get<GetCustomEventNamesResponse>(
    'webhooks/event-names'
  );
  return response.data;
}
