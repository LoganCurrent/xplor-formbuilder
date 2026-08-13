<template>
  <div>
    <div data-test-header class="display-medium" style="margin-bottom: 2rem">
      Form Advanced Options
    </div>
    <div>
      <HqFranchiseMappingIntegration
        v-if="this.$store.getters.isHQ"
        :form="form"
      />
      <MtVendorSyncIntegration v-else :form="form" />

      <BbCard class="bb-card" v-loading="notificationLoading">
        <div
          data-test-notification-header
          class="display-small"
          style="margin-bottom: 1rem"
        >
          Notifications
        </div>
        <BBForm>
          <BBFormItem>
            <label
              data-test-notification-label
              v-if="
                !$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers
              "
              >Send a notification to the email(s) below every time a contact
              fills out this form</label
            >
            <label v-else
              >Notify the following email(s) below everytime a contact fills the
              form</label
            >
            <div
              class="small text-muted subtext"
              v-if="
                $store.getters.featureFlags.enableMergeTagsInFormsAndWaivers
              "
            >
              Enter multiple emails using commas
            </div>
            <ValidatedEmailInput
              v-if="
                $store.getters.featureFlags.enableMergeTagsInFormsAndWaivers
              "
              :email="notification.email"
              test-id="data-test-notification-email-input"
              @email-change="onEmailChange"
              @validation-change="onEmailValidationChange"
              ref="emailInput"
              :disabled="Boolean(form.deleted_at)"
            />
            <ApolloInput
              v-else
              data-test-notification-email-input
              v-model="notification.email"
              placeholder="Email"
              :disabled="Boolean(form.deleted_at)"
            />
            <div
              data-test-notification-email-sub-text
              class="small text-muted"
              v-if="
                !$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers
              "
            >
              Separate multiple emails using commas.
            </div>
            <MergeTagSelector
              v-if="
                $store.getters.featureFlags.enableMergeTagsInFormsAndWaivers
              "
              :disabled="form.deleted_at"
              :mergeTags="notification.mergeTags"
              @merge-tags-change="onMergeTagsChange"
            />
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              data-test-notification-save
              variant="primary"
              @click.stop="saveNotification"
              :disabled="form.deleted_at"
              >Save</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>
      <TaskOnSubmitCard
        v-if="$store.getters.featureFlags.formTaskOnSubmit"
        class="bb-card"
        :form="form"
      />
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import MergeTagSelector from '@/components/lib/MergeTagSelector.vue';
import ValidatedEmailInput from '@/components/lib/ValidatedEmailInput.vue';
import HqFranchiseMappingIntegration from './AdvancedOptions/MtFranchiseMappingHq.vue';
import MtVendorSyncIntegration from './AdvancedOptions/MtVendorSyncIntegration.vue';
import TaskOnSubmitCard from './AdvancedOptions/TaskOnSubmitCard.vue';

export default {
  components: {
    MtVendorSyncIntegration,
    HqFranchiseMappingIntegration,
    ApolloButton,
    ApolloInput,
    ValidatedEmailInput,
    MergeTagSelector,
    TaskOnSubmitCard,
  },
  props: ['form'],
  data() {
    return {
      notificationLoading: false,
      notification: {
        active: true,
        email: '',
      },
      redirectLoading: false,
      redirect: {
        active: false,
        message: 'You have successfully completed your form!',
        url: null,
      },
      hasEmailValidationError: false,
    };
  },
  created() {
    const { redirect, sync, notification } = this.form.settings;
    this.syncActive = sync.active;
    this.redirect = redirect;
    this.notification = notification;
  },
  methods: {
    onMergeTagsChange(newMergeTags) {
      this.notification.mergeTags = newMergeTags;
    },
    onEmailChange(newEmail) {
      this.notification.email = newEmail;
    },
    onEmailValidationChange(validationData) {
      this.hasEmailValidationError = validationData.hasError;
    },
    async saveNotification() {
      if (this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        const isValid = this.$refs.emailInput.validate();
        if (!isValid) {
          this.$message({
            type: 'error',
            message: 'Please fix email validation errors before saving',
          });
          return;
        }
      }
      let payload = {
        settings: {
          notification: {
            active: Boolean(this.notification.email),
            email: this.notification.email,
          },
        },
      };
      if (this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        payload.settings.notification.mergeTags = this.notification.mergeTags;
        payload.settings.notification.active = Boolean(
          this.notification.email || this.notification.mergeTags?.length
        );
      }

      try {
        this.notificationLoading = true;
        const response = await api.updateForm(this.form.id, payload);
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.notificationLoading = false;
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}

.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
  margin-top: 0.75rem;
}
.subtext {
  line-height: 15px;
}
</style>
