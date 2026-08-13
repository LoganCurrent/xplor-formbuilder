<template>
  <div>
    <BbCard class="bb-card">
      <vue-json-pretty
        :data="user"
        :deep="3"
        :show-icon="true"
        :show-double-quotes="false"
      />
    </BbCard>
    <BbCard class="bb-card" v-loading="loading">
      <div class="display-medium">Pike13</div>
      <ApolloButton
        variant="primary"
        @click.stop="activateWebhook"
        :loading="loading"
        >Activate Webhooks</ApolloButton
      >
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';
import VueJsonPretty from 'vue-json-pretty';
import 'vue-json-pretty/lib/styles.css';

export default {
  components: {
    VueJsonPretty,
  },
  data() {
    return {
      loading: false,
    };
  },
  computed: {
    user() {
      // Render the URL-aware context user so the dumped account/webhook status
      // matches the account `activateWebhook` targets via `accountContextId`.
      let user = JSON.parse(JSON.stringify(this.$store.getters.contextUser));
      //
      //metadata fields expansion
      if (user.current_account) {
        user.current_account.metadata = JSON.parse(
          user.current_account.metadata
        );
      }
      if (user.current_account_vendor_data) {
        user.current_account_vendor_data.webhooks = JSON.parse(
          user.current_account_vendor_data.webhooks
        );
        user.current_account_vendor_data.external_auth = JSON.parse(
          user.current_account_vendor_data.external_auth
        );
      }
      return user;
    },
  },
  methods: {
    activateWebhook() {
      const accountId = this.$store.getters.accountContextId;
      const payload = {
        account_id: accountId,
      };

      this.loading = true;
      api
        .activateWebhook(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.$store.dispatch('refreshUser');
          // `refreshUser` only refreshes the session user; when the write
          // targeted a different URL account, re-validate it so the
          // `contextUser`-driven debug dump reflects the new webhook state.
          const sessionAccountId = this.$store.state.user?.current_account?.id;
          if (
            accountId != null &&
            String(accountId) !== String(sessionAccountId)
          ) {
            this.$store.dispatch('validateRouteAccount', {
              accountId,
              refresh: true,
            });
          }
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
:deep(.bb-card + .bb-card) {
  margin-top: 2rem;
  margin-bottom: 2rem;
}
</style>
