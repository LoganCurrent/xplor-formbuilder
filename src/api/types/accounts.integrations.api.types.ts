/** Shared primitives inferred from component usage. */

export interface NamedRecord {
  name: string;
}

export interface IdRecord {
  id: number | string;
}

export interface IdNamedRecord extends IdRecord, NamedRecord {}

export interface ResponseMessage {
  message: string;
}

export interface PaginatedMetadata {
  total: number;
  limit?: number;
  current_page?: number;
  last_page?: number;
}

export interface UsageItem {
  uuid: string;
  name: string;
}

/** Pike13 */

export interface PikeTokenPayload {
  code: string;
}

export interface PikeTokenPublicResponse extends ResponseMessage {
  tokens: {
    access_token: string;
    refresh_token: string;
  };
  pike_token: boolean;
}

export interface MarkAsAffiliatePayload {
  affiliate: string;
}

export interface PikePlanProductsResponse {
  plans: NamedRecord[];
}

export interface PikeProductTypesResponse {
  types: NamedRecord[];
}

export interface PikeProductCategoriesResponse {
  categories: NamedRecord[];
}

export interface PikeCustomFieldsResponse {
  fields: NamedRecord[];
}

export interface PikeServiceLocationsResponse {
  locations: IdNamedRecord[];
}

/** Assets / documents */

export interface ContactDocument {
  id: number | string;
  type: string;
  name: string;
  created_at: string;
}

export interface PaginatedContactDocuments {
  data: ContactDocument[];
  total: number;
  per_page: number;
  current_page: number;
}

export interface ContactDocumentsResponse {
  documents: PaginatedContactDocuments;
}

export interface OpenContactDocumentPayload {
  contact_id: number | string;
  document_id: number | string;
}

export interface OpenContactDocumentResponse {
  url: string;
}

export interface SavedPdf extends IdRecord {
  name?: string;
  [key: string]: unknown;
}

export interface SavedPdfsResponse {
  pdfs: SavedPdf[];
}

export interface MindbodyReferralTypesResponse {
  types: NamedRecord[];
}

/** Account / admin payloads */

export interface AccountIdPayload {
  account_id: number | string;
}

export interface ActivateWebhookPayload extends AccountIdPayload {}

export interface SetAsCorpPaidPayload extends AccountIdPayload {}

export interface ApplyFranchiseFooterPayload extends AccountIdPayload {}

export interface TimelineTurfedPayload {
  is_timeline_turfed: boolean;
}

export interface TimelineTurfedResponse {
  is_timeline_turfed: boolean;
}

/** Franchise / vendor data */

export interface VendorDataPointRow {
  id: number | string;
  name: string;
  required?: boolean;
  equivalent?: {
    child_id: number | string;
  };
  edit?: boolean;
}

export interface VendorDataTypesResponse {
  parent_data?: VendorDataPointRow[];
  types?: string[];
  page_size?: number;
  total_items?: number;
}

export interface AddVendorDataPointPayload {
  vendor: string;
  name: string;
  type: string;
}

export interface AddVendorDataPointResponse extends ResponseMessage {
  type_id: number | string;
}

export interface UpdateVendorDataPointPayload {
  required: boolean;
}

export interface SaveMappingRelationshipPayload {
  franchise_id: number | string;
  child_id: number | string;
}

export interface VendorFranchiseMappingUsageResponse {
  campaigns: UsageItem[];
  segments: UsageItem[];
  landing_pages?: UsageItem[];
  forms?: UsageItem[];
  waivers?: UsageItem[];
}

export interface FranchiseChildDataParent {
  hq_mapping_point_label?: string;
  [key: string]: unknown;
}

export interface FranchiseAccountChildDataResponse {
  parent_data: FranchiseChildDataParent;
}

export interface UpdateFranchiseMappingsPayload {
  franchise_name: string;
  type_id: number | string;
  type: string;
}

export interface FranchiseMappingAssociationEntry {
  child_account_id: number | string;
  franchise_id: number | string;
  child_datapoints: unknown[];
}

export type SaveFranchiseAccountChildDataAssociationsPayload =
  | FranchiseMappingAssociationEntry[]
  | Record<string, unknown>;

/** Campaigns */

export interface CampaignSubaccountsParams {
  franchise_campaign_id: number | string;
  page?: number;
  limit?: number;
  type?: string;
  search?: string;
  sort?: string;
}

