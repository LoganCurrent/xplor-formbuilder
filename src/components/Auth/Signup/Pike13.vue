<template>
  <BbCard class="bb-card">
    <div class="text-center" style="margin-bottom: 2.5rem">
      <img
        src="https://assets.brandbot.com/public/partners/pike13.svg"
        alt="Pike13"
      />
    </div>
    <h1 class="text-center">Connect to your Pike13 Account</h1>
    <BBForm v-if="newAuth">
      <BBFormItem style="text-align: center; margin-top: 1.5rem">
        <ApolloButton variant="primary" @click.stop="openPike"
          >Login to Pike13</ApolloButton
        >
      </BBFormItem>
    </BBForm>
    <div v-if="!newAuth" style="text-align: center; margin-top: 1.5rem">
      <ApolloButton variant="primary" :loading="loading">{{
        loading ? 'Connecting...' : 'Connected!'
      }}</ApolloButton>
    </div>
  </BbCard>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';

export default {
  props: ['accountId'],
  data() {
    return {
      newAuth: true,
      loading: false,
      redirect_url: 'https://clients.brandbot.com/signup',
      client_id: '3Sl5D0eqK29Gf7URsU2qTGNaO3ccOuBiGP3w31Fg',
    };
  },
  created() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');

    if (code) {
      this.newAuth = false;
      this.loading = true;
      this.saveToken(code);
    }
  },
  methods: {
    saveToken(code) {
      const payload = {
        code,
      };

      api
        .pikeToken(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          EventBus.$emit('signup.vendor.done', 'pike');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    openPike() {
      if (!this.accountId) {
        this.$message({ type: 'error', message: 'Unable to connect you.' });
        return;
      }

      this.loading = true;
      location.href = `https://pike13.com/oauth/authorize?response_type=code&redirect_uri=${this.redirect_url}&client_id=${this.client_id}`;
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  max-width: 500px;
  width: 500px;
  min-width: 500px;
  border: none;
}

.bb-card h1 {
  font-size: 1.75rem;
  color: #00152a;
  margin-bottom: 2.5rem;
}
</style>
