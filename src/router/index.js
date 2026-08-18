import { clearAuthSession, isUnauthenticatedError } from '@/auth/session';
import { clearChunkReloadFlag } from '@/utils/chunkReload';
import { ensureMultiAccountRecoveryEnabled } from '@/utils/router';
import {
  isInsightsTabQuery,
  shouldEmbedInsightsInTasks,
} from '@/utils/salesInsightsRouting';
import { isSettingsTabDenied } from '@/utils/settingsAccess';
import { h } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import store from '../store';
import * as types from '../store/mutation-types';
import {
  ACCOUNT_PICKER_PATH,
  accountIdFromPath,
  accountPickerRedirect,
  accountScopedPath,
  accountScopedRedirect,
  buildAccountScopedParent,
  installAccountIdNamedNavigation,
  membershipFailureRedirect,
  resolveGuardAccountId,
  selectAccountScopedRoutes,
  stripAccountIdPrefix,
} from './accountScopedRoutes';

const isMobile = ((agent) => {
  switch (true) {
    case agent.indexOf('android') > -1:
      return 'android';
    case agent.indexOf('ios') > -1:
      return 'ios';
    case agent.indexOf('mobile') > -1:
      return 'mobile';
    case agent.indexOf('iphone') > -1:
      return 'iphone';
    default:
      return false;
  }
})(window.navigator.userAgent.toLowerCase());

const browserName = ((agent) => {
  switch (true) {
    case agent.indexOf('chrome') > -1 && !!window.chrome:
      return 'chrome';
    case agent.indexOf('safari') > -1:
      return 'safari';
    default:
      return false;
  }
})(window.navigator.userAgent.toLowerCase());

const validDesktopBrowser =
  browserName === 'chrome' || browserName === 'safari';

/**
 * Redirect to an account-scoped path, carrying `to.params.account_id` when the
 * in-flight target is already under `/{account_id}/…`. Avoids emitting a flat
 * path that the account-aware guard would re-prefix from `from` (stale during
 * SPA account switch).
 */
function scopedAuthRedirect(flatPath, to, extra = {}) {
  return {
    path: accountScopedPath(flatPath, to.params?.account_id),
    ...extra,
  };
}

/**
 * Resolve `good_standing` for the billing gate (Linear T53 / plan §2.1, §4.2.9).
 *
 * With `multiAccountEnabled` off we keep today's behavior and read standing from
 * the session `current_account`. With the flag on the standing decision must
 * follow the account named in the URL (established in T46), not the session
 * account, so a multitab user is never misrouted by another tab's last-visited
 * `current_account`. The URL account's standing comes from the path-scoped
 * `GET v2/accounts/{account_id}/user` endpoint via the `validateRouteAccount`
 * action. When the URL account matches the session account (or no URL account is
 * present) we reuse the already-refreshed session payload to avoid a redundant
 * request. A failed lookup falls back to the session standing so the gate
 * degrades to today's behavior rather than trapping the user.
 *
 * @param {import('vue-router').RouteLocationNormalized} to
 * @returns {Promise<boolean|undefined>}
 */
async function resolveGuardGoodStanding(to) {
  const sessionStanding = store.state.user?.current_account?.good_standing;
  if (!store.getters.featureFlags.multiAccountEnabled) {
    return sessionStanding;
  }
  const accountId = to.params?.account_id ?? accountIdFromPath(to.path);
  const sessionAccountId = store.state.user?.current_account?.id ?? null;
  if (
    accountId === undefined ||
    accountId === null ||
    accountId === '' ||
    String(accountId) === String(sessionAccountId)
  ) {
    return sessionStanding;
  }
  try {
    const routeUser = await store.dispatch('validateRouteAccount', {
      accountId,
    });
    return routeUser?.current_account?.good_standing;
  } catch (err) {
    return sessionStanding;
  }
}

