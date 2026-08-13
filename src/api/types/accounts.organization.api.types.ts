import type {
  NamedRecord,
  ResponseMessage,
} from './accounts.integrations.api.types';

/** Shared */

export interface AccountRecord {
  id?: number;
  name?: string;
  website?: string;
  type?: string;
  timezone?: string | null;
  metadata?: string;
  did_setup_landing_page?: boolean;
  [key: string]: unknown;
}

export type UpdateAccountPayload = Record<string, unknown>;

/** Account */

export interface AvailableCategoriesResponse {
  categories: NamedRecord[] | string[];
}

export interface CurrentAccountResponse {
  account: AccountRecord;
}

export interface CreateAccountPayload {
  name: string;
  website: string;
  type: string;
  timezone: string | null;
}

export interface CreateAccountResponse {
  account: AccountRecord & { id: number };
}

/** Team */

export interface TeamMember {
  id?: number | string;
  first_name?: string;
  last_name?: string;
  email?: string;
  permission?: string;
  confirmed?: boolean;
  [key: string]: unknown;
}

export interface TeamMembersApiResponse {
  members: Record<string, TeamMember>;
  multi?: boolean;
}

export interface AccountUser {
  id: number | string;
  permission?: string;
  first_name?: string;
  last_name?: string;
  subscribe_activity?: boolean;
  subscribe_alert?: boolean;
  [key: string]: unknown;
}

export interface AccountUserResponse {
  account_user: AccountUser;
}

export interface AddAccountUserPayload {
  first_name: string;
  last_name: string;
  email: string;
  permission: string;
  is_super_user?: boolean;
}

export interface ReinviteAccountUserPayload {
  email?: string;
  [key: string]: unknown;
}

export interface UpdateMultiLocationSyncPayload {
  [key: string]: unknown;
}

/** Integrations */

export interface Integration {
  vendor: string;
  [key: string]: unknown;
}

export interface ActiveIntegrationsResponse {
  integrations: Integration[];
}

export interface AddOnConfigurationPayload {
  add_on_configuration: Record<string, unknown>;
}

export type AddOnConfigurationResponse = ResponseMessage | string;

export interface ActivateMindbodySitePayload {
  site_id: number;
}

export interface ActivateMindbodySiteResponse {
  url: string;
}

/** Account email metadata */

export interface AccountEmailMetadataResponse {
  account_emails_metadata: Record<string, unknown> | null;
}

/** Mindbody catalog */

export interface PricingOptionsResponse {
  pricing_options: NamedRecord[];
}

export interface ProductsResponse {
  products: NamedRecord[];
}

export interface ContractsResponse {
  contracts: NamedRecord[];
}

export interface ServiceCategoriesResponse {
  service_categories: NamedRecord[];
}

export interface RevenueCategoriesResponse {
  revenue_categories: NamedRecord[];
}

export interface MindbodyClassesResponse {
  classes: NamedRecord[];
  statuses: NamedRecord[];
}

export interface EnrollmentsResponse {
  enrollments: NamedRecord[];
}

export interface StaffNamesResponse {
  staff_names: NamedRecord[];
}

export interface StaffesResponse {
  staffes: NamedRecord[];
}

export interface ClassTimesResponse {
  class_times: NamedRecord[];
}

export interface MindbodyMembershipsResponse {
  membership_types: NamedRecord[];
  membership_statuses: NamedRecord[];
}

export interface MindbodyIndexesResponse {
  indexes: NamedRecord[];
}

export interface PastSentEmailsResponse {
  past_emails: NamedRecord[];
}

export interface ActivationCodeData {
  url: string;
  code: string;
}

export interface ActivationCodeResponse {
  activation: ActivationCodeData;
}

/** Assets */

export interface AssetImage {
  uuid: string;
  name: string;
  url: string;
  created_at: string;
  account_id?: number;
  img_width?: number;
  img_height?: number;
  selected?: boolean;
  [key: string]: unknown;
}

