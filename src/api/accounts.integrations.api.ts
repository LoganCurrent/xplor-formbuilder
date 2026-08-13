import authAxios from './AuthAxios';
import type {
  ActivateWebhookPayload,
  AddVendorDataPointPayload,
  AddVendorDataPointResponse,
  AddVimeoIntegrationPayload,
  AggregatedSubaccountsResponse,
  ApplyFranchiseFooterPayload,
  CampaignSubaccountsParams,
  CampaignSubaccountsResponse,
  ContactDocumentsResponse,
  DeintegrateAccountLocationsPayload,
  DiscountMergeTagsResponse,
  EnterpriseHelpersPayload,
  FranchiseAccountChildDataResponse,
  LinkZFLocationsPayload,
  MarianatekProductTaxRateResponse,
  MarkAsAffiliatePayload,
  MergeTagPayload,
  MindbodyReferralTypesResponse,
  MTChildProductType,
  MTChildProductsResponse,
  MTClassTimesResponse,
  MTClassTypesResponse,
  MTCreditsParams,
  MTCreditsResponse,
  MTDiscountsResponse,
  MTGatewaysResponse,
  MTInstructorsResponse,
  MTLinkLocationsPayload,
  MTLinkedLocationsResponse,
  MTMembershipsResponse,
  MTMembershipStatusesResponse,
  MTProductClassesResponse,
  MTProductsResponse,
  MTUserTagsResponse,
  MTVisitStatusesResponse,
  NewFranchiseeAccountPayload,
  OpenContactDocumentPayload,
  OpenContactDocumentResponse,
  PikeCustomFieldsResponse,
  PikePlanProductsResponse,
  PikeProductCategoriesResponse,
  PikeProductTypesResponse,
  PikeServiceLocationsResponse,
  PikeTokenPayload,
  PikeTokenPublicResponse,
  ResponseMessage,
  RestoreMergeTagsFromCsvResponse,
  SaveFranchiseAccountChildDataAssociationsPayload,
  SaveMappingRelationshipPayload,
  SaveMTTokenPayload,
  SaveZFCredentialsPayload,
  SaveZFCredentialsResponse,
  SavedPdfsResponse,
  SetAsCorpPaidPayload,
  TimelineTurfedPayload,
  TimelineTurfedResponse,
  UpdateFranchiseMappingsPayload,
  UpdateVendorDataPointPayload,
  VendorDataTypesResponse,
  VendorFranchiseMappingUsageResponse,
  VimeoProductsResponse,
  VimeoStatusesResponse,
} from './types/accounts.integrations.api.types';

export async function getPikePlanProducts() {
  const response = await authAxios.get<PikePlanProductsResponse>(
    'accounts/pike13/plan-products'
  );
  return response.data;
}

export async function getPikeProductTypes() {
  const response = await authAxios.get<PikeProductTypesResponse>(
    'accounts/pike13/product-types'
  );
  return response.data;
}

export async function getPikeProductCategories() {
  const response = await authAxios.get<PikeProductCategoriesResponse>(
    'accounts/pike13/product-categories'
  );
  return response.data;
}

export async function addTemplates() {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/add-templates'
  );
  return response.data;
}

export async function activateSMS() {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/activate-sms'
  );
  return response.data;
}

export async function markAsAffiliate(payload: MarkAsAffiliatePayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/affiliate',
    payload
  );
  return response.data;
}

export async function pikeToken(payload: PikeTokenPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/pike-token',
    payload
  );
  return response.data;
}

export async function pikeTokenPublic(payload: PikeTokenPayload) {
  const response = await authAxios.post<PikeTokenPublicResponse>(
    'accounts/pike-public-token',
    payload
  );
  return response.data;
}

export async function getPikeCustomFields() {
  const response = await authAxios.get<PikeCustomFieldsResponse>(
    'accounts/pike13/custom-fields'
  );
  return response.data;
}

export async function getPikeServiceLocations() {
  const response = await authAxios.get<PikeServiceLocationsResponse>(
    'accounts/pike13/service-locations'
  );
  return response.data;
}

