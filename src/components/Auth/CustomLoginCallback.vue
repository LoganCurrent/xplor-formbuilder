<template>
  <section class="callback">
    Please Wait...
    <BBLoader width="16px" height="16px" />
  </section>
</template>
<script>
import * as api from '@/api';
import { buildAccountScopedHref } from '@/utils/router';

export default {
  mounted: async function () {
    const currentURL = new URL(location.href);
    const code = currentURL.searchParams.get('code');
    const stateKey = currentURL.searchParams.get('state');
    const path = '/dashboard';
    try {
      let accessToken, refreshToken;
      if (this.$store.getters.featureFlags.useAuth0Authentication) {
        ({ accessToken, refreshToken } = await api.getAuth0Token(
          code,
          stateKey
        ));
        window.localStorage.setItem('is_auth0_user', true);
      } else {
        ({ accessToken, refreshToken } = await api.getToken(code, stateKey));
        window.localStorage.setItem('is_cognito_user', true);
      }
      window.localStorage.setItem('access_token', accessToken);
      window.localStorage.setItem('refresh_token', refreshToken);
      this.$message({ type: 'success', message: 'Welcome back!' });
      await this.$store.dispatch('refreshUser');

      // canonical domain
      if (this.$store.getters.toCanonicalUrl) {
        window.toCanonicalHost(this.$store.getters.brandHost);
        return;
      }

      this.$nextTick(() => {
        window.location.assign(buildAccountScopedHref(path));
      });
    } catch (err) {
      this.$message({
        type: 'error',
        message: err,
        caption: 'We were unable to sign you in. Please try again',
      });
    }
  },
};
</script>
<style lang="scss" scoped>
.callback {
  background: var(--xpl-color-background-lm);
  background-size: 100% 80%;
  background-repeat: no-repeat;
  background-position: bottom center;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  padding-bottom: 4rem;
}
</style>
