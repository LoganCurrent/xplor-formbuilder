<template>
  <div>
    <div
      data-test-header
      class="display-medium"
      style="margin-bottom: 2rem; text-transform: capitalize"
    >
      {{ this.type }} Advanced Options
    </div>
    <BbCard class="bb-card" v-loading="integrationsLoading">
      <div
        data-test-integration-header
        class="display-small"
        style="margin-bottom: 1rem"
      >
        Integration with Booking Software: Mindbody
      </div>
      <BBForm>
        <BBFormItem>
          <label data-test-integration-label
            >Do you want to create or update customers in your Booking
            Software?</label
          >
          <div>
            <ApolloChoicelist
              data-test-vendor-sync-toggle-radio
              v-model="sync.active"
              name="sync_active"
              :disabled="isFormDisabled"
              :choices="[
                { label: 'Yes, update or create them', value: true },
                {
                  label: `No, keep all information in ${$store.getters.brandName} only`,
                  value: false,
                },
              ]"
            />
          </div>
        </BBFormItem>
        <BBFormItem v-if="sync.active">
          <div class="options">
            <label data-test-sync-label
              >Which fields would you like to sync?</label
            >
            <div>
              <ApolloCheckbox
                data-test-sync-phone
                v-model="mboSyncFields.phone"
                label="Phone Number"
                :disabled="isFormDisabled"
              />
            </div>
            <div>
              <ApolloCheckbox
                data-test-sync-address
                v-model="mboSyncFields.address"
                label="Address"
                :disabled="isFormDisabled"
              />
            </div>
            <div>
              <ApolloCheckbox
                data-test-sync-emergency
                v-model="mboSyncFields.emg_contact"
                label="Emergency Contact"
                :disabled="isFormDisabled"
              />
            </div>
            <div>
              <ApolloCheckbox
                data-test-sync-referral
                v-model="mboSyncFields.referral_source"
                label="Referral Source"
                :disabled="isFormDisabled"
              />
            </div>
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            data-test-sync-save
            variant="primary"
            @click.stop="saveAutoAccountCreationSync"
            :loading="autoAccountCreationLoading"
            :disabled="isFormDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
    <BbCard class="bb-card" v-if="sync.active && $store.state.user.is_super">
      <div
        data-test-mindbody-header-admin
        class="display-small"
        style="margin-bottom: 1rem"
      >
        Required MINDBODY Fields
      </div>
      <p>
        <b data-test-required-mindbody-admin
          >This is only visible to {{ $store.getters.brandName }} Admin for
          now.</b
        >
      </p>
      <p>
        These fields are required in your MINDBODY setup when creating a
        profile. Please make sure they are also present on your {{ this.type }}.
      </p>
      <BrandbotTable :data="requiredMboFields" data-test-mindbody-table>
        <BrandbotTableColumn prop="name" label="Field" />
      </BrandbotTable>
    </BbCard>

    <BbCard class="bb-card" v-loading="redirectLoading">
      <div
        data-test-redirect-header
        class="display-small"
        style="margin-bottom: 1rem"
      >
        Redirection
      </div>
      <BBForm>
        <BBFormItem>
          <label data-test-redirect-label
            >Do you want to send a customer to another page after they complete
            the Form?</label
          >
          <div>
            <ApolloChoicelist
              data-test-redirect-radio
              v-model="redirect.active"
              name="redirect_active"
              :disabled="isFormDisabled"
              :choices="[
                { label: 'Yes, redirect them', value: true },
                { label: 'No, do not send them to another page', value: false },
              ]"
            />
          </div>
        </BBFormItem>
        <BBFormItem v-if="redirect.active">
          <div class="options">
            <label data-test-redirect-to-label>Redirect them to</label>
            <div>
              <ApolloSelect
                data-test-redirect-select
                v-model="redirect.type"
                placeholder="Redirect To"
                style="width: 100%"
                :disabled="isFormDisabled"
                :choices="redirectTypeChoices"
              />
            </div>
            <div v-if="redirect.type === 'url'">
              <label data-test-url-label>What is the URL of the webpage?</label>
              <ApolloInput
                data-test-redirect-url-input
                v-model="redirect.url"
                placeholder="URL"
                :disabled="isFormDisabled"
              />
            </div>
            <div style="margin-top: 2rem" v-if="redirect.type === 'pdf'">
              <div class="bb-row">
                <div class="bb-col" style="width: 50%">
                  <label data-test-pdf-upload-label
                    >Upload your PDF File below</label
                  >
                  <ApolloInputFile
                    data-test-pdf-upload
                    accept="application/pdf"
                    :http-request="uploadFile"
                    :disabled="isFormDisabled"
                  >
                    <ApolloButton size="sm" variant="primary"
                      >Upload</ApolloButton
                    >
                  </ApolloInputFile>
                </div>
                <div class="bb-col" style="width: 50%">
                  <label data-test-pdf-select-label
                    >Select an existing PDF</label
                  >
                  <ApolloSelect
                    data-test-pdf-select-input
                    v-model="redirect.url"
                    placeholder="PDF File"
                    style="width: 100%"
                    :disabled="isFormDisabled"
                    :choices="pdfChoices"
                  />
                </div>
              </div>
            </div>
          </div>
        </BBFormItem>
        <BBFormItem v-if="!redirect.active">
          <div class="options">
            <label data-test-message-label
              >What message would you like to show?</label
            >
            <ApolloInput
              data-test-message-input
              v-model="redirect.message"
              :placeholder="`You have successfully completed this ${this.type}!`"
              :disabled="isFormDisabled"
            />
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            data-test-redirect-save
            variant="primary"
            @click.stop="saveRedirect"
            :disabled="isFormDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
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
          <label data-test-notification-label
            >Send a notification to the email(s) below every time a contact
            fills out this {{ this.type }}</label
          >
          <ApolloInput
            data-test-notification-email-input
            v-model="notification.email"
            placeholder="Email"
            :disabled="isFormDisabled"
          />
          <div data-test-notification-email-sub-text class="small text-muted">
            Separate multiple emails using commas.
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            data-test-notification-save
            variant="primary"
            @click.stop="saveNotification"
            :disabled="isFormDisabled"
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
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import TaskOnSubmitCard from './AdvancedOptions/TaskOnSubmitCard.vue';