export async function getSavedPdfs() {
  const response = await authAxios.get<SavedPdfsResponse>(
    'accounts/assets/pdfs'
  );
  return response.data;
}

export async function getMindbodyReferralTypes() {
  const response = await authAxios.get<MindbodyReferralTypesResponse>(
    'accounts/mindbody/referral-types'
  );
  return response.data;
}

export async function getContactDocuments(
  contactId: number | string,
  page?: number
) {
  const response = await authAxios.get<ContactDocumentsResponse>(
    `accounts/assets/contact/${contactId}`,
    {
      params: { page },
    }
  );
  return response.data;
}

export async function openContactDocument(payload: OpenContactDocumentPayload) {
  const response = await authAxios.post<OpenContactDocumentResponse>(
    'accounts/assets/contact/document',
    payload
  );
  return response.data;
}

export async function deleteContactDocument(
  contactId: number | string,
  documentId: number | string
) {
  const response = await authAxios.delete<ResponseMessage>(
    `accounts/assets/contact/${contactId}/document/${documentId}`
  );
  return response.data;
}

export async function uploadContactDocument(payload: FormData) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/assets/contact/upload',
    payload
  );
  return response.data;
}

export async function setAsCorpPaid(payload: SetAsCorpPaidPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/set-corp-paid',
    payload
  );
  return response.data;
}

export async function activateWebhook(payload: ActivateWebhookPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/pike13/webhooks',
    payload
  );
  return response.data;
}

export async function getVendorDataTypes(type = '', query = '', page = 1) {
  const response = await authAxios.get<VendorDataTypesResponse>(
    'accounts/franchise/data-types',
    {
      params: { type, query, page },
    }
  );
  return response.data;
}

export async function addVendorDataPoint(payload: AddVendorDataPointPayload) {
  const response = await authAxios.post<AddVendorDataPointResponse>(
    'accounts/franchise/data-point',
    payload
  );
  return response.data;
}

export async function updateVendorDataPoint(
  id: number | string,
  payload: UpdateVendorDataPointPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `accounts/franchise/data-point/${id}`,
    payload
  );
  return response.data;
}

export async function getVendorFranchiseMappingUsage(
  type: string,
  type_id: number | string
) {
  const response = await authAxios.get<VendorFranchiseMappingUsageResponse>(
    'accounts/franchise/campaigns',
    {
      params: { type, type_id },
    }
  );
  return response.data;
}

export async function deleteVendorDataPoint(
  type: string,
  type_id: number | string
) {
  const response = await authAxios.delete<ResponseMessage>(
    `accounts/franchise/data-point/${type_id}`,
    { params: { type } }
  );
  return response.data;
}

export async function syncVendorData() {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/franchise/sync'
  );
  return response.data;
}

export async function saveMappingRelationship(
  payload: SaveMappingRelationshipPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/franchise/map',
    payload
  );
  return response.data;
}

export async function campaignSubaccounts({
  franchise_campaign_id,
  page,
  limit,
  type,
  search,
  sort,
}: CampaignSubaccountsParams) {
  const response = await authAxios.get<CampaignSubaccountsResponse>(
    `v2/campaigns/${franchise_campaign_id}/subaccounts`,
    { params: { page, limit, type, search, sort } }
  );
  return response.data;
}

export async function newMergeTag(payload: MergeTagPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/merge-tags',
    payload
  );
  return response.data;
}

export async function updateMergeTag(
  mergeTagId: number | string,
  payload: MergeTagPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `accounts/merge-tags/${mergeTagId}`,
    payload
  );
  return response.data;
}

export async function deleteMergeTag(
  mergeTagId: number | string,
  delete_in_associated_child_accounts: boolean
) {
  const response = await authAxios.delete<ResponseMessage>(
    `accounts/merge-tags/${mergeTagId}`,
    {
      data: { delete_in_associated_child_accounts },
    }
  );
  return response.data;
}

export async function syncMergeTags() {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/merge-tags/sync'
  );
  return response.data;
}

