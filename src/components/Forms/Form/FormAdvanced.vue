<template>
  <div>
    <div data-test-header class="display-medium" style="margin-bottom: 2rem">
      Form Advanced Options
    </div>
    <BbCard
      class="bb-card"
      v-loading="syncLoading"
      v-if="$store.getters.currentUserActiveVendor === 'mindbody'"
    >
      <div
        data-test-integration-header
        class="display-small"
        style="margin-bottom: 1rem"
      >
        Integration with Booking Software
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
                v-model="fields.phone"
                @change="syncFields"
                label="Phone Number"
                :disabled="isFormDisabled"
              />
            </div>
            <div>
              <ApolloCheckbox
                data-test-sync-address
                v-model="fields.address"
                @change="syncFields"
                label="Address"
                :disabled="isFormDisabled"
              />
            </div>
            <div v-if="$store.getters.currentUserActiveVendor === 'mindbody'">
              <ApolloCheckbox
                data-test-sync-emergency
                v-model="fields.emg_contact"
                @change="syncFields"
                label="Emergency Contact"
                :disabled="isFormDisabled"
              />
            </div>
            <div v-if="$store.getters.currentUserActiveVendor === 'mindbody'">
              <ApolloCheckbox
                data-test-sync-referral
                v-model="fields.referral_source"
                @change="syncFields"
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
            @click.stop="saveSync"
            :disabled="isFormDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
    <BbCard
      class="bb-card"
      v-if="
        sync.active &&
        $store.getters.currentUserActiveVendor === 'mindbody' &&
        $store.state.user.is_super
      "
    >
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
        profile. Please make sure they are also present on your Form.
      </p>

      <BrandbotTable :data="requiredFields" data-test-mindbody-table>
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
            <ApolloSelect
              data-test-redirect-select
              v-model="redirect.type"
              placeholder="Redirect To"
              style="width: 100%"
              :disabled="isFormDisabled"
              :choices="redirectTypeChoices"
            />
            <div v-if="redirect.type === 'url'">
              <label data-test-url-label>What is the URL of the webpage?</label>
              <ApolloInput
                data-test-url-input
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
              placeholder="You have successfully completed this form!"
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
            fills out this form</label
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
import { enviromentVariables } from '@/values/enviromentValues';
import { accountIds } from '@/values/accountIdValues'; // eslint-disable-line
import axios from 'axios';
import TaskOnSubmitCard from './AdvancedOptions/TaskOnSubmitCard.vue';

