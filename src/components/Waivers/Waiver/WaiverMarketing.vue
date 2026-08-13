<template>
  <div>
    <div class="display-medium" style="margin-bottom: 2rem">
      Marketing Tracking
    </div>
    <BbCard v-loading="isLoading">
      <BBForm>
        <BBFormItem>
          <label>Facebook Pixel</label>
          <ApolloInput
            v-model.trim="settings.pixel.id"
            placeholder="Facebook Pixel ID"
            :disabled="form.deleted_at"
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
            >What events would you like to track on your Hosted Waiver?</label
          >
          <div>
            <ApolloCheckbox
              v-model="settings.pixel.pageview"
              label="PageView Event"
              :disabled="form.deleted_at"
            ></ApolloCheckbox>
            <ApolloCheckbox
              v-model="settings.pixel.lead"
              label="Lead Event"
              :disabled="form.deleted_at"
            ></ApolloCheckbox>
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click.stop="saveTracking"
            :disabled="form.deleted_at"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import { updateForm } from '@/api';

export default {
  props: ['form'],
  data() {
    return {
      isLoading: false,
      settings: {
        pixel: {
          id: null,
          pageview: true,
          lead: true,
        },
      },
    };
  },
  created() {
    const settings = this.form.settings;
    Object.keys(settings).forEach((k) => {
      if (k === 'pixel') {
        Object.keys(settings[k]).forEach((s) => {
          this.settings.pixel = {
            ...this.settings.pixel,
            [s]: settings[k][s],
          };
        });
      }
    });
  },
  methods: {
    saveTracking() {
      this.isLoading = true;
      const payload = {
        settings: {
          pixel: {
            id: this.settings.pixel.id,
            pageview: this.settings.pixel.pageview,
            lead: this.settings.pixel.lead,
          },
        },
      };

      updateForm(this.form.id, payload)
        .then((response) => {
          this.isLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.isLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped></style>