export async function getDiscountMergeTags(onlyHq = false) {
  const response = await authAxios.get<DiscountMergeTagsResponse>(
    'accounts/merge-tags/discounts',
    {
      params: { only_hq: onlyHq },
    }
  );
  return response.data;
}

export async function restoreMergeTagsFromCsv(formData: FormData) {
  const response = await authAxios.post<RestoreMergeTagsFromCsvResponse>(
    'maintenance/restore-merge-tags-from-csv',
    formData
  );
  return response.data;
}

export async function newFranchiseeAccount(
  payload: NewFranchiseeAccountPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/new-franchisee',
    payload
  );
  return response.data;
}

export async function getMTMemberships() {
  const response = await authAxios.get<MTMembershipsResponse>(
    'accounts/marianatek/memberships'
  );
  return response.data;
}

export async function getMTLinkedLocations() {
  const response = await authAxios.get<MTLinkedLocationsResponse>(
    'accounts/marianatek/linked-locations'
  );
  return response.data;
}

export async function saveMTToken(payload: SaveMTTokenPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/marianatek/save-credentials',
    payload
  );
  return response.data;
}

export async function saveZFCredentials(payload: SaveZFCredentialsPayload) {
  const response = await authAxios.post<SaveZFCredentialsResponse>(
    'accounts/zingfit/save-credentials',
    payload
  );
  return response.data;
}

export async function linkZFLocations(payload: LinkZFLocationsPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/zingfit/link-locations',
    payload
  );
  return response.data;
}

export async function markAsZingfitFree() {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/zingfit/mark-as-free'
  );
  return response.data;
}

export async function MTLinkLocations(payload: MTLinkLocationsPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/marianatek/link-locations',
    payload
  );
  return response.data;
}

export async function MTCredits({
  freeCredits = false,
  params = null,
}: MTCreditsParams = {}) {
  const creditsURL = freeCredits
    ? 'accounts/marianatek/free-child-credits'
    : 'accounts/marianatek/credits';
  const response = await authAxios.get<MTCreditsResponse>(creditsURL, {
    params,
  });
  return response.data;
}

export async function MTCreditsWithoutClassPass() {
  const response = await authAxios.get<MTCreditsResponse>(
    'accounts/marianatek/credits'
  );
  return response.data.credits.filter((credit) => credit.name !== 'ClassPass');
}

export async function MTUserTags() {
  const response = await authAxios.get<MTUserTagsResponse>(
    'accounts/marianatek/user-tags'
  );
  return response.data;
}

export async function MTInstructors() {
  const response = await authAxios.get<MTInstructorsResponse>(
    'accounts/marianatek/instructors'
  );
  return response.data;
}

export async function MTClassTypes() {
  const response = await authAxios.get<MTClassTypesResponse>(
    'accounts/marianatek/class-types'
  );
  return response.data;
}

export async function MTClassTimes() {
  const response = await authAxios.get<MTClassTimesResponse>(
    'accounts/marianatek/class-times'
  );
  return response.data;
}

export async function MTProducts() {
  const response = await authAxios.get<MTProductsResponse>(
    'accounts/marianatek/products'
  );
  return response.data;
}

export async function MTChildProducts(
  type: MTChildProductType | null = null,
  limit: number | null = null,
  offset: number | null = null,
  search: string | null = null
) {
  const response = await authAxios.get<MTChildProductsResponse>(
    'accounts/marianatek/child-products',
    {
      params: {
        type: type ? type : undefined,
        limit: limit !== null ? limit : undefined,
        offset: offset !== null ? offset : undefined,
        search: search ? search : undefined,
      },
    }
  );
  return response.data;
}

export async function MTRefreshChildProducts() {
  const response = await authAxios.get<ResponseMessage>(
    'accounts/marianatek/refresh-child-products'
  );
  return response.data;
}

export async function MTProductClasses() {
  const response = await authAxios.get<MTProductClassesResponse>(
    'accounts/marianatek/product-classes'
  );
  return response.data;
}

export async function MTVisitStatuses() {
  const response = await authAxios.get<MTVisitStatusesResponse>(
    'accounts/marianatek/visit-statuses'
  );
  return response.data;
}