export default {
  components: { TaskOnSubmitCard },
  props: ['form'],
  data() {
    return {
      saved_pdfs: [],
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
      syncLoading: false,
      sync: {
        active: true,
        fields: [],
        home_location: {
          default: false,
          default_location_id: '',
        },
      },
      settings: {
        compedCreditActiveStatus: false,
        creditAction: {
          creditId: null,
          quantity: null,
          daysUntilExpiration: null,
          reason: null,
        },
      },
      fields: {
        first_name: false,
        last_name: false,
        phone: false,
        address: false,
        emg_contact: false,
        referral_source: false,
      },
      mariana_tek_advanced_settings_fields: null,
      requiredFields: [],
      autoAccountCreationLocations: [],
      autoAccountCreationLoading: false,
      linkedLocationsLoading: true,
      creditsLoading: true,
      autoAccountCreationCredits: [],
      fetchLinkedLocationsSuccessful: true,
      compedCreditDaysUntilExpiration: 1,
      isLocked: this.form.access === 'READ_ONLY',
    };
  },
  created() {
    const { fields } = this.form;
    this.mariana_tek_advanced_settings_fields = fields.sort(
      (one, two) => one.order - two.order
    );
    this.fetchPDFs();
    this.fetchVendorSpecificInfo();
    const settings = this.form.settings;
    Object.keys(settings).forEach((k) => {
      if (k === 'sync') {
        Object.keys(settings[k]).forEach((s) => {
          this.sync = { ...this.sync, [s]: settings[k][s] };
          if (s === 'fields') {
            settings[k][s].forEach((f) => {
              this.fields[f] = true;
            });
          }
        });
      }
      if (k === 'redirect') {
        Object.keys(settings[k]).forEach((s) => {
          this.redirect = { ...this.redirect, [s]: settings[k][s] };
        });
      }
      if (k === 'notification') {
        Object.keys(settings[k]).forEach((s) => {
          this.notification = { ...this.notification, [s]: settings[k][s] };
        });
      }
      if (k === 'creditAction') {
        Object.keys(settings[k]).forEach((s) => {
          this.settings.creditAction = {
            ...this.settings.creditAction,
            [s]: settings[k][s],
          };
          // check if settings were saved to expand the comped credit setting block
          if (settings[k][s] != null) {
            this.settings = {
              ...this.settings,
              compedCreditActiveStatus: true,
            };
          }
        });
      }
    });
    const saveCompedCreditSettings = !this.form.settings.creditAction;
    if (saveCompedCreditSettings) {
      this.compedCreditDaysUntilExpiration = 7;
    }
  },
  methods: {
    updateCompedCreditDaysUntilExpiration() {
      this.compedCreditDaysUntilExpiration = 1;
    },
    toggleMTVendorSync() {
      // Set the home location field with the right settings
      this.findAndSetAdvancedSettings('home_location', {
        required: this.sync.active,
        include: this.sync.active,
      });
      // Set the terms and services with the right settings
      this.findAndSetAdvancedSettings('mt_terms_and_service', {
        include: this.sync.active,
        required: this.sync.active,
      });
      // Set the required standard fields to be included
      if (this.sync.active) {
        this.findAndSetAdvancedSettings('first_name', {
          include: this.sync.active,
        });
        this.findAndSetAdvancedSettings('last_name', {
          include: this.sync.active,
        });
        this.findAndSetAdvancedSettings('phone', { include: this.sync.active });
      }
      // Set the unrequired fields with the right settings
      this.findAndSetAdvancedSettings('birthday', {
        include: this.sync.active,
      });
      this.findAndSetAdvancedSettings('mt_opt_in_email', {
        required: false,
        include: this.sync.active,
      });
      this.findAndSetAdvancedSettings('mt_opt_in_sms', {
        required: false,
        include: this.sync.active,
      });
      //  eslint-disable-next-line
      // Set homelocation field to not be included/required when a default location is chosen.(wont appear in form)
      if (this.sync.home_location.default && this.sync.active) {
        this.findAndSetAdvancedSettings('home_location', {
          required: false,
          include: false,
        });
      }
      // Set the sync settings to be saved to the db
      this.sync = {
        active: this.sync.active,
        home_location: {
          default: this.sync.home_location.default,
          default_location_id: this.sync.home_location.default_location_id,
          options: this.autoAccountCreationLocations,
        },
        vendor: this.$store.getters.currentUserActiveVendor,
      };
    },
    findAndSetAdvancedSettings(fieldId, changes) {
      let mergedChanges = { ...changes };
      if (fieldId === 'home_location') {
        const renameOptionLocationNameArray =
          this.autoAccountCreationLocations.map((item) => {
            //eslint-disable-line
            return { label: item.name, id: item.id };
          });
        mergedChanges = {
          ...mergedChanges,
          options: renameOptionLocationNameArray,
        };
      }
      this.mariana_tek_advanced_settings_fields =
        this.mariana_tek_advanced_settings_fields.map((field) =>
          field.id === fieldId ? { ...field, ...mergedChanges } : field
        );
    },
    async fetchVendorSpecificInfo() {
      if (this.$store.getters.currentUserActiveVendor === 'mindbody') {
        await this.fetchMBORequiredFields();
      }
      if (this.$store.getters.currentUserActiveVendor === 'marianatek') {
        await this.fetchLinkedLocations();
        await this.getMTCoreCredits();
      }
    },
    async fetchLinkedLocations() {
      try {
        const response = await api.getMTLinkedLocations();
        this.autoAccountCreationLocations = response.locations;
        this.linkedLocationsLoading = false;
      } catch {
        this.$message({ type: 'error', message: 'Failed to load locations.' });
        this.linkedLocationsLoading = false;
        this.fetchLinkedLocationsSuccessful = false;
      }
    },
    async getMTCoreCredits() {
      const enviroment =
        enviromentVariables.apiUrl === 'staging' ? 'staging-api' : 'api';
      try {
        const accountId = this.$store.getters.accountContextId;
        const response = await axios.get(
          `https://${enviroment}.brandbot.cloud/vendor/marianatek/accounts/${accountId}/credits/core`
        ); // eslint-disable-lin
        this.autoAccountCreationCredits = response.data.credits;
        this.creditsLoading = false;
      } catch {
        this.$message({ type: 'error', message: 'Failed to load credits.' });
        this.creditsLoading = false;
      }
    },
    async saveAutoAccountCreationSync() {
      this.autoAccountCreationLoading = true;
      const payload = {
        settings: {
          sync: this.sync,
          creditAction: {
            creditId: this.settings.creditAction.creditId,
            quantity: this.settings.creditAction.quantity,
            daysUntilExpiration: this.settings.creditAction.daysUntilExpiration,
            reason: this.settings.creditAction.reason,
          },
        },
        fields: this.mariana_tek_advanced_settings_fields,
      };
      try {
        const response = await api.updateForm(this.form.id, payload);
        this.autoAccountCreationLoading = false;
        this.$message({ type: 'success', message: response });
        EventBus.$emit('form:refresh');
      } catch (err) {
        this.autoAccountCreationLoading = false;
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchMBORequiredFields() {
      try {
        const response = await api.getFormMBORequiredFields();
        this.requiredFields = response.required_fields;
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
    syncFields() {
      this.sync = {
        ...this.sync,
        fields: Object.keys(this.fields).filter((k) => this.fields[k] === true),
      };
    },
    async saveSync() {
      this.syncLoading = true;
      const payload = {
        settings: {
          sync: {
            active: this.sync.active,
            fields: this.sync.fields,
            vendor: this.$store.getters.currentUserActiveVendor,
          },
        },
        fields: this.form.fields,
      };
      let vFields;
      if (this.$store.getters.currentUserActiveVendor === 'mindbody') {
        vFields = [
          'password',
          'birthday',
          'emg_email',
          'emg_name',
          'emg_phone',
          'emg_relationship',
          'referral_source',
        ];
      }
      payload.fields.forEach((f, k) => {
        if (vFields.indexOf(f.id) > -1) {
          payload.fields[k].include = this.sync.active;
        }
      });
      try {
        const response = await api.updateForm(this.form.id, payload);
        this.syncLoading = false;
        this.$message({ type: 'success', message: response });
        EventBus.$emit('form:refresh');
      } catch (err) {
        this.syncLoading = false;
        this.$message({ type: 'error', message: err });
      }
    },
    async saveRedirect() {
      this.redirectLoading = true;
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
        const response = await api.updateForm(this.form.id, payload);
        this.redirectLoading = false;
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.redirectLoading = false;
        this.$message({ type: 'error', message: err });
      }
    },
    async saveNotification() {
      this.notificationLoading = true;
      const payload = {
        settings: {
          notification: {
            active: this.notification.active,
            email: this.notification.email,
          },
        },
      };
      try {
        const response = await api.updateForm(this.form.id, payload);
        this.notificationLoading = false;
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.notificationLoading = false;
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
    disableSaveCompedCreditNotSet() {
      // Check the comped credit fields to validate if the settings are completely filled out
      const syncOnCompedCreditOn =
        this.sync.active && this.settings.compedCreditActiveStatus;
      const isCreditSelected = this.settings.creditAction.creditId === null;
      const isCreditExpirationSet =
        this.settings.creditAction.daysUntilExpiration === null;
      const isCreditReasonSet =
        this.settings.creditAction.reason === null ||
        this.settings.creditAction.reason === '';
      return (
        (isCreditSelected || isCreditExpirationSet || isCreditReasonSet) &&
        syncOnCompedCreditOn
      );
    },
    showMTAdvancedOptions() {
      // MT must be the active vendor of the URL-scoped context account so the
      // vendor gate matches the account id checked against the allowlist below
      // (BTQ2-149): reading the session vendor here while scoping the id to the
      // route account would mix two accounts in a multi-account tab.
      const contextVendor =
        this.$store.getters.contextAccount?.active_vendors?.[0];
      if (contextVendor !== 'marianatek') return false;
      // We check if the form is legacy from the absence of home_location field
      const isFormLegacyMT = this.form.fields.find(
        (field) => field.id === 'home_location'
      );
      // We only want to show advanced options for staging + taurfit in production for now.
      const isStaging = enviromentVariables.apiUrl === 'staging';
      // `accountContextId` is the route account id (a string) when multi-account
      // is on; coerce so it matches the numeric `testingAccounts` allowlist
      // under strict equality.
      const accountId = Number(this.$store.getters.accountContextId);
      const TAURFIT_ACCOUNT_ID_PROD =
        accountIds.testingAccounts.includes(accountId);
      return (isStaging || TAURFIT_ACCOUNT_ID_PROD) && isFormLegacyMT;
    },
    canSaveDefaultHomeLocationSetting() {
      // if the customer has MT contact sync turned on
      // and they have a default home location set,
      // let's make sure they are selecting a location before save.
      const isHomeLocationSet =
        this.sync.home_location.default &&
        !this.sync.home_location.default_location_id;
      return isHomeLocationSet && this.sync.active;
    },
    disableSaveMTSyncIntegration() {
      if (
        this.canSaveDefaultHomeLocationSetting ||
        this.disableSaveCompedCreditNotSet ||
        this.linkedLocationsLoading ||
        !this.fetchLinkedLocationsSuccessful
      ) {
        return true;
      }
      return false;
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
