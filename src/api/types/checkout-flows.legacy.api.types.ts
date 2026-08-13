import type { ResponseMessage } from './accounts.integrations.api.types';

export interface CheckoutFlowSettings {
  link?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  siteId?: string | null;
  vanity?: string;
  product?: Record<string, unknown> | null;
  success?: string;
  contract?: Record<string, unknown> | null;
  discount?: Record<string, unknown> | null;
  redirect?: boolean;
  saleType?: string;
  template?: Record<string, string>;
  subdomain?: string;
  button_text?: string;
  description?: string | null;
  navbar_logo?: string;
  button_color?: string;
  customerType?: string;
  displayPrice?: string | null;
  isDiscounted?: boolean;
  discount_code?: string | null;
  pricing_option?: unknown;
  selectedTemplate?: number;
  isCustomStartDate?: boolean;
  navbar_logo_width?: string;
  shared_gateway_id?: number;
  displayInclusiveTax?: boolean;
  isChargedImmediately?: boolean;
  logo?: string;
  fields?: Array<{ name: string; show?: boolean }>;
  isPermissioned?: boolean;
  selected_permissions?: unknown[];
  permission_mappings?: Array<{ id: number; name: string }>;
  [key: string]: unknown;
}

export interface CheckoutFlow {
  id: number;
  uuid: string;
  account_id?: number;
  contact_list_id?: number;
  name: string;
  settings?: CheckoutFlowSettings;
  published?: number | boolean;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  subdomain?: string;
  access?: string;
  parent_checkoutflow_id?: number | null;
  purchases?: number;
  [key: string]: unknown;
}

export interface CheckoutFlowsParams {
  archived?: boolean;
  [key: string]: unknown;
}

export interface CreateCheckoutFlowPayload {
  name: string;
  [key: string]: unknown;
}

export interface CreateCheckoutFlowResponse {
  checkoutflow: CheckoutFlow;
}

export interface GetCheckoutFlowsResponse {
  checkoutflows: CheckoutFlow[];
}

export interface GetCheckoutFlowResponse {
  checkoutflow: CheckoutFlow;
}

export interface UpdateCheckoutFlowPayload {
  settings?: CheckoutFlowSettings;
  [key: string]: unknown;
}

export type CheckoutFlowMutationResult = string | ResponseMessage;

export interface CheckoutFlowIdPayload {
  checkoutflow_id: number;
}

export interface ActivateCheckoutFlowPayload {
  account_id: number;
}

export interface GetDailyRevenueResponse {
  stats: {
    total_amount: number;
  };
}

export interface GetCheckoutFlowPricingOptionsResponse {
  pricing_options: unknown[];
}

export interface LandingPageTemplate {
  id: number;
  [key: string]: unknown;
}

export interface GetLandingPageTemplatesResponse {
  templates: LandingPageTemplate[];
}

export interface LandingPageTemplatePreviewPayload {
  checkoutflow_uuid: string;
  template_id: number;
  [key: string]: unknown;
}

export interface LandingPageTemplatePreviewResponse {
  html: string;
}

export interface CheckoutFlowRequiredField {
  id: number;
  name: string;
  required: boolean;
  show?: boolean;
}

export interface GetRequiredFieldsResponse {
  fields: CheckoutFlowRequiredField[];
}

export interface GetCheckoutFlowStatsResponse {
  stats: {
    amount: number;
    incomplete: number;
    recovered: number;
  };
}

export interface CheckoutFlowContact {
  id?: number;
  uuid: string;
  first_name?: string | null;
  last_name?: string | null;
  email?: string;
  created_at?: string;
  amount?: number;
}

export interface PaginatedCheckoutFlowContacts {
  data: CheckoutFlowContact[];
  current_page?: number;
  last_page?: number;
  total?: number;
  per_page?: number;
}

export interface CheckoutFlowContactsResponse {
  contacts: PaginatedCheckoutFlowContacts;
}

export interface ChildAccountsDailyLandingPageSalesItem {
  account_name: string;
  daily_sales_amount: number;
}

export interface ChildAccountsDailyLandingPageSalesResponse {
  data: ChildAccountsDailyLandingPageSalesItem[];
  pagination: {
    total: number;
    page_size: number;
    last_page: number;
    current_page: number;
  };
}

export interface ChildAccountsTotalDailyLandingPageSalesResponse {
  stats: {
    total_amount: number;
  };
}

export interface UploadImageCheckoutFlowResponse {
  url: string;
}
