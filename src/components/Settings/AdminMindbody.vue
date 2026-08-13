<template>
  <div>
    <BbCard>
      <div class="display-small" style="margin-bottom: 2rem">
        MINDBODY Settings
      </div>

      <div class="title">Activation Code</div>
      <ApolloButton
        variant="primary"
        @click="getActivationCode"
        :loading="loading"
        >Generate</ApolloButton
      >
      <div class="small" v-if="!activation">
        Click Generate to obtain an Activation Code
      </div>
      <div
        style="margin-top: 1rem"
        class="alert alert-secondary small"
        v-if="activation"
      >
        <div>URL: {{ activation.url }}</div>
        <br />
        <div>Code: {{ activation.code }}</div>
      </div>
    </BbCard>

    <BbCard :disabled="!integrated" style="margin-top: 2rem">
      <div class="display-small" style="margin-bottom: 2rem">
        Deactivate MINDBODY Integration
      </div>
      <ApolloButton
        variant="primary"
        state="warning"
        data-test-mindbody-deintegrate-button
        :disabled="!integrated"
        :loading="dloading"
        @click="deactivateMBO"
        >Click here to deactivate the MINDBODY Integration for this
        Account</ApolloButton
      >
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  data() {
    return {
      activation: null,
      loading: false,
      dloading: false,
      integrated: false,
    };
  },
  async mounted() {
    await this.checkIntegratedStatus();
  },
  methods: {
    async checkIntegratedStatus() {
      this.dloading = true;
      try {
        const resp = await api.getActiveIntegrations();
        this.integrated = !!(resp?.integrations ?? []).find(
          (x) => x.vendor === 'mindbody'
        );
      } catch (err) {
        this.$message({
          type: 'error',
          message: err.response?.data?.message ?? err,
        });
      }
      this.dloading = false;
    },
    async deactivateMBO() {
      if (confirm(`Are you sure you want to deintegrate?`)) {
        this.dloading = true;
        try {
          const response = await api.deactivateMindbodyIntegration(
            this.$store.getters.accountContextId
          );
          this.$message({
            type: 'success',
            message: response.message ?? 'Success',
          });
        } catch (err) {
          this.$message({
            type: 'error',
            message: err.response?.data?.message ?? err,
          });
        }
        this.dloading = false;
        await this.checkIntegratedStatus();
      }
    },
    getActivationCode() {
      this.loading = true;
      api
        .getActivationCode()
        .then((response) => {
          this.activation = response.activation;
          this.loading = false;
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
.card-body .title {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.43;
  color: rgb(29, 54, 75);
  margin-bottom: 0.25rem;
}
</style>
