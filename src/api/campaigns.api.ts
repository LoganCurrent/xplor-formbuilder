import authAxios from './AuthAxios';
import type {
  AllowReenterPayload,
  CampaignDebugPayload,
  CampaignDebugResponse,
  CampaignMutationResponse,
  CampaignPauseAllPayload,
  CampaignRunAutoItemsType,
  CreateCampaignFolderPayload,
  CreateCampaignItemPayload,
  CreateCampaignPayload,
  CreateCampaignResponse,
  DeleteContactsFromCampaignPayload,
  ExportCampaignDataPayload,
  GetActiveCampaignsNumResponse,
  GetAggregatedStatsResponse,
  GetAutomationConversionNumResponse,
  GetAutomationConversionsCountResponse,
  GetAutoSentItemsTodayNumResponse,
  GetCampaignContactsResponse,
  GetCampaignFolderResponse,
  GetCampaignItemResponse,
  GetCampaignItemsResponse,
  GetCampaignParams,
  GetCampaignResponse,
  GetCampaignsSmallResponse,
  GetCampaignTemplateResponse,
  GetCampaignTemplatesResponse,
  GetCampaignFoldersResponse,
  RefreshEntryRuleProductNamesResponse,
  GetChildAccountsDailyAutomationConversionsTotalSumResponse,
  GetSyncedAutomationsWithChildAccountsCountResponse,
  GetSyncedAutomationsWithChildAccountsResponse,
  LinkCampaignToGroupPayload,
  ManualEnrollPayload,
  MassAddToCampaignPayload,
  PushToFranchiseesPayload,
  ReplicateAccountPayload,
  ReplicateCampaignPayload,
  RestoreInCampaignPayload,
  SyncCampaignFolderPayload,
  SyncChangesCampaignsPayload,
  SyncChildCampaignV2Payload,
  UnarchiveCampaignsPayload,
  UnlinkCampaignToGroupPayload,
  UpdateCampaignFolderPayload,
  UpdateCampaignItemPayload,
  UpdateCampaignOrderInCampaignFolderPayload,
  UpdateCampaignOrderPayload,
  UpdateCampaignPayload,
  UploadContactsCampaignPayload,
} from './types/campaigns.api.types';

export async function restoreInCampaign(payload: RestoreInCampaignPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/put-back',
    payload
  );
  return response.data;
}

export async function getAutomationConversionNum() {
  const response = await authAxios.get<GetAutomationConversionNumResponse>(
    'campaigns/daily-automation-conversions'
  );
  return response.data;
}

export async function getActiveCampaignsNum() {
  const response = await authAxios.get<GetActiveCampaignsNumResponse>(
    'campaigns/active-count'
  );
  return response.data;
}

export async function getAutoSentItemsTodayNum() {
  const response = await authAxios.get<GetAutoSentItemsTodayNumResponse>(
    'campaigns/items/sent-items-count'
  );
  return response.data;
}

export async function massAddToCampaign(payload: MassAddToCampaignPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/mass-add',
    payload
  );
  return response.data;
}

export async function createCampaign(payload: CreateCampaignPayload) {
  const response = await authAxios.post<CreateCampaignResponse>(
    'campaigns',
    payload
  );
  return response.data;
}

export async function getCampaign(
  uuid: string,
  include: GetCampaignParams['include'] = null
) {
  const response = await authAxios.get<GetCampaignResponse>(
    `campaigns/${uuid}`,
    {
      params: {
        include: include ? include : undefined,
      },
    }
  );
  return response.data;
}

export async function deleteCampaign(campaignId: number | string) {
  const response = await authAxios.delete<CampaignMutationResponse>(
    `campaigns/${campaignId}`
  );
  return response.data;
}

export async function addContactCampaign(payload: ManualEnrollPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/manual-enroll',
    payload
  );
  return response.data;
}

export async function uploadContactsCampaign(
  payload: UploadContactsCampaignPayload
) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/upload-contacts',
    payload
  );
  return response.data;
}

