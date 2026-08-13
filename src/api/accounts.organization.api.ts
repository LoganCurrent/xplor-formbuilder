import authAxios from './AuthAxios';
import type {
  AccountEmailMetadataResponse,
  AccountUser,
  AccountUserResponse,
  ActivateMindbodySitePayload,
  ActivateMindbodySiteResponse,
  ActiveIntegrationsResponse,
  ActivationCodeResponse,
  AddAccountUserPayload,
  AddOnConfigurationPayload,
  AddOnConfigurationResponse,
  AddUserToGroupPayload,
  AdminBillingResponse,
  AssetImagesResponse,
  AvailableCategoriesResponse,
  BillingResponse,
  CancelSubscriptionPayload,
  ChildrenAccountsResponse,
  ClassTimesResponse,
  ContractsResponse,
  CreateAccountPayload,
  CreateAccountResponse,
  CreateFolderPayload,
  CurrentAccountResponse,
  DeleteAssetsPayload,
  EditSubdomainPayload,
  EnrollmentsResponse,
  InvoiceResponse,
  MindbodyClassesResponse,
  MindbodyIndexesResponse,
  MindbodyMembershipsResponse,
  MoveImagesPayload,
  PastSentEmailsResponse,
  PikeEventsResponse,
  PikePaymentOptionsResponse,
  PikePersonPlansResponse,
  PikePlanCategoriesResponse,
  PikePlanTypesResponse,
  PikeProductsResponse,
  PikeServiceNamesResponse,
  PikeSourceNamesResponse,
  PikeStaffMembersResponse,
  PricingOptionsResponse,
  ProductsResponse,
  ReinviteAccountUserPayload,
  RemoveFromGroupPayload,
  RevenueCategoriesResponse,
  SaveImageFromAviaryPayload,
  SaveSavedLinksPayload,
  SavedLinksResponse,
  ServiceCategoriesResponse,
  StaffNamesResponse,
  StaffesResponse,
  TaskReportingResponse,
  TeamMembersApiResponse,
  TwilioDataResponse,
  UpdateAccountAssetPayload,
  UpdateAccountCardPayload,
  UpdateAccountPayload,
  UpdateMultiLocationSyncPayload,
  UpgradeAccountPayload,
  UserGroupPayload,
  UserGroupsResponse,
  UsersInGroupResponse,
} from './types/accounts.organization.api.types';
import type { ResponseMessage } from './types/accounts.integrations.api.types';

export async function getAvailableCategories() {
  const response = await authAxios.get<AvailableCategoriesResponse>(
    'accounts/available-categories'
  );
  return response.data;
}

export async function getCurrentAccount() {
  const response = await authAxios.get<CurrentAccountResponse>('accounts');
  return response.data;
}

export async function createAccount(payload: CreateAccountPayload) {
  const response = await authAxios.post<CreateAccountResponse>(
    'accounts',
    payload
  );
  return response.data;
}

export async function getTeamMembers(confirmed: boolean | null = null) {
  const response = await authAxios.get<TeamMembersApiResponse>(
    'accounts/team',
    {
      params: {
        confirmed,
      },
    }
  );
  return {
    ...response.data,
    members: Object.values(response.data.members ?? {}),
  };
}

export async function getAccountUser(accountUserId: number | string) {
  const response = await authAxios.get<AccountUserResponse>(
    `account-user/${accountUserId}`
  );
  return response.data;
}

export async function changeAccountUser(accountUser: AccountUser) {
  const response = await authAxios.put<ResponseMessage>(
    `account-user/${accountUser.id}`,
    accountUser
  );
  return response.data;
}

export async function removeAccountUser(accountUserId: number | string) {
  const response = await authAxios.delete<ResponseMessage>(
    `account-user/${accountUserId}`
  );
  return response.data;
}

export async function addAccountUser(payload: AddAccountUserPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'account-user',
    payload
  );
  return response.data;
}

export async function reinviteAccountUser(payload: ReinviteAccountUserPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'account-user/resend',
    payload
  );
  return response.data;
}

export async function updateAccount(
  accountId: number | string,
  payload: UpdateAccountPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `accounts/${accountId}`,
    payload
  );
  return response.data;
}

export async function updateMultiLocationSync(
  _accountId: number | string,
  payload: UpdateMultiLocationSyncPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    'accounts/contact-sync',
    payload
  );
  return response.data;
}

export async function activateMindbodySite(
  payload: ActivateMindbodySitePayload
) {
  const response = await authAxios.post<ActivateMindbodySiteResponse>(
    'accounts/mindbody/activate-site',
    payload
  );
  return response.data;
}

export async function checkMindbodyConnection() {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/mindbody/check'
  );
  return response.data;
}

