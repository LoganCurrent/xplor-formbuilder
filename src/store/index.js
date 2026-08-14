import { createStore } from 'vuex';
import { setAccountScopeStore } from '@/api/accountScopeStoreRef';
import actions from './actions';
import getters from './getters';
import { campaignsModule } from './modules/campaigns';
import mutations from './mutations';

const state = {
  isLoading: false,
  isDev: process.env.NODE_ENV !== 'production',
  isLoggedIn: !!localStorage.getItem('access_token'),
  access_token: localStorage.getItem('access_token'),
  refresh_token: localStorage.getItem('refresh_token'),
  user: localStorage.getItem('user')
    ? JSON.parse(localStorage.getItem('user'))
    : {},
  cache: {},
  featureFlagSettings: {
    hqDataMapping: !!JSON.parse(localStorage.getItem('hq_mapping')),
  },
  featureFlags: {
    automationsDropdownMenu: null,
    isGrowthHubActive: null,
    timelineFilters: null,
    newCustomAutomationSegment: null,
    moveLandingPageSettings: null,
    hideOtherProducts: null,
    hideContactProfileActionsBehindCreateButton: null,
    disableEmailOptionForUnsubscribedContacts: null,
    addAndSwitchContact: null,
    mtClassTime12HourFormat: null,
    campaignReentryEnabled: null,
    newCustomAutomationButtonVisibility: null,
    abilityToRunAutoItems: null,
    refreshSegment: null,
    intercomActiveVendor: null,
    enableRemoveFromCampaign: null,
    hideReportingSection: null,
    multivendorsupport: null,
    useAuth0Authentication: null,
    campaignPageV2: null,
    newCampaignStartButtonLogic: null,
    hqWaiverMtUpdate: null,
    autoClearConditionOptions: null,
    enableHorizontalConditionBuilder: null,
    inboxPaginationEnabled: null,
    inboxUnknownContactThreadsEnabled: null,
    inboxAccurateUnreadCountEnabled: null,
    inboxViewportHeightFixEnabled: null,
    inboxRealtimeEnabled: null,
    includeContactMobilePhone: null,
    newOperatorNameInConditionBuilder: null,
    enableMergeTagsInFormsAndWaivers: null,
    mergeTagsInLandingPage: null,
    requiredFieldsInWaivers: null,
    customRedirectMessage: null,
    htmlResponsiveEmailPreview: null,
    archiveLandingPage: null,
    archiveWaiver: null,
    includeTaxInLandingPages: null,
    hqLandingPagePackageDiscountRollout: null,
    enableBigDig: null,
    enableWaiverEmbed: null,
    editableWaiverHeaders: null,
    conditionBuilderDemoEnabled: null,
    disableDefaultEmailEdit: null,
    multiLocationSyncToggle: null,
    landingPageEditDesignUrlRewrite: null,
    landingPageVisualEditor: null,
    taskGroupAssigneeTypeFix: null,
    formTaskOnSubmit: null,
    folderAssignmentSync: null,
    useBridgeHub: null,
    selectiveHqSegmentSync: null,
    enableProductNamesRefresh: null,
    enableHomeLocationsSelector: null,
    multiAccountEnabled: null,
    useXhbSegmentBuilder: null,
    bridgeSignInHandoff: null,
  },
  anonymous: false,
  // Per-tab account scope synced from `route.params.account_id` (BTQ2-98 / T46).
  // Authoritative for data scope + ConfigCat targeting when `multiAccountEnabled`
  // is on; stays null with the flag off, where `user.current_account` remains
  // the source of truth. Held as a string (route params are strings) or null.
  routeAccountId: null,
  // Path-scoped user from `GET v2/accounts/{routeAccountId}/user` when the URL
  // account differs from the session `current_account`. Used by `isHQ` so
  // multitab / deep-link URL changes do not keep the session account's HQ shape.
  routeAccountUser: null,
  // Cached accessible accounts (`GET users/memberships`, Linear T52).
  // `membershipsLoaded` marks a successful empty list as a valid cache hit.
  memberships: [],
  membershipsLoaded: false,
  conditionsForms: {},
  conditionsWaiver: {},
  userPreferences:
    JSON.parse(window.sessionStorage.getItem('USER_PREFERENCES')) || {},
  segmentGroups: [],
};

const store = createStore({
  state,
  getters,
  actions,
  mutations,
  modules: {
    campaigns: campaignsModule,
  },
});

// Bind after createStore so AuthAxios can read account scope synchronously
// without a circular static import or CommonJS `require` (Vite ESM has none).
setAccountScopeStore(store);

export default store;