export async function addNewGoalCampaign(
  campaignId: number | string,
  payload: UpdateCampaignPayload
) {
  const response = await authAxios.put<CampaignMutationResponse>(
    `campaigns/${campaignId}`,
    payload
  );
  return response.data;
}

export async function deleteGoalCampaign(
  campaignId: number | string,
  payload: UpdateCampaignPayload
) {
  const response = await authAxios.put<CampaignMutationResponse>(
    `campaigns/${campaignId}`,
    payload
  );
  return response.data;
}

export async function updateCampaign(
  campaignId: number | string,
  payload: UpdateCampaignPayload
) {
  const response = await authAxios.put<CampaignMutationResponse>(
    `campaigns/${campaignId}`,
    payload
  );
  return response.data;
}

export async function updateCampaignOrder(payload: UpdateCampaignOrderPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/order',
    payload
  );
  return response.data;
}

export async function updateCampaignOrderInCampaignFolder({
  folderId,
  order,
}: UpdateCampaignOrderInCampaignFolderPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    `campaign-folders/${folderId}/order`,
    {
      order,
    }
  );
  return response.data;
}

export async function copyCampaign(campaignId: number | string) {
  const response = await authAxios.post<CampaignMutationResponse>(
    `campaigns/${campaignId}/copy`
  );
  return response.data;
}

export async function refreshEntryRuleProductNames(campaignUuid: string) {
  const response = await authAxios.post<RefreshEntryRuleProductNamesResponse>(
    `campaigns/${campaignUuid}/refresh-entry-rule-product-names`
  );
  return response.data;
}

export async function replicateAccount(payload: ReplicateAccountPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/account-replicate',
    payload
  );
  return response.data;
}

export async function createCampaignItem(payload: CreateCampaignItemPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/items',
    payload
  );
  return response.data;
}

export async function getCampaignItem(uuid: string) {
  const response = await authAxios.get<GetCampaignItemResponse>(
    `campaigns/items/${uuid}`
  );
  return response.data;
}

export async function getCampaignItems(campaignId: number | string) {
  const response = await authAxios.get<GetCampaignItemsResponse>(
    `campaigns/${campaignId}/items/`
  );
  return response.data;
}

export async function updateCampaignItem(
  campaignItemId: number | string,
  payload: UpdateCampaignItemPayload
) {
  const response = await authAxios.put<CampaignMutationResponse>(
    `campaigns/items/${campaignItemId}`,
    payload
  );
  return response.data;
}

export async function deleteCampaignItem(campaignItemId: number | string) {
  const response = await authAxios.delete<CampaignMutationResponse>(
    `campaigns/items/${campaignItemId}`
  );
  return response.data;
}

export async function enrolledContactsCampaign(
  campaignId: number | string,
  page: number,
  query: string,
  limit: number
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/${campaignId}/enrolled-contacts`,
    {
      params: {
        page,
        query,
        limit,
      },
    }
  );
  return response.data;
}

export async function historyContactsCampaign(
  campaignId: number | string,
  page: number,
  query: string,
  limit: number
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/${campaignId}/history-contacts`,
    {
      params: {
        page,
        query,
        limit,
      },
    }
  );
  return response.data;
}

export async function goalContactsCampaign(
  campaignId: number | string,
  page: number,
  query: string,
  limit: number,
  isAlternativeExit = false
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/${campaignId}/goal-contacts`,
    {
      params: {
        page,
        limit,
        query,
        type: isAlternativeExit ? 'alternativeExit' : undefined,
      },
    }
  );
  return response.data;
}

export async function deleteContactsFromCampaign(
  campaignId: number | string,
  payload: DeleteContactsFromCampaignPayload
) {
  const response = await authAxios.post<CampaignMutationResponse>(
    `campaigns/${campaignId}/delete-contacts`,
    payload
  );
  return response.data;
}

export async function contactsCreatedTask(
  campaignItemId: number | string,
  page: number
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/items/${campaignItemId}/contacts-created-task`,
    {
      params: {
        page,
      },
    }
  );
  return response.data;
}

