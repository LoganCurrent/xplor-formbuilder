<template>
  <div
    id="app"
    :class="{
      'growth-hub-active': $isGrowthHubActive,
      'growth-hub-no-subheader': $isGrowthHubActive && isSignupRoute,
    }"
    slot="main-content"
  >
    <Navbar v-if="showNavbar && !$isGrowthHubActive" />
    <div :class="{ 'navbar-active': showNavbar && !$isGrowthHubActive }">
      <NavbarSettings v-if="showNavbar && $isGrowthHubActive" />
      <router-view v-slot="{ Component }">
        <transition name="fade">
          <component :is="Component" :key="routeViewKey" />
        </transition>
      </router-view>
    </div>
    <GitBranch />
    <div class="bb-toast-stack" aria-live="polite">
      <ApolloToast
        v-for="toast in toasts"
        :key="toast.id"
        v-bind="toast"
        :visible="true"
        @dismiss="dismissToast"
      />
    </div>
    <ApolloConfirmModal />
    <ApolloPromptModal />
    <ApolloFullscreenLoading />
  </div>
</template>
<script>
import * as api from '@/api';
import GitBranch from '@/components/GitBranch.vue';
import NavbarSettings from '@/components/NavbarSettings.vue';
import {
  buildAccountSwitchTarget,
  routeHasResourceParams,
} from '@/utils/accountSwitchNavigation';
import { isAnonymousAuthPath } from '@/utils/anonymousAuthPaths';
import {
  isBridgeEmbedded,
  resolveBridgeAccountId,
  subscribeBridgeAccountSelect,
  whenBridgeReady,
} from '@/utils/bridgeAccountChange';
import { GrowthHubHref2Vue } from '@/utils/growth-hub-href-to-vue';
import { shouldInitGrowthHub } from '@/utils/growthHubInit';
import refreshAllContexts from '@/utils/multitabSync.js';
import { buildRouteViewKey } from '@/utils/routeViewKey';
import { setIntercomVisibility } from '@/utils/setIntercomVisibility';
import {
  initBridge,
  getBridge,
  registerBridgeSignInHandoff,
} from '@/services/bridge';
import { syncAuthAxiosAuthHeader } from '@/api/AuthAxios';
import * as Sentry from '@sentry/vue';
import Vuex from 'vuex';
import Navbar from './components/Navbar.vue';
import ApolloConfirmModal from './components/lib/ApolloConfirmModal.vue';
import ApolloFullscreenLoading from './components/lib/ApolloFullscreenLoading.vue';
import ApolloPromptModal from './components/lib/ApolloPromptModal.vue';
import ApolloToast from './components/lib/ApolloToast.vue';
import { useToast } from './utils/useToast';
const { toasts, dismissToast, addToast } = useToast();