export async function MTMembershipStatuses() {
  const response = await authAxios.get<MTMembershipStatusesResponse>(
    'accounts/marianatek/membership-statuses'
  );
  return response.data;
}

export async function MTGateways() {
  const response = await authAxios.get<MTGatewaysResponse>(
    'accounts/marianatek/gateways'
  );
  return response.data;
}

export async function MTDiscounts(type?: string) {
  const response = await authAxios.get<MTDiscountsResponse>(
    'accounts/marianatek/discounts',
    {
      params: { type },
    }
  );
  return response.data;
}

export async function getMarianatekProductTaxRate(productId: number | string) {
  const response = await authAxios.get<MarianatekProductTaxRateResponse>(
    `accounts/marianatek/products/${productId}/tax-rate`
  );
  return response.data;
}

export async function syncBranding() {
  const response = await authAxios.post<ResponseMessage>('accounts/sync-brand');
  return response.data;
}

export async function applyEmailToItems() {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/apply-emails'
  );
  return response.data;
}

export async function applyFranchiseFooter(
  payload: ApplyFranchiseFooterPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/franchise/footer',
    payload
  );
  return response.data;
}

export async function addVimeoIntegration(payload: AddVimeoIntegrationPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/integrations/vimeo',
    payload
  );
  return response.data;
}

export async function getVimeoProducts() {
  const response = await authAxios.get<VimeoProductsResponse>(
    'accounts/vimeo/products'
  );
  return response.data;
}

export async function getVimeoStatuses() {
  const response = await authAxios.get<VimeoStatusesResponse>(
    'accounts/vimeo/statuses'
  );
  return response.data;
}

export async function enterpriseHelpers(payload: EnterpriseHelpersPayload) {
  const response = await authAxios.post<ResponseMessage>(
    '/accounts/enterprise-helpers',
    payload
  );
  return response.data;
}

export async function getIsTimelineTurfed() {
  const response = await authAxios.get<TimelineTurfedResponse>(
    'accounts/turf-timeline'
  );
  return response.data;
}

export async function updatetIsTimelineTurfed(payload: TimelineTurfedPayload) {
  const response = await authAxios.post<TimelineTurfedResponse>(
    'accounts/turf-timeline',
    payload
  );
  return response.data;
}

export async function getFranchiseAccountChildData(
  type: string,
  type_id: number | string
) {
  const response = await authAxios.get<FranchiseAccountChildDataResponse>(
    'accounts/franchise/child-data',
    {
      params: { type, type_id },
    }
  );
  return response.data;
}

export async function saveFranchiseAccountChildDataAssociationEquivalents(
  payload: SaveFranchiseAccountChildDataAssociationsPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/franchise/save-map',
    payload
  );
  return response.data;
}

export async function saveMultipleFranchiseAccountChildDataAssociations(
  payload: SaveFranchiseAccountChildDataAssociationsPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/franchise/save-map-bulk',
    payload
  );
  return response.data;
}

export async function deintegrateAccountLocations(
  id: number | string,
  locations: DeintegrateAccountLocationsPayload
) {
  const response = await authAxios.post<ResponseMessage>(
    `accounts/marianatek/unlink-location/${id}`,
    locations
  );
  return response.data;
}

export async function deactivateMindbodyIntegration(id: number | string) {
  const response = await authAxios.post<ResponseMessage>(
    `/accounts/mindbody/deintegrate/${id}`
  );
  return response.data;
}

export async function updateFranchiseMappings(
  payload: UpdateFranchiseMappingsPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    'accounts/franchise/update',
    payload
  );
  return response.data;
}

export async function getAggregatedSubaccounts(
  id: number | string,
  page = 1,
  limit = 10,
  search = '',
  sortOrder: string | null = null,
  sortField: string | null = null
) {
  const response = await authAxios.get<AggregatedSubaccountsResponse>(
    `campaigns/${id}/aggregate-metrics/subaccounts`,
    {
      params: {
        page,
        limit,
        search,
        sort: sortField && sortOrder ? `${sortField}_${sortOrder}` : undefined,
      },
    }
  );
  return response.data;
}
