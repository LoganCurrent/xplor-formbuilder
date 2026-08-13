<template>
  <div>
    <div class="display-medium" style="margin-bottom: 2rem">
      Marketing Tracking
    </div>
    <BbCard class="bb-card">
      <BBForm>
        <BBFormItem>
          <label>Facebook Pixel</label>
          <ApolloInput
            v-model.trim="settings.pixel.id"
            placeholder="Facebook Pixel ID"
            :disabled="isDisabled"
          />
          <div class="display-caption subdued">
            For more help, head to the
            <a
              href="https://developers.facebook.com/docs/facebook-pixel/implementation"
              target="_blank"
              >Facebook Pixel Implementation documentation</a
            >.
          </div>
        </BBFormItem>
        <BBFormItem>
          <label
            >What events would you like to track on your Landing Page?</label
          >
          <div>
            <ApolloCheckbox
              v-model="settings.pixel.pageview"
              label="PageView Event"
              :disabled="isDisabled"
            />
            <ApolloCheckbox
              v-model="settings.pixel.purchase"
              label="Purchase Event"
              :disabled="isDisabled"
            />
            <ApolloCheckbox
              v-model="settings.pixel.lead"
              label="Lead Event"
              :disabled="isDisabled"
            />
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click="saveTracking"
            :loading="isLoading"
            :disabled="isDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['checkoutflow'],
  data() {
    return {
      isLoading: false,
      settings: {
        pixel: {
          id: null,
          pageview: true,
          purchase: true,
          lead: true,
        },
        google: {
          id: null,
        },
      },
    };
  },
  created() {
    if (this.checkoutflow.settings) {
      this.settings = { ...this.settings, ...this.checkoutflow.settings };
    }
  },
  computed: {
    isViewOnly() {
      return this.checkoutflow.access === 'READ_ONLY' ? true : false;
    },
    isDisabled() {
      return this.isViewOnly || this.checkoutflow.deleted_at;
    },
  },
  methods: {
    saveTracking() {
      this.isLoading = true;
      const payload = {
        settings: {
          pixel: {
            id: this.settings.pixel.id,
            pageview: this.settings.pixel.pageview,
            purchase: this.settings.pixel.purchase,
            lead: this.settings.pixel.lead,
          },
          google: {
            id: this.settings.google.id,
          },
        },
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.isLoading = false;
          this.$message({ type: 'success', message: response });
          EventBus.$emit('checkoutflow.refresh');
        })
        .catch((err) => {
          this.isLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}
</style>