export interface AssetImagesResponse {
  folders: string[];
  current_files: AssetImage[];
}

export interface SavedLink {
  uuid?: string;
  name?: string;
  url?: string;
  link_name?: string;
  link?: string;
  [key: string]: unknown;
}

export interface SavedLinksResponse {
  saved_links: SavedLink[];
}

export interface SaveSavedLinksPayload {
  type: 'link';
  link_name: string;
  link: string;
}

export interface CreateFolderPayload {
  type: 'folder';
  folder_name: string;
}

export interface DeleteImagesPayload {
  type: 'image';
  images: string[];
}

export interface DeleteFolderPayload {
  type: 'folder';
  folder: string;
}

export type DeleteAssetsPayload = DeleteImagesPayload | DeleteFolderPayload;

export interface MoveImagesPayload {
  images: string[];
  target: string;
}

export interface SaveImageFromAviaryPayload {
  [key: string]: unknown;
}

export interface UpdateAccountAssetPayload {
  [key: string]: unknown;
}

/** Billing */

export interface BillingSubscription {
  none?: boolean;
  subscription_name?: string;
  subscription_ends_at?: string;
  [key: string]: unknown;
}

export interface BillingMetadata {
  card_last_four?: string;
  [key: string]: unknown;
}

export interface BillingTier {
  english?: string;
  monthly?: number;
  [key: string]: unknown;
}

export interface BillingInvoice {
  id?: string | number;
  [key: string]: unknown;
}

export interface BillingResponse {
  subscription: BillingSubscription;
  billing_metadata?: BillingMetadata | null;
  tier?: BillingTier | null;
  billing_contacts?: number;
  invoices?: BillingInvoice[];
}

export interface AdminBillingSubscription {
  id?: string;
  subscription_id: string;
  name: string;
  amount: number;
  created: string;
  [key: string]: unknown;
}

export interface AdminBillingResponse {
  subscriptions: AdminBillingSubscription[];
  customer_url: string;
}

export interface CancelSubscriptionPayload {
  subscription_id: string;
}

export interface UpdateAccountCardPayload {
  token: string;
}

export interface UpgradeAccountPayload {
  [key: string]: unknown;
}

export interface InvoiceResponse {
  invoice: Blob | ArrayBuffer | string;
}

export interface EditSubdomainPayload {
  subdomain: string;
}

/** Children / reporting / twilio */

export interface ChildrenAccountsResponse {
  children: NamedRecord[];
}

export interface TaskReportingResponse {
  stats: Record<string, unknown>[];
}

export interface TwilioDataResponse {
  phones: unknown[];
  total: unknown[];
  stats: { monthly: unknown[] };
}

/** User groups */

export interface UserGroup {
  id: number | string;
  name: string;
  [key: string]: unknown;
}

export interface UserGroupsResponse {
  user_groups: UserGroup[];
}

export interface UserGroupPayload {
  name: string;
  sync?: boolean;
}

export interface UsersInGroupResponse {
  users?: NamedRecord[];
  [key: string]: unknown;
}

export interface AddUserToGroupPayload {
  user_id: number | string;
  user_group_id: number | string;
}

export interface RemoveFromGroupPayload {
  user_id: number | string;
  user_group_id: number | string;
}

/** Pike13 */

export interface PikeStaffMembersResponse {
  staffes: NamedRecord[];
}

export interface PikePaymentOptionsResponse {
  payment_options: NamedRecord[];
}

export interface PikeServiceNamesResponse {
  service_names: NamedRecord[];
}

export interface PikeEventsResponse {
  events: NamedRecord[];
}

export interface PikePersonPlansResponse {
  plans: NamedRecord[];
}

export interface PikePlanTypesResponse {
  types: NamedRecord[];
}

export interface PikePlanCategoriesResponse {
  categories: NamedRecord[];
}

export interface PikeSourceNamesResponse {
  source_names: NamedRecord[];
}

export interface PikeProductsResponse {
  products: NamedRecord[];
}
