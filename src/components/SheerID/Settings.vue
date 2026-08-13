<template>
  <BbCard v-loading="loading">
    <div class="display-medium">SheerID Settings</div>
    <BBForm>
      <BBFormItem>
        <label>SheerID Access Token</label>
        <ApolloInput v-model="accessToken" placeholder="Access Token" />
      </BBFormItem>
      <BBFormItem>
        <ApolloButton variant="primary" @click="updateSettings"
          >Save Changes</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
import { updateSheerIDSettings, getSheerIDSettings } from '@/api';

export default {
  data() {
    return {
      loading: false,
      accessToken: null,
    };
  },
  created() {
    this.getSettings();
  },
  methods: {
    getSettings() {
      this.loading = true;

      getSheerIDSettings()
        .then((response) => {
          this.loading = false;
          this.accessToken = response.accessToken;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    updateSettings() {
      const payload = {
        accessToken: this.accessToken,
      };

      this.loading = true;

      updateSheerIDSettings(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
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
.display-medium {
  margin-bottom: 2rem;
}
</style>
