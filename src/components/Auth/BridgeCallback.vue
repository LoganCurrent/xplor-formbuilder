<template>
  <section class="bridge-callback">
    <template v-if="error">
      <p class="bridge-callback__message">We couldn't finish signing you in.</p>
      <button
        v-if="isRetryVisible"
        type="button"
        class="bridge-callback__retry"
        :disabled="loading"
        @click="handshake"
      >
        Try again
      </button>
    </template>
    <template v-else>
      Please Wait...
      <BBLoader width="16px" height="16px" />
    </template>
  </section>
</template>
<script>
import * as api from '@/api';
import { clearAuthSession } from '@/auth/session';
import { isSafeInternalRedirect } from '@/router/accountScopedRoutes';

const DEFAULT_REDIRECT = '/dashboard';

export default {
  name: 'BridgeCallback',
  data: () => ({
    token: null,
    redirectTo: DEFAULT_REDIRECT,
    loading: false,
    error: false,
    handoffDenied: false,
  }),
  computed: {
    isRetryVisible() {
      return !this.handoffDenied && !!this.token;
    },
  },
  mounted() {
    const url = new URL(window.location.href);
    this.token = url.searchParams.get('token');
    this.redirectTo = url.searchParams.get('redirectTo');
    this.scrubToken(url);

    if (
      this.$store.getters.featureFlags?.bridgeSignInHandoff === false ||
      !this.token
    ) {
      this.denyHandoff();
      return;
    }
    this.handshake();
  },
  methods: {
    denyHandoff() {
      this.token = null;
      this.error = true;
      this.loading = false;
      this.handoffDenied = true;
    },
    scrubToken(url) {
      url.searchParams.delete('token');
      window.history.replaceState(
        window.history.state,
        '',
        url.pathname + url.search + url.hash
      );
    },
    resolveRedirect(value) {
      if (!isSafeInternalRedirect(value)) return DEFAULT_REDIRECT;
      try {
        const resolved = new URL(value, window.location.origin);
        return resolved.origin === window.location.origin
          ? resolved.pathname + resolved.search + resolved.hash
          : DEFAULT_REDIRECT;
      } catch {
        return DEFAULT_REDIRECT;
      }
    },
    async ensureHandoffFlagResolved() {
      const read = () => this.$store.getters.featureFlags?.bridgeSignInHandoff;
      let flag = read();
      if (flag === false) {
        this.denyHandoff();
        return false;
      }
      if (flag === true) return true;

      try {
        await this.$store.dispatch('getConfigCat');
      } catch {
        this.error = true;
        this.loading = false;
        return false;
      }

      if (read() !== true) {
        this.denyHandoff();
        return false;
      }
      return true;
    },
    async handshake() {
      if (this.handoffDenied || !this.token) {
        this.denyHandoff();
        return;
      }
      this.loading = true;
      this.error = false;
      if (!(await this.ensureHandoffFlagResolved())) return;

      try {
        const { access_token: accessToken } = await api.bridgeHandshake(
          this.token
        );
        this.token = null;
        window.localStorage.setItem('access_token', accessToken);
        window.localStorage.removeItem('refresh_token');
        window.localStorage.removeItem('is_cognito_user');
        window.localStorage.removeItem('is_auth0_user');
        try {
          await this.$store.dispatch('refreshUser');
        } catch (err) {
          clearAuthSession();
          this.$store.commit('LOGOUT');
          throw err;
        }
        window.location.assign(this.resolveRedirect(this.redirectTo));
      } catch {
        this.error = true;
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.bridge-callback {
  background: var(--xpl-color-background-lm);
  background-size: 100% 80%;
  background-repeat: no-repeat;
  background-position: bottom center;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100vh;
  width: 100vw;
  padding-bottom: 4rem;
  gap: 1rem;
}
.bridge-callback__message {
  margin: 0;
}
.bridge-callback__retry {
  cursor: pointer;
}
</style>
