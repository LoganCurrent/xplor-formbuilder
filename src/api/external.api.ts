import axios from 'axios';
import type {
  GetPreviewPayload,
  GetPreviewResponse,
  ConvertMJMLtoJSONPayload,
  ConvertMJMLtoJSONResponse,
} from './types/external.api.types';

export async function getPreview(payload: GetPreviewPayload) {
  const response = await axios.post<GetPreviewResponse>(
    'https://livepreview.brndbot.net/preview',
    payload
  );
  return response.data;
}

export async function convertMJMLtoJSON(payload: ConvertMJMLtoJSONPayload) {
  const response = await axios.post<ConvertMJMLtoJSONResponse>(
    'https://mooryn6f85.execute-api.us-east-1.amazonaws.com/production/mjml-json',
    payload
  );
  return response.data;
}