export async function getActiveIntegrations() {
  const response = await authAxios.get<ActiveIntegrationsResponse>(
    'accounts/integrations'
  );
  return response.data;
}

export async function addOnConfiguration(
  payload: AddOnConfigurationPayload,
  accountId: number | string
) {
  const response = await authAxios.put<AddOnConfigurationResponse>(
    `accounts/${accountId}/add-on-configuration`,
    payload
  );
  return response.data;
}

export async function getAccountEmailMetadata() {
  const response = await authAxios.get<AccountEmailMetadataResponse>(
    'accounts/account-email-metadata'
  );
  return response.data;
}

export async function updateAccountEmailMetadata(
  accountEmailMetadataId: number | string,
  payload: UpdateAccountPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `accounts/account-email-metadata/${accountEmailMetadataId}`,
    payload
  );
  return response.data;
}

export async function getPricingOptions() {
  const response = await authAxios.get<PricingOptionsResponse>(
    'accounts/mindbody/pricing-options'
  );
  return response.data;
}

export async function getProducts() {
  const response = await authAxios.get<ProductsResponse>(
    'accounts/mindbody/products'
  );
  return response.data;
}

export async function getContracts() {
  const response = await authAxios.get<ContractsResponse>(
    'accounts/mindbody/contracts'
  );
  return response.data;
}

export async function getPricingOptionsPackages() {
  const response = await authAxios.get<PricingOptionsResponse>(
    'accounts/mindbody/pricing-options-packages'
  );
  return response.data;
}

export async function getServiceCategories() {
  const response = await authAxios.get<ServiceCategoriesResponse>(
    'accounts/mindbody/service-categories'
  );
  return response.data;
}

export async function getRevenueCategories() {
  const response = await authAxios.get<RevenueCategoriesResponse>(
    'accounts/mindbody/revenue-categories'
  );
  return response.data;
}

export async function getClasses() {
  const response = await authAxios.get<MindbodyClassesResponse>(
    'accounts/mindbody/classes'
  );
  return response.data;
}

export async function getEnrollments() {
  const response = await authAxios.get<EnrollmentsResponse>(
    'accounts/mindbody/enrollments'
  );
  return response.data;
}

export async function getStaffNames() {
  const response = await authAxios.get<StaffNamesResponse>(
    'accounts/mindbody/staff-names'
  );
  return response.data;
}

export async function getStaffes() {
  const response = await authAxios.get<StaffesResponse>(
    'accounts/mindbody/staffes'
  );
  return response.data;
}

export async function getClassTimes() {
  const response = await authAxios.get<ClassTimesResponse>(
    'accounts/mindbody/class-times'
  );
  return response.data;
}

export async function getMindbodyMemberships() {
  const response = await authAxios.get<MindbodyMembershipsResponse>(
    'accounts/mindbody/memberships'
  );
  return response.data;
}

export async function getMindbodyIndexes() {
  const response = await authAxios.get<MindbodyIndexesResponse>(
    'accounts/mindbody/indexes'
  );
  return response.data;
}

export async function getPastSentEmails() {
  const response = await authAxios.get<PastSentEmailsResponse>(
    'accounts/past-sent-emails'
  );
  return response.data;
}

export async function getAssetImages(path = '') {
  const response = await authAxios.get<AssetImagesResponse>('accounts/assets', {
    params: {
      type: 'media',
      path,
    },
  });
  return response.data;
}

export async function getSavedLinks() {
  const response = await authAxios.get<SavedLinksResponse>('accounts/assets', {
    params: {
      type: 'links',
    },
  });
  return response.data;
}

export async function saveSavedLinks(payload: SaveSavedLinksPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/assets',
    payload
  );
  return response.data;
}

export async function updateAccountAsset(
  accountAssetId: number | string,
  payload: UpdateAccountAssetPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `accounts/assets/${accountAssetId}`,
    payload
  );
  return response.data;
}

export async function deleteAccountAsset(payload: DeleteAssetsPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/assets/delete',
    payload
  );
  return response.data;
}

export async function uploadAssetImage(payload: FormData, path = '') {
  const response = await authAxios.post<ResponseMessage>(
    `accounts/assets?path=${path}`,
    payload
  );
  return response.data;
}

export async function saveImageFromAviary(payload: SaveImageFromAviaryPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/assets/aviary-save',
    payload
  );
  return response.data;
}

export async function deleteAssets(payload: DeleteAssetsPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/assets/delete',
    payload
  );
  return response.data;
}

export async function moveImages(payload: MoveImagesPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/assets/move',
    payload
  );
  return response.data;
}

export async function createNewFolder(payload: CreateFolderPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/assets',
    payload
  );
  return response.data;
}

