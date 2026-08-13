import authAxios from './AuthAxios';
import type { ResponseMessage } from './types/accounts.integrations.api.types';
import type {
  ActivateCheckoutFlowPayload,
  CheckoutFlowContactsResponse,
  CheckoutFlowIdPayload,
  CheckoutFlowMutationResult,
  CheckoutFlowsParams,
  ChildAccountsDailyLandingPageSalesResponse,
  ChildAccountsTotalDailyLandingPageSalesResponse,
  CreateCheckoutFlowPayload,
  CreateCheckoutFlowResponse,
  GetCheckoutFlowPricingOptionsResponse,
  GetCheckoutFlowResponse,
  GetCheckoutFlowsResponse,
  GetCheckoutFlowStatsResponse,
  GetDailyRevenueResponse,
  GetLandingPageTemplatesResponse,
  GetRequiredFieldsResponse,
  LandingPageTemplatePreviewPayload,
  LandingPageTemplatePreviewResponse,
  UpdateCheckoutFlowPayload,
  UploadImageCheckoutFlowResponse,
} from './types/checkout-flows.legacy.api.types';

export async function getDailyRevenue() {
  const response = await authAxios.get<GetDailyRevenueResponse>(
    'checkout-flows/daily-revenue'
  );
  return response.data;
}

export async function createCheckoutFlow(payload: CreateCheckoutFlowPayload) {
  const response = await authAxios.post<CreateCheckoutFlowResponse>(
    'checkout-flows',
    payload
  );
  return response.data;
}

export async function checkoutFlows(params: CheckoutFlowsParams = {}) {
  const response = await authAxios.get<GetCheckoutFlowsResponse>(
    'checkout-flows',
    { params }
  );
  return response.data;
}

export async function getCheckoutFlow(checkoutFlowId: number | string) {
  const response = await authAxios.get<GetCheckoutFlowResponse>(
    `checkout-flows/${checkoutFlowId}`
  );
  return response.data;
}

export async function publishCheckoutFlow(payload: CheckoutFlowIdPayload) {
  const response = await authAxios.post<CheckoutFlowMutationResult>(
    'checkout-flows/publish',
    payload
  );
  return response.data;
}

export async function unpublishCheckoutFlow(payload: CheckoutFlowIdPayload) {
  const response = await authAxios.post<CheckoutFlowMutationResult>(
    'checkout-flows/unpublish',
    payload
  );
  return response.data;
}

export async function updateCheckoutFlow(
  payload: UpdateCheckoutFlowPayload,
  checkoutFlowId: number | string
) {
  const response = await authAxios.put<CheckoutFlowMutationResult>(
    `checkout-flows/${checkoutFlowId}`,
    payload
  );
  return response.data;
}

export async function uploadImageCheckoutFlow(payload: FormData) {
  const response = await authAxios.post<UploadImageCheckoutFlowResponse>(
    'checkout-flows/upload-image',
    payload
  );
  return response.data;
}

export async function uploadDefaultCheckoutFlow(payload: FormData) {
  const response = await authAxios.post<CheckoutFlowMutationResult>(
    'checkout-flows/upload-default',
    payload
  );
  return response.data;
}

export async function getCheckoutFlowPricingOptions() {
  const response = await authAxios.get<GetCheckoutFlowPricingOptionsResponse>(
    'checkout-flows/pricing-options'
  );
  return response.data;
}

export async function deleteCheckoutFlow(checkoutFlowId: number | string) {
  const response = await authAxios.delete<ResponseMessage>(
    `checkout-flows/${checkoutFlowId}`
  );
  return response.data;
}

export async function archiveCheckoutFlow(checkoutFlowId: number | string) {
  const response = await authAxios.post<ResponseMessage>(
    'checkout-flows/archive',
    {
      checkoutflow_id: checkoutFlowId,
    }
  );
  return response.data;
}

export async function unarchiveCheckoutFlow(checkoutFlowId: number | string) {
  const response = await authAxios.post<ResponseMessage>(
    'checkout-flows/unarchive',
    {
      checkoutflow_id: checkoutFlowId,
    }
  );
  return response.data;
}

export async function getLandingPageTemplates() {
  const response = await authAxios.get<GetLandingPageTemplatesResponse>(
    'checkout-flows/templates'
  );
  return response.data;
}

export async function getLandingPageTemplatePreview(
  payload: LandingPageTemplatePreviewPayload,
  subdomain: string
) {
  const mode = process.env.NODE_ENV !== 'production' ? 'staging' : `prod`;
  const response = await authAxios.post<LandingPageTemplatePreviewResponse>(
    'checkout-flows/preview',
    payload
  );
  const htmlToBeInjected = response.data.html
    .replace(/\/prod\//g, `/${mode}/`)
    .replace(/\{\{ subdomain \}\}/g, `${subdomain}`);
  return htmlToBeInjected;
}

export async function getRequiredFields(refresh: boolean) {
  const response = await authAxios.get<GetRequiredFieldsResponse>(
    'checkout-flows/required-fields',
    {
      params: { refresh },
    }
  );
  return response.data;
}

export async function activateCheckoutFlow(
  payload: ActivateCheckoutFlowPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'checkout-flows/activate',
    payload
  );
  return response.data;
}

export async function checkoutFlowPurchasesAllTimeCount(
  checkoutFlowId: number | string
) {
  const response = await authAxios.get<{ count: number }>(
    `checkout-flows/${checkoutFlowId}/all-time-count`
  );
  return response.data;
}

export async function getCheckoutFlowStats(checkoutFlowId: number | string) {
  const response = await authAxios.get<GetCheckoutFlowStatsResponse>(
    `checkout-flows/${checkoutFlowId}/stats`
  );
  return response.data;
}

export async function checkoutFlowInsights(checkoutFlowId: number | string) {
  const response = await authAxios.get<string>(
    `checkout-flows/${checkoutFlowId}/insights`
  );
  return response.data;
}

export async function checkoutFlowPurchasesAllTimeContacts(
  checkoutFlowId: number | string,
  page = 1
) {
  const response = await authAxios.get<CheckoutFlowContactsResponse>(
    `checkout-flows/${checkoutFlowId}/all-time-contacts`,
    { params: { page } }
  );
  return response.data;
}

export async function checkoutFlowAbandonAllTimeContacts(
  checkoutFlowId: number | string,
  page: number
) {
  const response = await authAxios.get<CheckoutFlowContactsResponse>(
    `checkout-flows/${checkoutFlowId}/all-time-abandon-contacts`,
    { params: { page } }
  );
  return response.data;
}

export async function checkoutFlowRecoveredAllTimeContacts(
  checkoutFlowId: number | string,
  page: number
) {
  const response = await authAxios.get<CheckoutFlowContactsResponse>(
    `checkout-flows/${checkoutFlowId}/all-time-recovered-contacts`,
    { params: { page } }
  );
  return response.data;
}

export async function getChildAccountsDailyLandingPageSales(
  page: number,
  limit: number,
  sortField: string | null,
  sortOrder: string | null
) {
  const response =
    await authAxios.get<ChildAccountsDailyLandingPageSalesResponse>(
      `checkout-flows/child-accounts-daily-sales`,
      {
        params: {
          page,
          limit,
          sort_field: sortField && sortOrder ? sortField : undefined,
          order: sortField && sortOrder ? sortOrder : undefined,
        },
      }
    );
  return response.data;
}

export async function getChildAccountsTotalDailyLandingPageSales() {
  const response =
    await authAxios.get<ChildAccountsTotalDailyLandingPageSalesResponse>(
      'checkout-flows/child-accounts-total-daily-sales'
    );
  return response.data;
}