export default {
  components: { TaskOnSubmitCard },
  props: ['form', 'type'],
  data() {
    return {
      integrationsLoading: true,
      // active integration for the current form
      integration: {
        name: this.$store.getters.currentUserActiveVendor,
        active: null,
      },
      // available integrations for forms
      availableIntegrations: [],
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
        type: 'url',
      },
      saved_pdfs: [],
      sync: {
        active: true,
        fields: [],
        vendor: 'mindbody',
      },
      formFields: [],
      mboSyncFields: {
        first_name: false,
        last_name: false,
        phone: false,
        address: false,
        emg_contact: false,
        referral_source: false,
      },
      requiredMboFields: [],
      autoAccountCreationLoading: false,
      // supported integration for the current account
      supportedIntegration: {},
      isLocked: this.form.access === 'READ_ONLY',
    };
  },
  created() {
    this.onInit();
    const { redirect, sync, notification } = this.form.settings;
    const { fields } = this.form;
    this.sync = sync;
    this.redirect = redirect;
    this.notification = notification;
    this.formFields = fields.sort((one, two) => one.order - two.order);
    sync.fields.forEach((field) => (this.mboSyncFields[field] = true));
  },
  methods: {
    // since created() cannot be async, we have added custom onInit method

    // get available integrations for the current account
    async onInit() {
      this.fetchMBORequiredFields();
      api
        .getActiveIntegrations()
        .then(
          ({ integrations }) => (this.supportedIntegration = integrations[0])
        );

      // get available vendor integrations for the current form
      api.vendorIntegration.getAvailableIntegrations().then((response) => {
        this.availableIntegrations = [
          response.find(
            ({ vendor }) => vendor.toLowerCase() === this.integration.name
          ),
        ];
      });
      await this.refreshActiveIntegrations();
    },
    async refreshActiveIntegrations() {
      this.integrationsLoading = true;
      try {
        const [activeIntegration] = await api.vendorIntegration.get(
          this.form.id
        );
        this.integration.active = activeIntegration || null;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.integrationsLoading = false;
      }
    },
    async saveAutoAccountCreationSync() {
      const syncedFields = Object.entries(this.mboSyncFields)
        .filter(([, value]) => value)
        .map(([key]) => key);
      this.sync.fields = syncedFields;

      // mindbody integration payload
      const integrationPayload = {
        webhook_id: this.availableIntegrations[0].id,
        form_id: this.form.id,
        attributes: {
          site_id: this.supportedIntegration.identifier,
          fields: syncedFields,
        },
      };

      // mindbody fields which we need in the form, when the intergration is on
      let mindbodyFields = [
        'birthday',
        'emg_email',
        'emg_name',
        'emg_phone',
        'emg_relationship',
        'referral_source',
      ];
      this.formFields.forEach((field) => {
        if (mindbodyFields.includes(field.id)) field.include = this.sync.active;
      });

      // Xplor growth form config payload
      const formSettingsPayload = {
        settings: {
          sync: this.sync,
        },
        fields: this.formFields,
      };
      try {
        this.autoAccountCreationLoading = true;
        const response = await api.updateForm(
          this.form.id,
          formSettingsPayload
        );

        // toggle vendor integration
        if (this.sync.active)
          await api.vendorIntegration.create(integrationPayload);
        else if (this.integration.active) {
          await api.vendorIntegration.delete(this.integration.active.id);
        }
        this.$message({ type: 'success', message: response });
        await this.refreshActiveIntegrations();
        EventBus.$emit('form:refresh');
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.autoAccountCreationLoading = false;
      }
    },
    async saveRedirect() {
      const payload = {
        settings: {
          redirect: {
            active: this.redirect.active,
            url: this.redirect.url,
            message: this.redirect.message,
          },
        },
      };
      try {
        this.redirectLoading = true;
        const response = await api.updateForm(this.form.id, payload);
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.redirectLoading = false;
      }
    },
    async uploadFile(payload) {
      const formData = new FormData();
      formData.append('pdf_file', payload.file, payload.file.name);
      formData.append('type', 'pdf');
      try {
        const response = await api.uploadAssetImage(formData);
        this.$message({ type: 'success', message: response });
        this.redirect.url = response.url;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async saveNotification() {
      const payload = {
        settings: {
          notification: {
            active: this.notification.active,
            email: this.notification.email,
          },
        },
      };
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
    async fetchMBORequiredFields() {
      try {
        const { required_fields } = await api.getFormMBORequiredFields();
        this.requiredMboFields = required_fields;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchPDFs() {
      try {
        const response = await api.getSavedPdfs();
        this.saved_pdfs = response.pdfs;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
  },
  computed: {
    redirectTypeChoices() {
      return [
        { label: 'URL', value: 'url' },
        { label: 'PDF File', value: 'pdf' },
      ];
    },
    pdfChoices() {
      return this.saved_pdfs.map((item) => ({
        label: item.name,
        value: item.url,
      }));
    },
    isFormDisabled() {
      return this.isLocked || Boolean(this.form.deleted_at);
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
</style>
