<template>
  <BbCard class="bb-card">
    <h1>Connect to MINDBODY</h1>
    <BBForm @submit.prevent>
      <BBFormItem>
        <label for="site_id">MINDBODY Site ID</label>
        <ApolloInput
          id="site_id"
          v-model.number="mindbody.siteId"
          placeholder="Site ID"
          @input="($event) => validateField($event, 'siteId')"
          :error="fieldErrors.siteId"
        />
        <ApolloCheckbox
          v-model="mindbody.owner"
          label="I am currently signed in on another tab with owner permissions"
        />
      </BBFormItem>
      <BBFormItem>
        <p style="line-height: 1.5">
          After clicking the button below you will be taken to the MINDBODY
          Integration Page. If you see a
          <strong style="color: green">green check mark</strong>, then you are
          all set. You can close the tab and come back to
          {{ $store.getters.brandName }}.
        </p>
        <ApolloButton
          variant="secondary"
          @click.stop="launchMB"
          v-if="!connected"
          :disabled="!mindbody.owner"
          :loading="loading"
          >Launch MINDBODY</ApolloButton
        >
      </BBFormItem>
      <BBFormItem
        style="text-align: center; margin-top: 1.5rem"
        v-if="connected"
      >
        <ApolloButton
          variant="primary"
          :loading="loading"
          :disabled="!connected"
          @click.stop="checkConnection"
          >Continue</ApolloButton
        >
      </BBFormItem>
      <BBFormItem>
        <div class="bb-row">
          <div class="bb-col" style="width: 50%">
            <a href="#" class="text-muted text-small" @click.prevent="goBack"
              >Go Back</a
            >
          </div>
          <div style="width: 50%" class="text-right bb-col">
            <a href="#" class="text-muted text-small" @click.prevent="skip"
              >Skip</a
            >
          </div>
        </div>
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  data() {
    return {
      loading: false,
      connected: false,
      mindbody: {
        siteId: null,
        owner: false,
      },
      rules: {
        siteId: [
          {
            message: 'Your Site ID is required',
            validator: (value) => {
              return !!value;
            },
          },
        ],
      },
      fieldErrors: {
        siteId: '',
      },
    };
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    goBack() {
      localStorage.removeItem('brandbotSelectedVendor');
      EventBus.$emit('signup.account.done');
    },
    skip() {
      EventBus.$emit('signup.vendor.done', 'mindbody');
    },
    checkConnection() {
      this.loading = true;
      api
        .checkMindbodyConnection()
        .then(() => {
          this.loading = false;
          this.$nextTick(() => {
            EventBus.$emit('signup.vendor.done', 'mindbody');
          });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({
            type: 'error',
            message: err,
          });
        });
    },
    launchMB() {
      this.loading = true;

      const payload = {
        site_id: this.mindbody.siteId,
      };
      api
        .activateMindbodySite(payload)
        .then((response) => {
          const newTab = window.open('about:blank', 'newtab');
          newTab.document.body.append('Loading... Please wait...');
          newTab.location = response.url;
          newTab.focus();
          this.connected = true;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({
            type: 'error',
            message: err,
          });
        });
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