export async function checkAuth(to) {
  if (!validDesktopBrowser || isMobile) {
    return { path: '/browser' };
  }
  if (!store.getters.isLoggedIn) {
    return { path: '/login' };
  }

  if (store.getters.toCanonicalUrl) {
    window.toCanonicalHost(store.getters.brandHost);
  }

  try {
    await store.dispatch('refreshUser');
    // Compare against the account-agnostic path so account-prefixed URLs
    // (multiAccountEnabled) satisfy these exact-path guards. Otherwise the
    // account-aware navigation guard would re-prefix a flat redirect target
    // (e.g. `/upgrade`) and checkAuth would redirect again in a loop.
    const path = stripAccountIdPrefix(to.path);
    if (
      store.getters.isLoggedIn &&
      typeof store.getters.isConfirmed !== 'undefined' &&
      !store.getters.isConfirmed &&
      path !== '/confirm-needed'
    ) {
      return scopedAuthRedirect('/confirm-needed', to);
    }

    // Billing gate (Linear T53): the standing check stays distinct from the
    // membership picker (T52). A confirmed member whose `good_standing` is false
    // lands on `/upgrade` — account-prefixed to `/{account_id}/upgrade` when the
    // flag is on (via `scopedAuthRedirect`) — never the picker. Standing is read
    // for the URL account when the flag is on (see `resolveGuardGoodStanding`).
    // Settings paths remain exempt so a suspended account can still reach
    // billing/settings.
    const goodStanding = await resolveGuardGoodStanding(to);
    if (
      !goodStanding &&
      path !== '/upgrade' &&
      path.indexOf('/settings') === -1
    ) {
      return scopedAuthRedirect('/upgrade', to);
    }

    const zingFitVendor =
      store.state.user.current_account.active_vendors?.includes('zingfit');
    if (
      zingFitVendor &&
      path !== '/apps/class-reminders' &&
      ['/settings', '/upgrade', '/quick-brand', '/apps/class-reminders'].some(
        (route) => path.includes(route)
      )
    ) {
      return scopedAuthRedirect('/apps/class-reminders', to);
    }
  } catch (err) {
    if (isUnauthenticatedError(err)) {
      clearAuthSession();
      store.commit(types.LOGOUT);
      window.location.href = '/login';
      return false;
    }
    return { path: '/login' };
  }
}

async function salesInsightsEnter(to) {
  const authResult = await checkAuth(to);
  if (authResult !== undefined) {
    return authResult;
  }

  if (shouldEmbedInsightsInTasks(store.getters.featureFlags)) {
    return scopedAuthRedirect('/sales/tasks', to, {
      query: { ...to.query, tab: 'insights' },
    });
  }
}

async function salesTasksEnter(to) {
  const authResult = await checkAuth(to);
  if (authResult !== undefined) {
    return authResult;
  }

  if (!isInsightsTabQuery(to.query.tab)) {
    return;
  }

  const flags = store.getters.featureFlags;

  // Flags not yet loaded — component watcher will resolve once ConfigCat fires
  if (flags.useBridgeHub === null) {
    return;
  }

  if (shouldEmbedInsightsInTasks(flags)) {
    return;
  }

  const query = { ...to.query };
  delete query.tab;

  // Bridge Hub on but reporting hidden — strip the tab, stay on tasks
  if (flags.useBridgeHub) {
    return scopedAuthRedirect('/sales/tasks', to, { query });
  }

  // Bridge Hub off — delegate to standalone insights route
  return scopedAuthRedirect('/sales/insights', to, { query });
}

function kickIfAuth() {
  if (store.getters.isLoggedIn) {
    return { path: '/dashboard' };
  }
}

async function checkAuthNonUIA(to, from) {
  if (store.getters.isLoggedIn && store.getters.isUIAVendor) {
    return scopedAuthRedirect('/calendar', to);
  }
  return checkAuth(to, from);
}

async function checkUIASettings(to, from) {
  if (isSettingsTabDenied(to.params.tab, store.getters)) {
    return { name: 'NotFound' };
  }
  return checkAuth(to, from);
}

async function checkCampaignSyncingHQ(to, from) {
  if (!store.getters.isHQ) {
    return { name: 'NotFound' };
  }
  return checkAuth(to, from);
}

function asAnonymous() {
  store.state.anonymous = true;
}

