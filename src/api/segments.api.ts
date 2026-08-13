import authAxios from './AuthAxios';
import type {
  CheckSegmentUsageResponse,
  SyncSegmentResponse,
  GetSyncTargetAccountsResponse,
  GetSyncTargetAccountsParams,
  GetSyncedAccountsResponse,
  AggregatedMetrics,
  GetHQSegmentsResponse,
  SyncSegmentGroupResponse,
} from './types/segments.api.types';

export async function checkSegmentUsage(
  uuid: string = '',
  groupId: string | null = ''
) {
  const params = new URLSearchParams();
  if (uuid) params.append('uuid', uuid);
  if (groupId) params.append('groupId', groupId);

  const response = await authAxios.get<CheckSegmentUsageResponse>(
    `v2/segments/check-usage?${params.toString()}`
  );
  return response.data;
}

export async function syncSegment(
  segmentId: number,
  syncType: string,
  childAccountIds?: number[]
) {
  const response = await authAxios.post<SyncSegmentResponse>(
    `v2/segments/${segmentId}/sync`,
    {
      sync_type: syncType,
      ...(childAccountIds?.length
        ? { child_account_ids: childAccountIds }
        : {}),
    }
  );
  return response.data;
}

export async function getSyncTargetAccountsForSegment(
  uuid: string,
  {
    limit = 10,
    offset = 0,
    search = '',
    sort = 'asc',
    all = false,
  }: GetSyncTargetAccountsParams = {}
) {
  const response = await authAxios.get<GetSyncTargetAccountsResponse>(
    `v2/segments/${uuid}/sync-target-accounts`,
    {
      params: {
        limit,
        offset,
        sort,
        search: search ? search : undefined,
        all: all ? true : undefined,
      },
    }
  );
  return response.data;
}

export async function getSyncTargetAccountsForSegmentGroup(
  id: number,
  {
    limit = 10,
    offset = 0,
    search = '',
    sort = 'asc',
    all = false,
  }: GetSyncTargetAccountsParams = {}
) {
  const response = await authAxios.get<GetSyncTargetAccountsResponse>(
    `segment-groups/${id}/sync-target-accounts`,
    {
      params: {
        limit,
        offset,
        sort,
        search: search ? search : undefined,
        all: all ? true : undefined,
      },
    }
  );
  return response.data;
}

export async function getSyncedAccountsForSegment(
  id: string,
  page: number = 1,
  limit: number = 10,
  search: string = '',
  sortOrder: string = 'asc',
  sortField: string = 'name'
) {
  const response = await authAxios.get<GetSyncedAccountsResponse>(
    `v2/segments/${id}/synced-accounts`,
    {
      params: {
        page: page ?? 1,
        limit: limit ?? 10,
        sort_by: sortField || 'name',
        sort: sortOrder || 'asc',
        search: search ? search : undefined,
      },
    }
  );
  return response.data;
}

export async function getAggregatedMetricsForSegment(id: string) {
  const response = await authAxios.get<AggregatedMetrics>(
    `v2/segments/${id}/aggregate-metrics`
  );
  return response.data;
}

export async function getHQSegments(
  groupId: string,
  sortBy: string,
  search: string = ''
) {
  const response = await authAxios.get<GetHQSegmentsResponse>(
    'v2/segments/hq-synced-and-hq-only',
    {
      params: {
        group_id: groupId,
        sort_by: sortBy,
        search: search ? search : undefined,
      },
    }
  );
  return response.data;
}

export async function syncSegmentGroup(
  tagId: number,
  syncType: string,
  syncScope: string,
  childAccountIds?: number[]
) {
  const response = await authAxios.post<SyncSegmentGroupResponse>(
    `segment-groups/${tagId}/sync`,
    {
      sync_type: syncType,
      sync_scope: syncScope,
      ...(childAccountIds?.length
        ? { child_account_ids: childAccountIds }
        : {}),
    }
  );
  return response.data;
}
