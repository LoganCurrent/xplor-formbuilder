/** Bridge sign-in handshake (`POST /api/auth/bridge`) — session exchange. */

export interface BridgeSessionUser {
  id: number;
  email: string;
  full_name?: string;
  [key: string]: unknown;
}

/**
 * Brand (HQ tree) context resolved by the handshake. Persisted after a
 * successful exchange so the account switcher (T8) can scope
 * `GET /api/v2/accounts` to the brand HQ `account_id`.
 */
export interface BridgeBrandContext {
  account_id: number;
  xas_acct?: string;
  external_id?: string;
  vendor?: string;
  name?: string;
  is_hq?: boolean;
  [key: string]: unknown;
}

export interface BridgeSessionResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: BridgeSessionUser;
  brand_context: BridgeBrandContext;
}

/** Structured error envelope returned by the Bridge endpoints (plan §6.1). */
export interface BridgeErrorEnvelope {
  error?: {
    type?: string;
    code?: string;
    message?: string;
  };
}

/** Twilio compliance iframe link */

export interface XTCBridgeResponse {
  url: string;
}

/** UIA condition test runner */

export interface ConditionTestRunnerStep {
  type: string;
  step: number;
  external_id: string;
  selected_timeframe?: string;
  selected_value?: unknown[];
  selected_option?: unknown;
  [key: string]: unknown;
}

export interface ConditionTestRunnerPayload {
  uuid: string;
  frontend: boolean;
  vendor_condition_template_uuid: string;
  vendor_condition_template_version_uuid: string;
  steps: ConditionTestRunnerStep[];
}

export interface ConditionTestRunnerSuccess {
  contact_list?: string[];
  contact_count: number;
}

export interface ConditionTestRunnerResponse {
  success?: ConditionTestRunnerSuccess;
  error?: unknown;
  payload?: Record<string, unknown>;
}

/** Campaign change event history */

export interface GetCampaignChangeEventsParams {
  campaign_id: number;
  page_size: number;
  pull_items: number;
}

export interface CampaignChangeEventDate {
  date: string;
}

export interface CampaignChangeEvent {
  full_name: string;
  email: string;
  event_type: string;
  event_date: CampaignChangeEventDate;
  [key: string]: unknown;
}

export interface GetCampaignChangeEventsResponse {
  data: CampaignChangeEvent[];
}
