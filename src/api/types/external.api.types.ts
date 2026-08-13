/** Types for external.api.ts (external APIs using plain axios) */

export interface GetPreviewPayload {
  payload: string;
}

export interface GetPreviewResponse {
  html: string;
  [key: string]: unknown;
}

export interface ConvertMJMLtoJSONPayload {
  payload: string;
}

// Response shape for convertMJMLtoJSON is not well-defined in the usage,
// so using a flexible interface with unknown fields
export interface ConvertMJMLtoJSONResponse {
  [key: string]: unknown;
}
