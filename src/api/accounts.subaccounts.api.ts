import authAxios from './AuthAxios';
import type {
  SubaccountsContactsCountResponse,
  SubaccountsListWithContactsCountResponse,
} from './types/accounts.subaccounts.api.types';

export async function getSubaccountsContactsCount() {
  const response = await authAxios.get<SubaccountsContactsCountResponse>(
    'v2/accounts/contacts/count'
  );
  return response.data;
}

export async function getSubaccountsListWithContactsCount(
  page: number | null,
  limit: number,
  sortOrder: string | null,
  sortField: string | null
) {
  const sortQuery =
    sortField && sortOrder ? `&sort=${sortField}_${sortOrder}` : '';
  const response =
    await authAxios.get<SubaccountsListWithContactsCountResponse>(
      `v2/accounts/contacts?page=${page}&limit=${limit}${sortQuery}`
    );
  return response.data;
}