export interface CampaignSubaccountRow {
  content_total_count?: number;
  content_live_count?: number;
  content_paused_count?: number;
  content_draft_count?: number;
  turned_on_at?: string | null;
  paused_at?: string | null;
  campaign_updated_at?: string | null;
  [key: string]: unknown;
}

export interface CampaignSubaccountsResponse {
  campaigns: CampaignSubaccountRow[];
  metadata: PaginatedMetadata;
}

export interface AggregatedSubaccountsResponse {
  subaccounts: CampaignSubaccountRow[];
  metadata: PaginatedMetadata;
}

/** Merge tags */

export interface MergeTagPayload {
  identifier: string;
  label?: string;
  value?: string;
  franchise?: boolean;
  sync_with_child_accounts?: boolean;
}

/** Marianatek auth / locations */

export interface SaveMTTokenPayload {
  site: string;
  access_token: string;
  refresh_token: string;
  scope: string;
}

export interface SaveZFCredentialsPayload {
  client_id: string;
  client_secret: string;
}

export interface SaveZFCredentialsResponse extends ResponseMessage {
  sites: IdNamedRecord[];
}

export interface LinkZFLocationsPayload {
  sites: Array<number | string>;
}

export interface MTLinkLocationsPayload {
  location_ids: Array<number | string>;
}

export interface DeintegrateAccountLocationsPayload {
  location_ids: Array<number | string>;
}

/** Marianatek catalog */

export interface MTCredit extends IdNamedRecord {
  [key: string]: unknown;
}

export interface MTCreditsParams {
  freeCredits?: boolean;
  params?: Record<string, unknown> | null;
}

export interface MTCreditsResponse {
  credits: MTCredit[];
}

export interface MTMembershipsResponse {
  memberships: IdNamedRecord[];
}

export interface MTLinkedLocationsResponse {
  locations: IdNamedRecord[];
}

export interface MTUserTagsResponse {
  user_tags: IdNamedRecord[];
}

export interface MTInstructorsResponse {
  instructors: IdNamedRecord[];
}

export interface MTClassTypesResponse {
  class_types: IdNamedRecord[];
}

export interface MTClassTimesResponse {
  class_times: IdNamedRecord[];
}

export interface MTProductsResponse {
  products: IdNamedRecord[];
}

export interface MTProductClassesResponse {
  product_classes: IdNamedRecord[];
}

export interface MTVisitStatusesResponse {
  visit_statuses: IdNamedRecord[];
}

export interface MTMembershipStatusesResponse {
  membership_statuses: Record<string, IdNamedRecord> | IdNamedRecord[];
}

export interface MTGatewaysResponse {
  gateways: Array<IdRecord & { [key: string]: unknown }>;
}

export interface MTDiscountsResponse {
  discounts: IdNamedRecord[];
}

export type MTChildProductType = 'credits' | 'products' | string;

export type MTChildProductsResponse = Record<
  MTChildProductType,
  IdNamedRecord[]
>;

export interface MarianatekProductTaxRateResponse {
  percentage?: number | string | null;
  min_applicable?: number | null;
}

export interface DiscountMergeTagsResponse {
  merge_tags: Array<{
    identifier: string;
    label?: string;
    value?: string;
    [key: string]: unknown;
  }>;
}

export interface RestoreMergeTagsPreviewChange {
  row: number;
  account_id: number;
  account_name: string | null;
  identifier: string;
  previous_value: string | null;
  new_value: string | null;
}

export interface RestoreMergeTagsFromCsvResponse {
  dry_run: boolean;
  total_records: number;
  updated: number;
  not_found: number;
  skipped: number;
  row_notes: string[];
  preview_changes?: RestoreMergeTagsPreviewChange[];
}

/** Vimeo */

export interface AddVimeoIntegrationPayload {
  api_key: string;
}

export interface VimeoProductsResponse {
  products: IdNamedRecord[];
}

export interface VimeoStatusesResponse {
  statuses: IdNamedRecord[];
}

/** Enterprise helpers */

export interface EnterpriseHelpersPayload {
  make_franchise?: boolean;
  create_stripe?: boolean;
  link_stripe?: boolean;
  subscription_id?: string;
  [key: string]: unknown;
}

/** Franchisee onboarding */

export interface NewFranchiseeAccountPayload {
  name: string;
  website_url: string;
  type: string;
  timezone: string | null;
}
