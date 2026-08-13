export interface SubaccountsContactsCountData {
  total_todays_contacts_count: number;
}

export interface SubaccountsContactsCountResponse {
  data: SubaccountsContactsCountData;
}

export interface SubaccountContactsRow {
  name: string;
  todays_contacts_count: number;
}

export interface SubaccountsListWithContactsCountMeta {
  total: number;
  per_page: number;
  last_page: number;
}

export interface SubaccountsListWithContactsCountResponse {
  data: SubaccountContactsRow[];
  meta: SubaccountsListWithContactsCountMeta;
}
