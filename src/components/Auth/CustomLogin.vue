<template>
  <div class="login">
    Please Wait...
    <BBLoader width="16px" height="16px" />
  </div>
</template>
<script>
import * as api from '@/api';
import { shouldBridgeHandleLogin } from '@/services/bridge';

export default {
  async mounted() {
    // Bridge sign-in handshake (T7 — BTQ2-125): when embedded with the flag on,
    // the Bridge shell's `onToken` handoff (wired in App.vue) establishes the
    // session, so skip the OAuth/password redirect and keep the waiting state.
    // With the flag off this returns false and the existing login is unchanged.
    const deferToBridge = await shouldBridgeHandleLogin({
      getFlag: () => this.$store.getters.featureFlags?.bridgeSignInHandoff,
      loadFlags: () => this.$store.dispatch('getConfigCat'),
    });
    if (deferToBridge) {
      return;
    }

    // work around for feature branch deployments (*.staging.brandbot.cloud and *.test.brandbot.cloud)
    const h = window.location.hostname;
    if (
      h.includes('test.brandbot.cloud') ||
      (h.includes('staging') && !h.includes('uat'))
    ) {
      return await this.$router.push('/legacy-login');
    }
    if (this.$store.getters.featureFlags.useAuth0Authentication) {
      window.location.assign(api.buildAuth0LoginLink());
    } else {
      window.location.assign(api.buildLoginLink());
    }
  },
};
</script>
<style lang="scss" scoped>
.login {
  background: var(--xpl-color-background-lm);
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  padding-bottom: 4rem;
}
</style>