export async function contactsCreatedSms(
  campaignItemId: number | string,
  page: number
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/items/${campaignItemId}/contacts-created-sms`,
    {
      params: {
        page,
      },
    }
  );
  return response.data;
}

export async function contactsSentSms(
  campaignItemId: number | string,
  page: number
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/items/${campaignItemId}/contacts-sent-sms`,
    {
      params: {
        page,
      },
    }
  );
  return response.data;
}

export async function contactsScheduledEmail(campaignItemId: number | string) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/items/${campaignItemId}/contacts-scheduled-email`
  );
  return response.data;
}

export async function copyCampaignItem(campaignItemId: number | string) {
  const response = await authAxios.post<CampaignMutationResponse>(
    `campaigns/items/${campaignItemId}/copy`
  );
  return response.data;
}

export async function getCampaignTemplates() {
  const response = await authAxios.get<GetCampaignTemplatesResponse>(
    'campaigns/templates'
  );
  return response.data;
}

export async function getCampaignTemplate(campaignTemplateId: number | string) {
  const response = await authAxios.get<GetCampaignTemplateResponse>(
    `campaigns/templates/${campaignTemplateId}`
  );
  return response.data;
}

export async function replicateCampaign(payload: ReplicateCampaignPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/replicate',
    payload
  );
  return response.data;
}

export async function getCampaignsSmall() {
  const response =
    await authAxios.get<GetCampaignsSmallResponse>('campaigns/small');
  return response.data;
}

export async function createCampaignFolder(
  payload: CreateCampaignFolderPayload
) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaign-folders',
    payload
  );
  return response.data;
}

export async function getCampaignFolders() {
  const response =
    await authAxios.get<GetCampaignFoldersResponse>('campaign-folders');
  return response.data;
}

export async function updateCampaignFolder(
  folderId: number | string,
  payload: UpdateCampaignFolderPayload
) {
  const response = await authAxios.put<CampaignMutationResponse>(
    `campaign-folders/${folderId}`,
    payload
  );
  return response.data;
}

export async function getCampaignFolder(folderId: number | string) {
  const response = await authAxios.get<GetCampaignFolderResponse>(
    `campaign-folders/${folderId}`
  );
  return response.data;
}

export async function linkCampaignToGroup(payload: LinkCampaignToGroupPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaign-folders/link',
    payload
  );
  return response.data;
}

export async function unlinkCampaignToGroup(
  payload: UnlinkCampaignToGroupPayload
) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaign-folders/unlink',
    payload
  );
  return response.data;
}

export async function deleteCampaignGroup(folderId: number | string) {
  const response = await authAxios.delete<CampaignMutationResponse>(
    `campaign-folders/${folderId}`
  );
  return response.data;
}

export async function syncCampaignFolder(
  folderId: number | string,
  payload: SyncCampaignFolderPayload = {}
) {
  const response = await authAxios.post<CampaignMutationResponse>(
    `campaign-folders/${folderId}/sync`,
    payload
  );
  return response.data;
}

export async function campaignDebug(payload: CampaignDebugPayload, page = 1) {
  const response = await authAxios.post<CampaignDebugResponse>(
    'campaigns/debug',
    payload,
    {
      params: {
        page,
      },
    }
  );
  return response.data;
}

export async function campaignDebugClearBuffer(payload: CampaignDebugPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/debug/clear-buffer',
    payload
  );
  return response.data;
}

export async function campaignRunGoals(payload: CampaignDebugPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/debug/run-goals',
    payload
  );
  return response.data;
}

export async function campaignRunEntry(payload: CampaignDebugPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/debug/run-entry',
    payload
  );
  return response.data;
}

export async function campaignRunAutoItems(
  payload: CampaignDebugPayload,
  type: CampaignRunAutoItemsType
) {
  const response = await authAxios.post<CampaignMutationResponse>(
    `campaigns/debug/run-${type}`,
    payload
  );
  return response.data;
}

export async function pushToFranchisees(payload: PushToFranchiseesPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/franchise/push',
    payload
  );
  return response.data;
}

export async function campaignFranchiseeInProgress(
  campaign_id: number | string
) {
  const response = await authAxios.get<Record<string, unknown>>(
    `v2/campaigns/${campaign_id}/franchisee-in-progress`
  );
  return response.data;
}

export async function getCampaignAutoItemsV2(id: number | string) {
  const response = await authAxios.get<Record<string, unknown>>(
    `v2/campaigns/${id}/content-items`
  );
  return response.data;
}

export async function syncChangesCampaigns(
  payload: SyncChangesCampaignsPayload
) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/franchise/sync-changes',
    payload
  );
  return response.data;
}

export async function exportCampaignData(payload: ExportCampaignDataPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/export',
    payload
  );
  return response.data;
}

export async function campaignPauseAll(payload: CampaignPauseAllPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/pause-all',
    payload
  );
  return response.data;
}

export async function fetchSkippedContacts(
  campaignId: number | string,
  page: number,
  query: string,
  limit: number
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/${campaignId}/skipped-contacts`,
    {
      params: {
        page,
        query,
        limit,
      },
    }
  );
  return response.data;
}