export async function getBilling() {
  const response = await authAxios.get<BillingResponse>('accounts/billing');
  return response.data;
}

export async function getAdminBilling() {
  const response = await authAxios.get<AdminBillingResponse>(
    'accounts/admin-billing'
  );
  return response.data;
}

export async function cancelSubscription(payload: CancelSubscriptionPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/admin-billing/cancel',
    payload
  );
  return response.data;
}

export async function updateAccountCard(payload: UpdateAccountCardPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/billing/card',
    payload
  );
  return response.data;
}

export async function getInvoice(invoiceId: number | string) {
  const response = await authAxios.get<InvoiceResponse>(
    `accounts/billing/invoice/${invoiceId}`
  );
  return response.data;
}

export async function upgradeAccount(payload: UpgradeAccountPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/billing/upgrade',
    payload
  );
  return response.data;
}

export async function getChildrenAccounts() {
  const response =
    await authAxios.get<ChildrenAccountsResponse>('accounts/children');
  return response.data;
}

export async function getActivationCode() {
  const response = await authAxios.get<ActivationCodeResponse>(
    'accounts/mindbody/activation-code'
  );
  return response.data;
}

export async function getTwilioData() {
  const response = await authAxios.get<TwilioDataResponse>(
    'accounts/twilio-data'
  );
  return response.data;
}

export async function editSubdomain(payload: EditSubdomainPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'accounts/subdomain',
    payload
  );
  return response.data;
}

export async function taskReporting(start: string, end: string) {
  const response = await authAxios.get<TaskReportingResponse>(
    'accounts/task-reporting',
    {
      params: {
        start,
        end,
      },
    }
  );
  return response.data;
}

export async function newUserGroup(payload: UserGroupPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'account-user/user-group',
    payload
  );
  return response.data;
}

export async function getUserGroups() {
  const response = await authAxios.get<UserGroupsResponse>(
    'account-user/user-group'
  );
  return response.data;
}

export async function editUserGroup(
  userGroupId: number | string,
  payload: UserGroupPayload
) {
  const response = await authAxios.put<ResponseMessage>(
    `account-user/user-group/${userGroupId}`,
    payload
  );
  return response.data;
}

export async function syncUserGroupToChildAccounts(
  userGroupId: number | string
) {
  const response = await authAxios.put<ResponseMessage>(
    `account-user/user-group/sync/${userGroupId}`
  );
  return response.data;
}

export async function archiveUserGroup(userGroupId: number | string) {
  const response = await authAxios.put<ResponseMessage>(
    `account-user/user-group/archive/${userGroupId}`
  );
  return response.data;
}

export async function getUsersInGroup(userGroupId: number | string) {
  const response = await authAxios.get<UsersInGroupResponse>(
    `account-user/user-group/${userGroupId}`
  );
  return response.data;
}

export async function addUserToGroup(payload: AddUserToGroupPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'account-user/user-group/add',
    payload
  );
  return response.data;
}

export async function removeFromGroup(payload: RemoveFromGroupPayload) {
  const response = await authAxios.post<ResponseMessage>(
    'account-user/user-group/remove',
    payload
  );
  return response.data;
}

export async function getStaffMembers() {
  const response = await authAxios.get<PikeStaffMembersResponse>(
    'accounts/pike13/staff-members'
  );
  return response.data;
}

export async function getPaymentOptions() {
  const response = await authAxios.get<PikePaymentOptionsResponse>(
    'accounts/pike13/payment-options'
  );
  return response.data;
}

export async function getServiceNames() {
  const response = await authAxios.get<PikeServiceNamesResponse>(
    'accounts/pike13/service-names'
  );
  return response.data;
}

export async function getPikeEvents() {
  const response = await authAxios.get<PikeEventsResponse>(
    'accounts/pike13/events'
  );
  return response.data;
}

export async function getPersonPlans() {
  const response = await authAxios.get<PikePersonPlansResponse>(
    'accounts/pike13/person-plans'
  );
  return response.data;
}

export async function getPlanTypes() {
  const response = await authAxios.get<PikePlanTypesResponse>(
    'accounts/pike13/plan-types'
  );
  return response.data;
}

export async function getPlanCategories() {
  const response = await authAxios.get<PikePlanCategoriesResponse>(
    'accounts/pike13/plan-categories'
  );
  return response.data;
}

export async function getContactSourceNames() {
  const response = await authAxios.get<PikeSourceNamesResponse>(
    'accounts/pike13/source-names'
  );
  return response.data;
}

export async function getPikeProducts() {
  const response = await authAxios.get<PikeProductsResponse>(
    'accounts/pike13/products'
  );
  return response.data;
}