export default {
  provide() {
    return {
      filters: this.$filters,
      toastService: { addToast },
    };
  },
  data() {
    return {
      toasts,
      dismissToast,
    };
  },
  components: {
    NavbarSettings,
    GitBranch,
    Navbar,
    ApolloToast,
    ApolloConfirmModal,
    ApolloPromptModal,
    ApolloFullscreenLoading,
  },
  mounted() {
    this.$el?.setAttribute?.('slot', 'main-content');
    this._onAccountSelected = () => {
      this.changeUser();
      refreshAllContexts();
    };
    document.addEventListener(
      'XplGH::afterAccountSelected',
      this._onAccountSelected
    );
    this.setupBridgeAccountChangeListener();
    this.resizeObserver = new ResizeObserver(this.updateScrollbarWidth);
    this.resizeObserver.observe(document.documentElement);
    this.resizeObserver.observe(document.body);

    this.updateScrollbarWidth();

    document.addEventListener('XplGH::afterLogoutComplete', this.logout);

    if (
      this.$store?.getters.growthHubURL &&
      this.$store.state.user.current_account?.franchises?.indexOf(
        'aqua-tots'
      ) === -1
    ) {
      var d = document;
      var bU = this.$store.getters.growthHubURL;

      var s = d.createElement('script');
      s.src = bU + '/js/growth-hub.js';

      s.setAttribute('data-timestamp', +new Date());
      s.onerror = function () {
        Sentry.captureException(new Error('Growth Hub script failed to load'), {
          tags: {
            feature: 'growth-hub',
            flow: 'script-load',
          },
          extra: { scriptSrc: s.src },
        });
      };

      (d.head || d.body).appendChild(s);
    }

    this.mounted2();
  },
  beforeUnmount() {
    if (this._onAccountSelected) {
      document.removeEventListener(
        'XplGH::afterAccountSelected',
        this._onAccountSelected
      );
    }
    document.removeEventListener('XplGH::afterLogoutComplete', this.logout);
    if (this._cancelBridgeReady) {
      this._cancelBridgeReady();
    }
    if (this._bridgeAccountSelectCleanup) {
      this._bridgeAccountSelectCleanup();
    }
    this._pendingBridgeAccountSelect = null;
    this._bridgeAccountSelectGeneration =
      (this._bridgeAccountSelectGeneration || 0) + 1;
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  },
  methods: {
    async mounted2() {
      if (this.$store.getters.isLoggedIn)
        await this.$store.dispatch('refreshUser');
      await this.$store.dispatch('getConfigCat');

      // Bootstrap the Xplor Bridge SDK (T6 — BTQ2-124), gated behind the
      // `bridgeSignInHandoff` flag. When off, this is a no-op and the app keeps
      // today's OAuth/password login + legacy account switcher.
      initBridge({
        enabled: this.$store.getters.featureFlags?.bridgeSignInHandoff === true,
      });

      // Sign-in handshake (T7 — BTQ2-125): when embedded + flag on, let the
      // Bridge shell's `onToken` handoff mint the session instead of the
      // OAuth/password login. No-op when not embedded (flag off / top-level).
      this.registerBridgeHandshake();

      this.handleVendorSpecificBehavior();

      if (
        this.$store.state.user.current_account?.franchises?.indexOf(
          'aqua-tots'
        ) > -1
      ) {
        return;
      }

      // Heap - user interaction tracking
      if (import.meta.env.VITE_APP_HEAP_ID) {
        window.heap.load(import.meta.env.VITE_APP_HEAP_ID);
      } else {
        console.warn('heap id not provided');
      }

      if (
        shouldInitGrowthHub(
          window.location.pathname,
          this.$store.getters.isLoggedIn
        )
      ) {
        if (this.$isGrowthHubActive) {
          let int = setInterval(() => {
            if (window.XplGrowthHub && !window.XplGrowthHub.isActive) {
              window.XplGrowthHub.init();
              clearInterval(int);
              GrowthHubHref2Vue(this);
            }
          }, 100);

          if (this.$store.getters.featureFlags?.enableBigDig) {
            localStorage.setItem('xpl:bigdig', 'true'); // this is a flag on the monarch side which is required to load the big dig script
            document.head.appendChild(
              Object.assign(document.createElement('script'), {
                src: 'https://dev.franchise.xplorapps.io/web/assets/xpl-bigdig.js',
                type: 'module',
              })
            );
          } else {
            localStorage.removeItem('xpl:bigdig');
          }
        }
      }

      if (
        process.env.NODE_ENV !== 'production' ||
        this.$store.getters.isStaff
      ) {
        return;
      }

      try {
        // eslint-disable-next-line no-undef
        analytics.identify(this.$store.state.user.uuid, {
          firstName: this.$store.state.user.first_name,
          lastName: this.$store.state.user.last_name,
          name: this.$store.state.user.fullname,
          email: this.$store.state.user.email,
          createdAt: this.$store.state.user.created_at,
        });
      } catch (e) {
        console.error(e);
      }

      //
      try {
        if (!this.$store.state.user.current_account) {
          return;
        }

        // eslint-disable-next-line no-undef
        analytics.group(this.$store.state.user.current_account.uuid, {
          name: this.$store.state.user.current_account.name,
          address: {
            city: this.$store.state.user.current_account.city,
            country: this.$store.state.user.current_account.country,
          },
        });
      } catch (e) {
        console.error(e);
      }
    },
    async changeUser() {
      await this.$store.dispatch('refreshUser');

      // On an explicit account switch the route still carries the *previous*
      // account, so the route-synced context would target the old account.
      // Pass the freshly selected account id explicitly when multiAccountEnabled
      // is on *for the prior account* so ConfigCat evaluates per-account flags
      // for the new account. Keep that prior flag only for the override — after
      // getConfigCat, re-read multiAccountEnabled so navigation matches the
      // newly selected account (crossing a per-account pilot boundary may have
      // registered or torn down the account-scoped parent).
      const accountId = this.$store.state.user?.current_account?.id;
      const multiAccountEnabledBefore =
        this.$store.getters.featureFlags.multiAccountEnabled;
      await this.$store.dispatch(
        'getConfigCat',
        multiAccountEnabledBefore && accountId ? { accountId } : undefined
      );

      if (!this.$isGrowthHubActive) {
        document.querySelector('#app .nav-subheader').style.zIndex = '100';
        location.reload();
      }

      // Navigate to the newly selected account's dashboard. With
      // multiAccountEnabled on (post-reload), target the account-prefixed path
      // directly so we don't push a flat `/dashboard` that the account-aware
      // guard would then re-prefix with the *previous* account still present
      // in the current URL.
      const multiAccountEnabled =
        this.$store.getters.featureFlags.multiAccountEnabled;
      const dashboardPath =
        multiAccountEnabled && accountId
          ? `/${accountId}/dashboard`
          : '/dashboard';
      if (this.$route.path !== dashboardPath) {
        this.$router.push(dashboardPath);
      }

      this.handleVendorSpecificBehavior();
    },
    // Registers the Bridge sign-in handshake so a shell-delivered (or rotated)
    // token establishes the SPA session. `getBridge()` is non-null only when the
    // T6 bootstrap marked us embedded (flag on + SDK present); the register call
    // no-ops on null, so the normal login flow is untouched when off.
    registerBridgeHandshake() {
      registerBridgeSignInHandoff(getBridge(), {
        exchange: api.exchangeBridgeToken,
        onAuthenticated: () => this.establishBridgeSession(),
        onError: (error) => this.handleBridgeHandshakeError(error),
        reportNoAccess: () => getBridge()?.reportNoAccess?.(),
      });
    },
    async establishBridgeSession() {
      // The handshake service already stored the Passport bearer token; commit
      // the logged-in state (reads it from localStorage) and hydrate the user +
      // flags so the SPA behaves exactly as a fresh login, then leave the login
      // screen via SPA navigation (no OAuth redirect). Re-sync the authAxios
      // default Authorization first: it was baked from an empty localStorage on
      // the embedded cold load, so without this the hydration calls would send a
      // stale null bearer and only recover via a 401 retry. This also covers
      // token rotation, where the stored bearer changes without a reload.
      this.$store.commit('LOGIN_SUCCESS');
      syncAuthAxiosAuthHeader();
      await this.$store.dispatch('refreshUser');
      await this.$store.dispatch('getConfigCat');
      this.handleVendorSpecificBehavior();
      const authEntryPaths = ['/', '/login', '/legacy-login', '/callback'];
      if (authEntryPaths.includes(this.$route.path)) {
        this.$router.push('/dashboard');
      }
    },
    handleBridgeHandshakeError({ outcome }) {
      // The Bridge shell owns the no-access UX (reportNoAccess already fired);
      // surface the remaining failure modes distinctly and never redirect to
      // OAuth — Bridge owns login. Provisioning failures must not be mislabeled
      // as a product-access issue.
      if (outcome === 'no-access') {
        return;
      }
      const messagesByOutcome = {
        'user-not-found':
          'Your account is not set up for this product — contact your administrator.',
        'auth-error': 'We were unable to sign you in. Please try again.',
        'transient-error':
          'Service temporarily unavailable — please try again.',
      };
      const message =
        messagesByOutcome[outcome] ?? messagesByOutcome['transient-error'];
      Sentry.captureMessage(`Bridge handshake failed: ${outcome}`, {
        level: 'error',
        tags: { feature: 'bridge', flow: 'sign-in-handshake' },
      });
      this.$message({ type: 'error', message });
    },
    // Bridge Hub account-select → SPA account switch (no-op when not iframed).
    setupBridgeAccountChangeListener() {
      if (!isBridgeEmbedded()) {
        return;
      }
      this._cancelBridgeReady = whenBridgeReady(
        () => window.XplBridge,
        (bridge) => {
          this._bridgeAccountSelectCleanup = subscribeBridgeAccountSelect(
            bridge,
            this.onBridgeAccountSelect
          );
        }
      );
    },
    async onBridgeAccountSelect(payload) {
      if (!this.$store.getters.featureFlags?.multiAccountEnabled) {
        return;
      }
      // Latest-wins: serialize mutations so overlapping selects cannot leave
      // URL / store / session on different accounts.
      this._pendingBridgeAccountSelect = payload;
      this._bridgeAccountSelectGeneration =
        (this._bridgeAccountSelectGeneration || 0) + 1;
      if (this._bridgeAccountSelectInFlight) {
        return;
      }
      this._bridgeAccountSelectInFlight = true;
      try {
        while (this._pendingBridgeAccountSelect) {
          const currentPayload = this._pendingBridgeAccountSelect;
          this._pendingBridgeAccountSelect = null;
          const generation = this._bridgeAccountSelectGeneration;
          const isStale = () =>
            generation !== this._bridgeAccountSelectGeneration;
          try {
            await this.applyBridgeAccountSelect(currentPayload, isStale);
          } catch (err) {
            if (isStale()) {
              continue;
            }
            Sentry.captureException(err, {
              tags: { feature: 'bridge', flow: 'account-select' },
            });
          }
        }
      } finally {
        this._bridgeAccountSelectInFlight = false;
      }
    },
    async applyBridgeAccountSelect(payload, isStale) {
      const response = await api.getMemberships();
      if (isStale()) {
        return;
      }
      const memberships = response?.memberships ?? [];
      const accountId = resolveBridgeAccountId(payload, memberships);
      if (accountId == null || isStale()) {
        return;
      }
      const alreadyActive =
        this.$store.state.user?.current_account?.id === accountId;
      // Same-account + matching URL (mirrors AccountSwitch.isActive): Bridge
      // may re-emit the current account; skipping switch+navigate preserves
      // deep links that buildAccountSwitchTarget would demote to /dashboard.
      // When the URL still shows another account (superseded in-flight select
      // already moved session/store here), continue so flags + route catch up.
      if (alreadyActive && this.bridgeRouteMatchesAccount(accountId)) {
        return;
      }
      if (!alreadyActive) {
        // switchMembership + refreshUser before ConfigCat / settings gates
        // (mirrors AccountSwitch) so getters target the new account.
        await api.switchMembership({ account_id: accountId });
        // Always refresh after a successful switch so Vuex matches the server
        // session. Aborting here on stale would leave the session on accountId
        // while the store (and URL) still reflect the prior account — and if the
        // pending newer select then exits early (unresolved / failure), that
        // desync sticks. Navigation below can still bail on stale.
        await this.$store.dispatch('refreshUser');
        if (isStale()) {
          return;
        }
      }
      let flagsReadyForTarget = false;
      try {
        await this.$store.dispatch('getConfigCat', { accountId });
        flagsReadyForTarget = true;
      } catch {
        // Hard-reload below; avoid SPA-nav with prior-account flags.
      }
      if (isStale()) {
        return;
      }
      if (flagsReadyForTarget) {
        this.handleVendorSpecificBehavior();
      }
      await this.navigateToBridgeAccount(accountId, {
        flagsReadyForTarget,
        isStale,
      });
    },
    bridgeRouteMatchesAccount(accountId) {
      const routeAccountId =
        this.$route?.params?.account_id ??
        this.$store.getters?.routeAccountId ??
        this.$store.state?.routeAccountId;
      return (
        routeAccountId != null &&
        routeAccountId !== '' &&
        String(routeAccountId) === String(accountId)
      );
    },
    async navigateToBridgeAccount(
      accountId,
      { flagsReadyForTarget = true, isStale = () => false } = {}
    ) {
      if (
        !flagsReadyForTarget ||
        !this.$store.getters.featureFlags?.multiAccountEnabled
      ) {
        if (isStale()) {
          return;
        }
        window.location.href = '/dashboard';
        return;
      }
      const route = this.$route ?? {};
      const currentPath = route.path ?? '';
      const getters = this.$store.getters ?? {};
      const target = buildAccountSwitchTarget(accountId, currentPath, {
        hasResourceParams: routeHasResourceParams(route.params),
        isAccountScopedTarget: (path) =>
          this.$router.resolve(path)?.name !== 'NotFound',
        settingsAccess: {
          isUIAVendor: getters.isUIAVendor,
          isHQ: getters.isHQ,
          currentUserActiveVendor: getters.currentUserActiveVendor,
          isBrandBotAdmin: getters.isBrandBotAdmin,
        },
      });
      if (target === currentPath) {
        return;
      }
      this.$store.dispatch('clearAccountScopedCaches');
      this.$router.push(target);
    },
    handleVendorSpecificBehavior() {
      const intercomActiveVendor =
        this.$store.state.featureFlags.intercomActiveVendor;

      intercomActiveVendor
        ? setIntercomVisibility(true)
        : setIntercomVisibility(false);
    },
    async logout() {
      const isCognitoUser = window.localStorage.getItem('is_cognito_user');
      const isAuth0User = window.localStorage.getItem('is_auth0_user');
      try {
        await api.logoutUser();
        window.localStorage.removeItem('access_token');
        window.localStorage.removeItem('refresh_token');
        window.localStorage.removeItem('user');
        this.$store.dispatch('logout');
        if (isCognitoUser) {
          window.localStorage.removeItem('is_cognito_user');
          const queryParams = new URLSearchParams({
            client_id: process.env.VUE_APP_AUTH_CLIENT_ID,
            logout_uri: `${window.location.origin}/logout`,
          });
          window.location.assign(
            `${
              process.env.VUE_APP_AUTH_AUTHORIZE_URL
            }/logout?${queryParams.toString()}`
          );
        } else if (isAuth0User) {
          window.localStorage.removeItem('is_auth0_user');
          const queryParams = new URLSearchParams({
            client_id: process.env.VUE_APP_AUTH0_CLIENT_ID,
            logout_uri: `${window.location.origin}/logout`,
          });
          window.location.assign(
            `${
              process.env.VUE_APP_AUTH0_AUTHORIZE_URL
            }/logout?${queryParams.toString()}`
          );
        } else {
          window.location.assign('/login');
        }
      } catch {
        this.$message({
          type: 'error',
          message: 'We were unable to sign you out. Please try again',
        });
      }
    },
    updateScrollbarWidth() {
      const hasScrollbar =
        document.documentElement.scrollHeight >
        document.documentElement.clientHeight;
      const scrollbarWidth = hasScrollbar
        ? window.innerWidth - document.documentElement.clientWidth
        : 0;
      document.documentElement.style.setProperty(
        '--scrollbar-width',
        `${scrollbarWidth}px`
      );
    },
  },
  computed: {
    ...Vuex.mapGetters(['isLoggedIn']),
    routeViewKey() {
      return buildRouteViewKey(this.$route);
    },
    isSignupRoute() {
      return this.$route.path === '/signup';
    },
    showNavbar() {
      if (!this.isLoggedIn) {
        return false;
      }

      if (isAnonymousAuthPath(this.$route.path)) {
        return false;
      }

      if (this.$route.path.indexOf('scheduled-email') > -1) {
        return false;
      }

      if (this.$route.path.indexOf('browser') > -1) {
        return false;
      }

      if (this.$route.path.indexOf('growth-settings') > -1) {
        return false;
      }

      return true;
    },
  },
};
</script>

<style scoped lang="scss">
#app {
  width: 100%;

  &.growth-hub-active {
    margin-top: 7rem; // 112px

    // The sign-up flow renders full-screen without the product sub-header,
    // so only offset for the Growth Hub header itself. Otherwise the extra
    // 3rem leaves a gray strip between the nav and the content.
    &.growth-hub-no-subheader {
      margin-top: 4rem; // 64px
    }
  }

  &.growth-hub-invisible {
    margin-top: 4rem; // 64px;
  }
}

.navbar-active {
  padding-top: 3.25rem; // 52px
}
</style>