export async function unarchiveCampaigns(payload: UnarchiveCampaignsPayload) {
  const response = await authAxios.post<CampaignMutationResponse>(
    'campaigns/unarchive',
    payload
  );
  return response.data;
}

export async function syncChildCampaignV2(
  campaignId: number | string,
  payload: SyncChildCampaignV2Payload
) {
  const response = await authAxios.patch<CampaignMutationResponse>(
    `v2/campaigns/${campaignId}/sync-child`,
    payload
  );
  return response.data;
}

export async function allowReenter(
  contactIds: number[],
  campaignId: number | string
) {
  const response = await authAxios.post<CampaignMutationResponse>(
    `/campaign-contact-settings/destroy-multiple`,
    {
      contact_ids: contactIds,
      campaign_id: campaignId,
    } satisfies AllowReenterPayload
  );
  return response.data;
}

export async function getContactsInDndMode(
  campaignId: number | string,
  page: number,
  search: string,
  limit: number
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/${campaignId}/contacts-in-dnd-mode`,
    {
      params: {
        page,
        search: search ? search : undefined,
        limit,
      },
    }
  );
  return response.data;
}

export async function getRemovedContacts(
  campaignId: number | string,
  page: number,
  search: string,
  limit: number
) {
  const response = await authAxios.get<GetCampaignContactsResponse>(
    `campaigns/${campaignId}/removed-contacts`,
    {
      params: {
        page,
        search: search ? search : undefined,
        limit,
      },
    }
  );
  return response.data;
}

export async function getAggregatedStats(id: number | string) {
  const response = await authAxios.get<GetAggregatedStatsResponse>(
    `campaigns/${id}/aggregate-metrics`
  );
  return response.data;
}

export async function getAutomationConversionsCount(
  page = 1,
  limit = 10,
  sortOrder: string | null = null,
  sortField: string | null = null
) {
  const response = await authAxios.get<GetAutomationConversionsCountResponse>(
    'v2/campaigns/child-accounts-conversions',
    {
      params: {
        page,
        limit,
        sort: sortField && sortOrder ? `${sortField}_${sortOrder}` : undefined,
      },
    }
  );
  return response.data;
}

export async function getChildAccountsDailyAutomationConversionsTotalSum() {
  const response =
    await authAxios.get<GetChildAccountsDailyAutomationConversionsTotalSumResponse>(
      'v2/campaigns/child-accounts-conversions-total-sum'
    );
  return response.data;
}

export async function getSyncedAutomationsWithChildAccounts(
  page = 1,
  limit = 10,
  sortOrder: string | null = null,
  sortField: string | null = null
) {
  const response =
    await authAxios.get<GetSyncedAutomationsWithChildAccountsResponse>(
      'v2/campaigns/synced-automations',
      {
        params: {
          page,
          limit,
          sort:
            sortField && sortOrder ? `${sortField}_${sortOrder}` : undefined,
        },
      }
    );
  return response.data;
}

export async function getSyncedAutomationsWithChildAccountsCount() {
  const response =
    await authAxios.get<GetSyncedAutomationsWithChildAccountsCountResponse>(
      'v2/campaigns/synced-automations-count'
    );
  return response.data;
}
