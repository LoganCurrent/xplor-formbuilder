import authAxios from './AuthAxios';
import type {
  BridgeSessionResponse,
  ConditionTestRunnerPayload,
  ConditionTestRunnerResponse,
  GetCampaignChangeEventsParams,
  GetCampaignChangeEventsResponse,
  XTCBridgeResponse,
} from './types/bridge.api.types';

/**
 * Exchange a BMS/XAS sign-in handoff JWT for a BrandBot Passport session
 * (`POST /api/auth/bridge`, plan §6.1 endpoint 1). The XAS token is passed as
 * the request `Authorization` bearer — overriding the default header, which
 * carries the (absent, on an embedded cold load) stored access token — so the
 * backend validates the handoff token rather than an existing session.
 */
export async function exchangeBridgeToken(xasJwt: string) {
  const response = await authAxios.post<BridgeSessionResponse>(
    'auth/bridge',
    undefined,
    { headers: { Authorization: `Bearer ${xasJwt}` } }
  );
  return response.data;
}

export async function fetchXTCBridge() {
  const response = await authAxios.get<XTCBridgeResponse>('bridge/xtc-link');
  return response.data;
}

export async function conditionTestRunner(payload: ConditionTestRunnerPayload) {
  const response = await authAxios.put<ConditionTestRunnerResponse>(
    'bridge/test-condition',
    payload
  );
  return response.data;
}

export async function getCampaignChangeEvents(
  params: GetCampaignChangeEventsParams
) {
  const response = await authAxios.get<GetCampaignChangeEventsResponse>(
    'bridge/campaign-event-history',
    {
      params,
    }
  );

  return response.data;
}