async function checkLiveStream(to, from) {
  if (store.getters.liveStreamManagerEnabled) {
    return checkAuth(to, from);
  }
  return { path: '/apps' };
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'root',
      redirect: '/login',
      beforeEnter: checkAuth,
    },
    {
      path: '/legacy-login',
      name: 'legacy-login',
      component: () => import('@/components/Auth/Login.vue'),
      beforeEnter: kickIfAuth,
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/components/Auth/CustomLogin.vue'),
      beforeEnter: kickIfAuth,
    },
    {
      path: '/callback',
      name: 'callback',
      component: () => import('@/components/Auth/CustomLoginCallback.vue'),
      beforeEnter: kickIfAuth,
    },
    {
      path: '/logout',
      name: 'logout',
      component: () => import('@/components/Auth/CustomLogout.vue'),
      beforeEnter: kickIfAuth,
    },
    {
      path: '/bridge-callback',
      name: 'bridge callback',
      component: () => import('@/components/Auth/BridgeCallback.vue'),
      beforeEnter: asAnonymous,
    },
    {
      path: '/browser',
      name: 'browser',
      component: () => import('@/components/Browser.vue'),
      props: { validDesktopBrowser: validDesktopBrowser, isMobile: isMobile },
    },
    {
      path: '/upgrade',
      name: 'upgrade',
      component: () => import('@/components/Upgrade.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/signup/pike13',
      name: 'signup pike13',
      component: () => import('@/components/Auth/Pike13Landing.vue'),
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('@/components/Auth/Signup.vue'),
    },
    {
      path: '/forgot-password',
      name: 'forgot password',
      component: () => import('@/components/Auth/ForgotPassword.vue'),
      beforeEnter: kickIfAuth,
    },
    {
      path: '/reset-password/:token',
      name: 'reset password',
      component: () => import('@/components/Auth/ResetPassword.vue'), // ResetPassword
      beforeEnter: asAnonymous,
      props: true,
    },
    {
      path: '/confirm-needed',
      name: 'confirm needed',
      component: () => import('@/components/Auth/ConfirmNeeded.vue'), // ConfirmNeeded
      // beforeEnter: checkAuth,
    },
    {
      path: '/confirm/email/:uuid',
      name: 'confirm email',
      component: () => import('@/components/Auth/ConfirmEmail.vue'), // ConfirmEmail
      props: true,
    },
    {
      path: '/confirm/invitation/:uuid',
      name: 'confirm invitation',
      component: () => import('@/components/Auth/ConfirmInvitation.vue'), // ConfirmInvitation
      props: true,
    },
    {
      path: '/calendar',
      name: 'calendar',
      meta: { title: 'Your Calendar' },
      component: () => import('@/components/Calendar/CalendarWrapper.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      meta: { title: 'Daily breakdown' },
      component: () => import('@/components/Dashboard/Dashboard.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/tasks/:id',
      name: 'tasks',
      component: () => import('@/components/Calendar/Calendar.vue'),
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/call-reminders/:id',
      name: 'call reminders',
      component: () => import('@/components/Calendar/Calendar.vue'),
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/plans',
      name: 'plans',
      meta: { title: 'Scheduled Plans' },
      component: () => import('@/components/Plans/Plans.vue'), // Plans
      beforeEnter: checkAuth,
    },
    {
      path: '/plans/:uuid',
      name: 'plan',
      component: () => import('@/components/Plans/Plan/Plan.vue'), // Plan
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/calendar/list',
      name: 'calendar list',
      meta: { title: 'Your Calendar' },
      component: () => import('@/components/Calendar/CalendarListWrapper.vue'), // CalendarList
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/scheduled-emails/:uuid',
      name: 'scheduled email',
      component: () => import('@/components/ScheduledItems/ScheduledEmail.vue'), // ScheduledEmail
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/campaigns',
      name: 'campaigns',
      meta: { title: 'Marketing Automations' },
      component: () => import('@/components/Campaigns/Campaigns.vue'),
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/campaigns/items/:uuid',
      name: 'campaigns items',
      component: () =>
        import('@/components/Campaigns/Campaign/CampaignItem.vue'), // CampaignItem
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/campaigns/:uuid',
      name: 'campaign',
      component: () =>
        import('@/components/Campaigns/Campaign/CampaignOverview.vue'),
      beforeEnter: checkAuth,
      props: true,
      children: [
        {
          path: '',
          name: 'campaign overview',
          component: () =>
            import('@/components/Campaigns/Campaign/Campaign.vue'),
          props: true,
        },
        {
          path: 'synced',
          name: 'campaign synced',
          component: () =>
            import('@/components/Campaigns/Campaign/CampaignSyncedV2.vue'), // CampaignSyncedV2
          beforeEnter: checkCampaignSyncingHQ,
          props: true,
        },
      ],
    },
    {
      path: '/campaigns/:uuid/settings',
      name: 'campaign settings',
      component: () =>
        import('@/components/Campaigns/Campaign/CampaignSettings.vue'), // CampaignSettings
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/campaigns/:uuid/enroll',
      name: 'campaign manual enroll',
      component: () =>
        import('@/components/Campaigns/Campaign/ManualEnroll.vue'), // ManualEnroll
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/contacts',
      name: 'contacts',
      meta: { title: 'Contacts' },
      component: () => import('@/components/ContactsV2/Segments.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/contacts/add',
      name: 'AddContacts',
      meta: { title: 'Add Contacts' },
      component: () => import('@/components/ContactsV2/Segments.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/contacts/unsubscribe',
      name: 'UnsubscribeContacts',
      meta: { title: 'Unsubscribe Contacts' },
      component: () => import('@/components/ContactsV2/Segments.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/contacts/funnels',
      name: 'contacts funnels',
      component: () => import('@/components/Contacts/Contacts.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/contacts/funnels/:uuid',
      name: 'contacts funnel',
      component: () => import('@/components/Contacts/Funnels/Funnel.vue'), // Funnel
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/contacts/lists',
      name: 'contact lists',
      meta: { title: 'Segments' },
      component: () => import('@/components/Contacts/Contacts.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/contacts/embed',
      name: 'contact embed',
      meta: { title: 'Sign Up Forms' },
      component: () => import('@/components/Contacts/Contacts.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/contacts/embed/:uuid',
      name: 'contact embed form',
      component: () => import('@/components/Contacts/EmbeddableForms/Form.vue'), // Form
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/contacts/lists/:uuid',
      name: 'segment',
      component: () => import('@/components/ContactsV2/Segments.vue'),
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/contacts/lists/:uuid/import',
      name: 'contact list import',
      component: () =>
        import('@/components/Contacts/ContactLists/ImportContactsContactList.vue'),
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/contacts/:uuid',
      name: 'contact detail',
      component: () => import('@/components/Contacts/ContactDetail.vue'), // ContactDetail
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/account/team',
      name: 'account team',
      component: () => import('@/components/Account/Team.vue'), // Team
      beforeEnter: checkAuth,
    },
    {
      path: '/account/assets',
      name: 'account assets',
      component: () => import('@/components/Account/Assets/Assets.vue'), // Assets
      beforeEnter: checkAuth,
    },
    {
      path: '/account/templates',
      name: 'account templates',
      component: () => import('@/components/Account/Templates/Templates.vue'), // Templates
      beforeEnter: checkAuth,
    },
    {
      path: '/account/tags',
      name: 'account tags',
      component: () => import('@/components/Account/Tags/Tags.vue'), // Tags
      beforeEnter: checkAuth,
    },
    {
      path: '/account/saved-links',
      name: 'account saved-links',
      component: () => import('@/components/Account/SavedLinks/SavedLinks.vue'), // SavedLinks
      beforeEnter: checkAuth,
    },
    {
      path: '/account/saved-pdfs',
      name: 'account saved-pdfs',
      component: () => import('@/components/Account/SavedPdfs/SavedPdfs.vue'), // SavedPdfs
      beforeEnter: checkAuth,
    },
    {
      path: '/settings/profile',
      redirect: '/settings/company_profile',
    },
    {
      path: '/settings/franchisees',
      redirect: '/settings/child_accounts',
    },
    {
      path: '/settings/franchise_mapping',
      redirect: '/settings/product_mapping',
    },
    {
      path: '/settings/franchise_mapping/:type',
      redirect: (to) => `/settings/product_mapping/${to.params.type}`,
    },
    {
      path: '/settings/franchise_mapping/:type/:id',
      redirect: (to) =>
        `/settings/product_mapping/${to.params.type}/${to.params.id}`,
    },
    {
      path: '/settings/groups',
      redirect: '/settings/user_groups',
    },
    {
      path: '/settings/feature_flag',
      redirect: '/settings/feature_toggles',
    },
    {
      path: '/settings/company_brand',
      name: 'company brand',
      component: () =>
        import('@/components/Account/Branding/QuickBrandContainer.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/settings/:tab',
      name: 'settings',
      component: () => import('@/components/Settings/Settings.vue'), // Settings
      beforeEnter: checkUIASettings,
      props: true,
    },
    {
      path: '/settings/:tab/:type',
      name: 'franchise mapping type',
      component: () => import('@/components/Settings/Settings.vue'), // Settings
      beforeEnter: checkUIASettings,
      props: true,
    },
    {
      path: '/settings/:tab/:type/:id',
      name: 'franchise mapping point',
      component: () => import('@/components/Settings/Settings.vue'), // Settings
      beforeEnter: checkUIASettings,
      props: true,
    },
    {
      path: '/settings/billing/invoice/:invoiceId',
      name: 'settings billing invoice',
      component: () => import('@/components/Settings/Invoice.vue'), // Invoice
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/growth-settings/:tab',
      name: 'growth settings',
      component: () => import('@/components/GrowthSettings/Settings.vue'), // Global Growth Hub Settings
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/verified-emails/confirm/:uuid',
      name: 'verified emails confirm',
      component: () => import('@/components/Settings/VerifiedEmailConfirm.vue'), // VerifiedEmailConfirm
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/inbox',
      name: 'inbox',
      meta: { title: 'SMS Text Messaging' },
      component: () => import('@/components/Inbox/Inbox.vue'), // Inbox
      beforeEnter: checkAuth,
    },
    {
      path: '/apps/class-reminders',
      name: 'class reminders',
      meta: { title: 'BrandBot LiveStream Manager' },
      component: () => import('@/components/ClassReminders/ClassReminders.vue'), // ClassReminders
      beforeEnter: checkLiveStream,
    },
    {
      path: '/apps/class-reminders/:uuid',
      name: 'class detail',
      component: () => import('@/components/ClassReminders/ClassDetail.vue'), // ClassDetail
      beforeEnter: checkLiveStream,
      props: true,
    },
    {
      path: '/apps/landing-pages',
      name: 'checkout flows',
      meta: { title: 'Checkout Landing Pages' },
      component: () => import('@/components/CheckoutFlows/CheckoutFlows.vue'), // CheckoutFlows
      beforeEnter: checkAuthNonUIA,
    },
    {
      path: '/apps/landing-pages/:uuid',
      name: 'checkout flow',
      component: () => import('@/components/CheckoutFlows/CheckoutFlow.vue'), // CheckoutFlow
      beforeEnter: checkAuthNonUIA,
      props: true,
    },
    {
      path: '/quick-brand',
      name: 'quick brand',
      component: () =>
        import('@/components/Account/Branding/QuickBrandContainer.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/apps',
      name: 'apps',
      component: () => import('@/components/Apps/Apps.vue'), // Apps
      beforeEnter: checkAuth,
    },
    {
      path: '/apps/forms',
      name: 'forms',
      meta: { title: 'Forms' },
      component: () => import('@/components/Forms/Forms.vue'),
      beforeEnter: checkAuth,
    },
    {
      path: '/apps/forms/:uuid',
      name: 'form',
      component: () => import('@/components/Forms/FormWrapper.vue'), // FormsForm
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/apps/waivers',
      name: 'waivers',
      meta: { title: 'Waivers' },
      component: () => import('@/components/Forms/Forms.vue'), // Waivers
      beforeEnter: checkAuth,
      props: {
        isWaiver: true,
      },
    },
    {
      path: '/apps/waivers/:uuid',
      name: 'waiver',
      component: () => import('@/components/Waivers/WaiverWrapper.vue'), // Waiver
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/apps/targeted-sms',
      name: 'targeted sms',
      component: () => import('@/components/TargetedSMS/TargetedSMS.vue'), // TargetedSMS
      beforeEnter: checkAuth,
    },
    {
      path: '/apps/targeted-sms/:uuid',
      name: 'targeted sms single',
      component: () => import('@/components/TargetedSMS/TargetedSMSSingle.vue'), // TargetedSMSSingle
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/apps/sheer-id',
      name: 'sheer id',
      component: () => import('@/components/SheerID/SheerID.vue'), // SheerID
      beforeEnter: checkAuth,
    },
    {
      path: '/apps/sheer-id/:uuid',
      name: 'sheer id program',
      component: () => import('@/components/SheerID/Program.vue'), // Program
      beforeEnter: checkAuth,
      props: true,
    },
    {
      path: '/sales',
      name: 'sales',
      component: () => import('@/components/Sales/SalesLayout.vue'),
      redirect: '/sales/tasks',
      children: [
        {
          path: 'tasks',
          name: 'sales-tasks',
          component: () => import('@/components/Sales/Tasks.vue'),
          beforeEnter: salesTasksEnter,
          props: true,
          meta: {
            title: 'Task List - Sales & Follow-Up Management',
          },
        },
        {
          path: 'insights',
          name: 'sales-insights',
          component: () => import('@/components/Settings/Reporting.vue'),
          beforeEnter: salesInsightsEnter,
          meta: {
            title: 'Insights - Sales & Follow-Up Management',
          },
        },
      ],
    },
    {
      path: '/xcs-horizontal-builder',
      name: 'Condition Builder',
      component: () => import('@/components/XcsHorizontalBuilderDemo.vue'),
    },
    {
      path: '/demo/landing-page',
      name: 'landing page editor demo',
      component: () =>
        import('@/components/CheckoutFlows/LandingPageEditorDemo.vue'),
    },
    {
      path: '/health',
      name: 'health',
      component: {
        render() {
          return h('pre', { style: 'margin:0' }, '{"status":"ok"}');
        },
      },
    },
    {
      // Account picker entry point (Linear T45). Placeholder shell today; the
      // full picker UI lands in T52. Kept account-agnostic (see
      // ACCOUNT_AGNOSTIC_PATHS) so the legacy flat-URL redirect never loops
      // back onto it.
      path: ACCOUNT_PICKER_PATH,
      name: 'account picker',
      component: () => import('@/components/Account/AccountPicker.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: () => import('@/components/Errors/NotFound.vue'),
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { left: 0, top: 0 };
  },
});

// Multi-account flow (BTQ2-96): when `multiAccountEnabled` is on, expose the
// account-scoped routes under a digits-only `/:account_id` parent instead of in
// their flat form. We swap (remove flat, add nested) rather than adding on top,
// so the nested children can keep their original route names — components rely
// on `route.name` (e.g. `componentMap[route.name]`), so the names must be stable
// whether a route is flat or nested. Flat routes are removed via
// `router.removeRoute(name)` so the route table in `createRouter` can stay put
// (no hoist). ConfigCat resolves after boot, so the swap happens the first time
// the flag turns on, and is reversed if it turns off again.
const accountScopedFlatRoutes = selectAccountScopedRoutes(
  router.options.routes
);

function removeNamedRouteTree(route) {
  (route.children || []).forEach(removeNamedRouteTree);
  if (route.name != null && router.hasRoute(route.name)) {
    router.removeRoute(route.name);
  }
}

function removeFlatAccountScopedRoutes() {
  accountScopedFlatRoutes.forEach(removeNamedRouteTree);
}

function addFlatAccountScopedRoutes() {
  for (const route of accountScopedFlatRoutes) {
    if (route.name != null) {
      if (!router.hasRoute(route.name)) {
        router.addRoute(route);
      }
      continue;
    }
    // Unnamed redirect aliases left in place during the swap; nothing to restore.
    const childNeedsRestore = (route.children || []).some(
      (child) => child.name != null && !router.hasRoute(child.name)
    );
    if (childNeedsRestore) {
      router.addRoute(route);
    }
  }
}

let removeAccountScopedParent = null;
function registerAccountScopedParent() {
  if (removeAccountScopedParent) {
    return false;
  }
  removeFlatAccountScopedRoutes();
  removeAccountScopedParent = router.addRoute(
    buildAccountScopedParent(router.options.routes)
  );
  return true;
}

function unregisterAccountScopedParent() {
  if (!removeAccountScopedParent) {
    return false;
  }
  removeAccountScopedParent();
  removeAccountScopedParent = null;
  addFlatAccountScopedRoutes();
  return true;
}

// A hard load of `/:account_id/...` that happens before ConfigCat resolves the
// flag will already have matched the catch-all (NotFound), because the parent
// did not exist yet at initial navigation. Once we register it, re-resolve the
// current URL so the account page renders without a manual refresh.
function resolvePendingAccountScopedRoute() {
  const current = router.currentRoute.value;
  if (current.name === 'NotFound' && /^\/\d+(\/|$)/.test(current.path)) {
    router.replace({
      path: current.path,
      query: current.query,
      hash: current.hash,
      force: true,
    });
  }
}

// Companion to the cold-load re-resolve for legacy flat URLs (BTQ2-97): a hard
// load of a flat account-scoped path (e.g. `/campaigns`) that happens before
// ConfigCat resolves the flag renders the flat route, because the account-aware
// guard saw the flag as still off. Once the flag turns on we re-run the same
// resolver against the current route and replace it with the account-prefixed
// path (or the picker shell), so the user does not need to refresh.
function redirectPendingFlatRoute() {
  const current = router.currentRoute.value;
  const accountId =
    current.params?.account_id ?? store.state.user?.current_account?.id;
  const target =
    accountScopedRedirect(
      current,
      accountId,
      (path) => router.resolve(path).name !== 'NotFound'
    ) ??
    accountPickerRedirect(
      current,
      { isLoggedIn: store.getters.isLoggedIn, accountId },
      (path) => router.resolve(`/1${path}`).name !== 'NotFound'
    );
  if (target) {
    router.replace(target);
  }
}

// Mirror image of the cold-load re-resolve: if the flag turns off while the
// user is viewing an account-prefixed route, move them to the flat equivalent
// so they are not left on a route that no longer exists.
function leaveAccountScopedRoute() {
  const current = router.currentRoute.value;
  if (current.params?.account_id) {
    const flatPath = current.path.replace(/^\/\d+/, '') || '/dashboard';
    router.replace({
      path: flatPath,
      query: current.query,
      hash: current.hash,
    });
  }
}

if (store.getters.featureFlags.multiAccountEnabled) {
  registerAccountScopedParent();
}

// Wait for the initial navigation to settle before swapping routes / redirecting.
// ConfigCat often resolves while the first navigation is still in flight (e.g.
// membership peek, or checkAuth awaiting refreshUser). Without awaiting
// `router.isReady()`, resolvePendingAccountScopedRoute can observe the start
// location (`/`) instead of the settled NotFound on `/{account_id}/…` (typical
// when duplicating a tab), and redirectPendingFlatRoute can miss a flat
// `/dashboard` for the same reason.
store.watch(
  (state) => state.featureFlags.multiAccountEnabled,
  async (enabled) => {
    if (enabled) {
      await router.isReady();
      const newlyRegistered = registerAccountScopedParent();
      if (newlyRegistered) {
        resolvePendingAccountScopedRoute();
      }
      redirectPendingFlatRoute();
    } else if (unregisterAccountScopedParent()) {
      leaveAccountScopedRoute();
    }
  }
);

// Account-aware navigation (BTQ2-96) + legacy flat-URL redirect (BTQ2-97): when
// the flag is on, rewrite navigations to flat account-scoped routes so they
// carry the active `:account_id`. Prefer `routeAccountId` (URL sync) over
// `from.params.account_id` so a flat redirect during an SPA account switch is
// not re-prefixed with the account being left; fall back to the session's
// current account for entry from agnostic pages (e.g. right after login). This
// keeps every `<router-link>` and `router.push('/…')` inside the account
// context without editing each call site. When the user is authenticated but
// has no last-used account, a flat account-scoped route is instead sent to the
// picker shell (plan §4.2.3; fully wired in T52).
// Flag off: returns early, zero behavioral change.
//
// Named navigations are a separate path: with flat routes swapped out,
// `{ name: 'contacts' }` resolves to a `/:account_id` child and throws
// `Missing required param "account_id"` before this guard runs whenever the
// current location lacks that param. Inject account_id into named targets first.
installAccountIdNamedNavigation(router, {
  isEnabled: () => store.getters.featureFlags.multiAccountEnabled,
  getAccountId: (currentLocation) =>
    currentLocation?.params?.account_id ??
    router.currentRoute.value.params.account_id ??
    store.state.user?.current_account?.id,
});

router.beforeEach(async (to, from) => {
  // Resolve multiAccountEnabled before the first account-scoped navigation.
  // Refresh user first so GH hard-nav after switch-membership does not evaluate
  // ConfigCat against the previous account still in localStorage (incl. `/`).
  if (
    store.getters.featureFlags.multiAccountEnabled === null &&
    store.getters.isLoggedIn
  ) {
    try {
      await store.dispatch('refreshUser');
      await store.dispatch('getConfigCat');
    } catch {
      // checkAuth / App.mounted2 will surface auth or ConfigCat failures.
    }
  }

  if (!store.getters.featureFlags.multiAccountEnabled) {
    return;
  }
  // Parent must exist before isAccountScopedTarget probes resolve — the flag
  // watcher also registers, but may still be awaiting router.isReady().
  registerAccountScopedParent();
  // Cold open / duplicate tab of `/{account_id}/…`: matching ran before the
  // parent existed, so `to` is still NotFound. Force a rematch now that the
  // parent is registered so Calendar (etc.) loads instead of the 404 page.
  if (
    to.name === 'NotFound' &&
    /^\/\d+(\/|$)/.test(to.path) &&
    router.resolve(to.fullPath).name !== 'NotFound'
  ) {
    return {
      path: to.path,
      query: to.query,
      hash: to.hash,
      replace: true,
      force: true,
    };
  }
  // Prefer the per-tab URL account (`routeAccountId`) over the route being left
  // so an in-app account switch that gets redirected to a flat account-scoped
  // path (e.g. `/upgrade`) re-prefixes with the newly selected account rather
  // than the stale `from` account (T49). In ordinary navigation these agree.
  const accountId = resolveGuardAccountId({
    routeAccountId: store.state.routeAccountId,
    fromAccountId: from.params.account_id,
    sessionAccountId: store.state.user?.current_account?.id,
  });
  const isAccountScopedTarget = (target) =>
    router.resolve(target).name !== 'NotFound';
  const redirect = accountScopedRedirect(to, accountId, isAccountScopedTarget);
  if (redirect) {
    return redirect;
  }
  // Legacy flat-URL fallback (BTQ2-97 / plan §4.2.3): authenticated but with no
  // last-used account to prefix with, a flat account-scoped route (e.g. a
  // bookmark to `/dashboard`) is sent to the picker shell. The probe prefixes a
  // placeholder account id so a real swapped-out route resolves while a typo
  // still hits NotFound.
  const picker = accountPickerRedirect(
    to,
    { isLoggedIn: store.getters.isLoggedIn, accountId },
    (path) => router.resolve(`/1${path}`).name !== 'NotFound'
  );
  if (picker) {
    return picker;
  }
});

// Sync the per-tab account scope from the URL (BTQ2-98 / T46). Prefer
// `route.params.account_id` when the account parent is registered; fall back to
// parsing a leading digits segment from `to.path` so a cold open of
// `/{account_id}/…` (still matched as NotFound before ConfigCat enables the
// parent) still populates `routeAccountId` for ConfigCat targeting. Clears to
// null on agnostic routes. `accountContextId` still gates on
// `multiAccountEnabled`, so data scope is unchanged with the flag off.
router.beforeEach((to) => {
  store.commit(
    types.SET_ROUTE_ACCOUNT_ID,
    to.params.account_id ?? accountIdFromPath(to.path) ?? null
  );
});

// Membership-failure picker (Linear T52 / plan §4.2.8): send an authenticated
// user navigating to `/{account_id}/…` for an account not in their memberships
// to the picker (deep path preserved as `?redirect`). Membership-presence only —
// good_standing is /upgrade's job (T53). Memberships are fetched/cached first (an
// empty list must not fail a valid account); a fetch failure lets nav proceed.
// Eligibility uses ensureMultiAccountRecoveryEnabled (a side-effect-free session
// peek) since ConfigCat for a cold `/999/…` often reads false.
router.beforeEach(async (to) => {
  if (!store.getters.isLoggedIn) {
    return;
  }
  const accountId = to.params.account_id ?? accountIdFromPath(to.path);
  if (
    accountId == null ||
    accountId === '' ||
    to.path === ACCOUNT_PICKER_PATH
  ) {
    return;
  }
  if (!(await ensureMultiAccountRecoveryEnabled(store))) {
    return;
  }
  let memberships;
  try {
    memberships = await store.dispatch('fetchMemberships');
  } catch (error) {
    return;
  }
  return membershipFailureRedirect(to, { isLoggedIn: true, memberships });
});

router.beforeEach((to, from) => {
  store.state.anonymous = false;

  // Campaigns may live under `/{account_id}/campaigns` when multiAccountEnabled
  // is on, so compare against the account-prefix-stripped path.
  const fromCampaigns = stripAccountIdPrefix(from.path).startsWith(
    '/campaigns'
  );
  const toCampaigns = stripAccountIdPrefix(to.path).startsWith('/campaigns');

  if (fromCampaigns && !toCampaigns) {
    sessionStorage.removeItem('campaignsState');
  }
});

// Stale lazy-route chunk recovery (XPL-1436) is triggered by the
// `vite:preloadError` listener in main.js, which reloads once after a deploy
// removes the hashed chunk a tab is trying to import. A successful navigation
// means the current assets loaded, so reset the guard here to allow recovery
// again after a future deploy. `afterEach` also fires for aborted/cancelled/
// duplicated navigations, so only clear on a genuinely successful navigation.
router.afterEach((to, from, failure) => {
  if (!failure) {
    clearChunkReloadFlag();
  }
});

export default router;
