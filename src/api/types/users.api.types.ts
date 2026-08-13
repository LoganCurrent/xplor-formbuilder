import type { ResponseMessage } from './accounts.integrations.api.types';

export interface CurrentAccount {
  id: number;
  name?: string;
  franchise?: boolean;
  is_child?: boolean;
  active_vendors?: string[];
  pivot?: {
    permission?: string;
  };
  metadata?: string;
  vendor?: string;
  sms_unread?: number;
  [key: string]: unknown;
}

export interface User {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  current_account?: CurrentAccount;
  current_account_vendor_data?: {
    vendor?: string;
    [key: string]: unknown;
  };
  is_super?: boolean;
  [key: string]: unknown;
}

export interface GetCurrentUserResponse {
  data: User;
}

export interface UpdateUserPayload {
  first_name?: string;
  last_name?: string;
  new_password?: string;
  new_password_confirmation?: string;
  [key: string]: unknown;
}

export interface Membership {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface GetMembershipsResponse {
  memberships: Membership[];
}

export interface SwitchMembershipPayload {
  account_id: number | string;
}

export interface SwitchMembershipResponse extends ResponseMessage {}
