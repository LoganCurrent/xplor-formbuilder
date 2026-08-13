<template>
  <div>
    <div data-test-header class="display-medium" style="margin-bottom: 2rem">
      Waiver Advanced Options: Mariana Tek
    </div>
    <BbCard class="bb-card">
      <div class="display-small" style="margin-bottom: 1rem">
        Link this waiver to a Mariana Tek Waiver
      </div>
      <BBForm v-loading="MTLoading">
        <BBFormItem>
          <label v-if="allowedAccessToWaiver"
            >Do you want to create a new waiver in Mariana Tek or link an
            existing one?</label
          >
          <label v-if="!allowedAccessToWaiver"
            >Do you want to link an existing one?</label
          >
          <div>
            <ApolloChoicelist
              link-waiver-to-mt-radio
              v-model="marianatek.waiver_type"
              name="marianatek_waiver_type"
              :disabled="isFormDisabled"
              :choices="waiverTypeChoices"
            />
          </div>
        </BBFormItem>

        <div class="options" v-if="marianatek.waiver_type === 'new'">
          <BBFormItem>
            <label>Name of this Waiver in Mariana Tek</label>
            <ApolloInput
              v-model="marianatek.name"
              placeholder="Waiver Name"
              :disabled="form.deleted_at"
            />
          </BBFormItem>
          <BBFormItem v-if="!$store.getters.isHQ">
            <label data-test-integration-label
              >Do you want to update contact fields when they fill out this
              waiver?</label
            >
            <div>
              <ApolloChoicelist
                data-test-vendor-sync-toggle-radio
                v-model="mtIntegration"
                name="mtIntegration"
                :disabled="isFormDisabled"
                :choices="[
                  { label: 'Yes, update them', value: true },
                  {
                    label: 'No, keep all information in Xplor Growth only',
                    value: false,
                  },
                ]"
              />
            </div>
          </BBFormItem>
          <!-- HQ Radio Buttons -->
          <WaiverMTRadioButtons
            v-if="
              $store.getters.isHQ &&
              $store.getters.featureFlags.hqWaiverMtUpdate
            "
            :form="form"
            :isLocked="isFormDisabled"
            :showRadioButtons="!!marianatek.waiver_type"
            @mt-integration-change="saveAutoAccountCreationSync"
          />
          <BBFormItem>
            <ApolloCheckbox
              v-model="marianatek.is_required"
              label="Make this waiver required"
              :disabled="form.deleted_at"
            />
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              @click="createWaiver"
              :loading="MTLoading"
              :disabled="!marianatek.name || form.deleted_at"
              >Create and Link</ApolloButton
            >
          </BBFormItem>
        </div>
        <div class="options" v-if="marianatek.waiver_type === 'existing'">
          <BBFormItem>
            <label>Name of this Waiver in Mariana Tek</label>
            <ApolloSelect
              v-model="marianatek.waiver_id"
              placeholder="Mariana Tek Waiver"
              style="width: 100%"
              :choices="waiverChoices"
            />
          </BBFormItem>
          <BBFormItem v-if="marianatek.waiver_type && !$store.getters.isHQ">
            <label data-test-integration-label
              >Do you want to update contact fields when they fill out this
              waiver?</label
            >
            <div>
              <ApolloChoicelist
                data-test-vendor-sync-toggle-radio
                :model-value="mtIntegration"
                name="mtIntegration"
                :disabled="isLocked"
                :choices="[
                  { label: 'Yes, update them', value: true },
                  {
                    label: 'No, keep all information in Xplor Growth only',
                    value: false,
                  },
                ]"
                @input="saveAutoAccountCreationSync"
              />
            </div>
          </BBFormItem>
          <!-- HQ Radio Buttons -->
          <WaiverMTRadioButtons
            v-if="
              $store.getters.isHQ &&
              $store.getters.featureFlags.hqWaiverMtUpdate
            "
            :form="form"
            :isLocked="isFormDisabled"
            :showRadioButtons="!!marianatek.waiver_type"
            @mt-integration-change="saveAutoAccountCreationSync"
          />
          <BBFormItem>
            <ApolloButton
              variant="primary"
              @click="linkWaiver"
              :loading="MTLoading"
              v-if="marianatek.waiver_id && !marianatek.linked"
              :disabled="!marianatek.waiver_id || form.deleted_at"
              >Link</ApolloButton
            >
            <ApolloButton
              variant="primary"
              @click="unlinkWaiver"
              :loading="MTLoading"
              v-if="marianatek.waiver_id && marianatek.linked"
              :disabled="!marianatek.waiver_id || form.deleted_at"
              >Unlink</ApolloButton
            >
          </BBFormItem>
        </div>
      </BBForm>
    </BbCard>

    <BbCard class="bb-card" v-loading="redirectLoading">
      <div class="display-small" style="margin-bottom: 1rem">Redirection</div>
      <BBForm>
        <BBFormItem>
          <label
            >Do you want to send a customer to another page after they complete
            the Waiver?</label
          >
          <div>
            <ApolloChoicelist
              v-model="redirect.active"
              name="redirect_active"
              :choices="[
                { label: 'Yes, redirect them', value: true },
                { label: 'No, do not send them to another page', value: false },
              ]"
            />
          </div>
        </BBFormItem>
        <BBFormItem v-if="redirect.active">
          <div class="options">
            <ApolloSelect
              :choices="redirectTypeChoices"
              v-model="redirect.type"
              label="Redirect them to"
              placeholder="Redirect To"
              style="min-width: 190px"
            />
            <div
              v-if="redirect.type === 'url'"
              :class="{
                'url-options':
                  $store.getters.featureFlags
                    .enableMergeTagsInFormsAndWaivers && $store.getters.isHQ,
              }"
            >
              <div class="url-input-container">
                <ApolloNumberOrMergeTagInput
                  v-if="
                    $store.getters.featureFlags
                      .enableMergeTagsInFormsAndWaivers && $store.getters.isHQ
                  "
                  data-test-merge-tag-select
                  :mergeTags="filteredMergeTags"
                  v-model="redirect.url"
                  type="string"
                  :exclusiveMergeTag="true"
                  label="What is the URL of the webpage?"
                  placeholder="Select merge tag or enter URL"
                  description="or type [% to insert merge tags"
                  :error="
                    getRedirectUrlError ||
                    mergeTagValidationError ||
                    urlValidationError
                  "
                  @clear="() => (redirect.url = '')"
                  :disabled="isFormDisabled"
                  inputClass="white-bg-input"
                  style="min-width: 190px"
                />
                <div
                  v-else-if="
                    $store.getters.featureFlags
                      .enableMergeTagsInFormsAndWaivers && !$store.getters.isHQ
                  "
                  class="url-redirect"
                >
                  <ApolloInput
                    data-test-email-input
                    v-model="redirect.url"
                    placeholder="URL"
                    label="What is the URL of the webpage?"
                    :disabled="isFormDisabled"
                  />
                  <span
                    >Redirect URL:
                    <a
                      v-if="resolvedRedirectUrl"
                      :href="resolvedRedirectUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      :disabled="isFormDisabled"
                      >{{ resolvedRedirectUrl }}</a
                    >
                    <span v-else>No Value</span>
                  </span>
                </div>
                <div v-else class="url-redirect">
                  <ApolloInput
                    data-test-email-input
                    v-model="redirect.url"
                    placeholder="URL"
                    @input="validateUrl"
                    label="What is the URL of the webpage?"
                    :disabled="isFormDisabled"
                  />
                </div>
              </div>
              <div v-if="urlValidationError" class="url-validation-error">
                {{ urlValidationError }}
              </div>
              <div
                v-if="mergeTagValidationError"
                class="merge-tag-validation-error"
              >
                {{ mergeTagValidationError }}
              </div>
              <div
                v-if="
                  redirect.url &&
                  redirect.url.includes('[%') &&
                  $store.getters.featureFlags
                    .enableMergeTagsInFormsAndWaivers &&
                  $store.getters.isHQ
                "
                class="url-preview"
              >
                <label>Preview (resolved URL):</label>
                <div class="resolved-url-preview">
                  <span v-if="getResolvedUrlPreview()">
                    <a
                      :href="getResolvedUrlPreview()"
                      target="_blank"
                      rel="noopener noreferrer"
                      >{{ getResolvedUrlPreview() }}</a
                    >
                  </span>
                  <span v-else class="unresolved-warning">
                    Merge tag has no value set. Please configure it in
                    <router-link to="/settings/merge_tags"
                      >Settings > Merge Tags</router-link
                    >
                  </span>
                </div>
              </div>
            </div>
            <div style="margin-top: 2rem" v-if="redirect.type === 'pdf'">
              <div class="bb-row">
                <div class="bb-col" style="width: 50%">
                  <label>Upload your PDF File below</label>
                  <ApolloInputFile
                    accept="application/pdf"
                    :http-request="uploadFile"
                  >
                    <ApolloButton size="sm" variant="primary"
                      >Upload</ApolloButton
                    >
                  </ApolloInputFile>
                </div>
                <div class="bb-col" style="width: 50%">
                  <ApolloSelect
                    :choices="pdfChoices"
                    v-model="redirect.url"
                    label="Select an existing PDF"
                    placeholder="PDF File"
                    style="width: 100%"
                  />
                </div>
              </div>
            </div>
          </div>
        </BBFormItem>
        <BBFormItem v-if="!redirect.active">
          <div class="options">
            <ApolloInput
              v-model="redirect.message"
              label="What message would you like to show?"
              placeholder="You have successfully completed this form!"
            />
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click="saveRedirect"
            :disabled="isRedirectSaveDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>

    <BbCard class="bb-card" v-loading="notificationLoading">
      <div class="display-small" style="margin-bottom: 1rem">Notifications</div>
      <BBForm>
        <BBFormItem>
          <label
            v-if="!$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers"
            >Send a notification to the email(s) below every time a contact
            fills out this waiver</label
          >
          <label v-else
            >Notify the following email(s) below everytime a contact fills the
            form</label
          >
          <div
            class="small text-muted subtext"
            v-if="$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers"
          >
            Enter multiple emails using commas
          </div>
          <ValidatedEmailInput
            v-if="$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers"
            :email="notification.email"
            @email-change="onEmailChange"
            @validation-change="onEmailValidationChange"
            ref="emailInput"
          />
          <ApolloInput
            v-else
            data-test-notification-email-input
            v-model="notification.email"
            placeholder="email1@domain.com, email2@domain.com"
          />
          <div
            class="small text-muted"
            v-if="!$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers"
          >
            Separate multiple emails using commas.
          </div>
          <MergeTagSelector
            v-if="$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers"
            :mergeTags="mergeTags"
            @merge-tags-change="onMergeTagsChange"
          />
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click.stop="saveNotification"
            :disabled="form.deleted_at"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import {
  updateForm,
  uploadAssetImage,
  getSavedPdfs,
  getMTWaivers,
  createMTWaiver,
  linkMTWaiver,
  unlinkMTWaiver,
  getActiveIntegrations,
  vendorIntegration,
  getMTLinkedLocations,
} from '@/api';
import EventBus from '@/event-bus';
import WaiverMTRadioButtons from './WaiverMTRadioButtons.vue';
import ApolloSelect from '@/components/lib/ApolloSelect.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ValidatedEmailInput from '@/components/lib/ValidatedEmailInput.vue';
import MergeTagSelector from '@/components/lib/MergeTagSelector.vue';
import ApolloNumberOrMergeTagInput from '@/components/lib/ApolloNumberOrMergeTagInput.vue';
import redirectUrlValidation from '@/mixins/redirectUrlValidation';

export default {
  components: {
    WaiverMTRadioButtons,
    ApolloSelect,
    ApolloInput,
    ApolloButton,
    ValidatedEmailInput,
    MergeTagSelector,
    ApolloNumberOrMergeTagInput,
  },
  props: ['form'],
  mixins: [redirectUrlValidation],
  data() {
    return {
      MTLoading: false,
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
      marianatek: {
        waiver_type: null,
        name: this.form.name,
        waiver_id: null,
        is_required: false,
        waivers: [],
        linked: false,
      },
      sync: {
        active: true,
      },
      autoEmail: false,
      isLocked: this.form.access === 'READ_ONLY',
      mtIntegration: null,
      integrationsLoading: false,
      availableIntegrations: [],
      integration: {
        name: this.$store.getters.currentUserActiveVendor,
        active: null,
      },
      autoAccountCreationLoading: false,
      supportedIntegration: {},
      formFields: [],
      defaultLocation: 0,
      urlValidationError: '',
      mergeTagValidationError: '',
      // Apollo component choices
      redirectTypeChoices: [
        { label: 'URL', value: 'url' },
        { label: 'PDF File', value: 'pdf' },
      ],
      mergeTags: [],
      hasEmailValidationError: false,
    };
  },
  created() {
    this.fetchPDFs();
    this.fetchMTWaivers();
    if (!this.form.deleted_at) {
      this.onInit();
    }

    this.loadRedirectData();
  },
  mounted() {
    EventBus.$on('form:refresh', this.loadRedirectData);
  },
  beforeUnmount() {
    EventBus.$off('form:refresh', this.loadRedirectData);
  },
  computed: {
    isFormDisabled() {
      return this.isLocked || this.form.deleted_at;
    },
    allowedAccessToWaiver() {
      if (this.$store.getters.contextAccount.is_child) {
        return false;
      }
      return true;
    },
    waiverTypeChoices() {
      const choices = [];
      if (this.allowedAccessToWaiver) {
        choices.push({ label: 'Create a new one', value: 'new' });
      }
      choices.push({ label: 'Link an existing one', value: 'existing' });
      return choices;
    },
    waiverChoices() {
      return this.marianatek.waivers.map((waiver) => ({
        label: `${waiver.name} (${waiver.is_required ? 'Required' : 'Not Required'})`,
        value: waiver.id,
      }));
    },
    availableMergeTags() {
      const currentAccount = this.$store.getters.contextAccount;
      return currentAccount && currentAccount.merge_tags
        ? currentAccount.merge_tags
        : [];
    },
    filteredMergeTags() {
      return this.availableMergeTags.filter(
        (tag) =>
          tag?.franchise === 1 &&
          (!tag?.value || tag?.value?.startsWith('http'))
      );
    },
    mergeTagChoices() {
      return this.filteredMergeTags.map((tag) => ({
        label: `[%${tag.identifier}%] - ${tag.value || 'No Value'}`,
        value: `[%${tag.identifier}%]`,
      }));
    },
    pdfChoices() {
      return this.saved_pdfs.map((pdf) => ({
        label: pdf.name,
        value: pdf.url,
      }));
    },
    getRedirectUrlError() {
      this.validateRedirectUrl(this.redirect.url, this.filteredMergeTags);
      return this.redirectUrlError;
    },
    isRedirectSaveDisabled() {
      const hasRedirectUrlError =
        this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers &&
        !!this.getRedirectUrlError;

      return this.isFormDisabled || hasRedirectUrlError;
    },
    resolvedRedirectUrl() {
      if (!this.redirect.url) return null;

      const currentAccount = this.$store.getters.contextAccount;
      if (!currentAccount || !currentAccount.merge_tags)
        return this.redirect.url;

      let resolvedUrl = this.redirect.url;

      const mergeTagPattern = /\[%([^%]+)%\]/g;
      const matches = resolvedUrl.match(mergeTagPattern);

      if (matches) {
        matches.forEach((match) => {
          const identifier = match.replace(/\[%|%\]/g, '');
          const mergeTag = currentAccount.merge_tags.find(
            (tag) => tag.identifier === identifier
          );

          if (mergeTag && mergeTag.value) {
            resolvedUrl = resolvedUrl.replace(match, mergeTag.value);
          } else {
            resolvedUrl = null;
          }
        });
      }

      return resolvedUrl;
    },
  },
  methods: {
    fetchMTWaivers() {
      getMTWaivers(this.form.uuid)
        .then((response) => {
          this.marianatek.waivers = response.waivers;
          this.marianatek.waiver_id = response.linked_waiver;

          if (response.linked_waiver) {
            this.marianatek.waiver_type = 'existing';
            this.marianatek.linked = true;
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPDFs() {
      getSavedPdfs()
        .then((response) => {
          this.saved_pdfs = response.pdfs;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    linkWaiver() {
      this.MTLoading = true;
      const payload = {
        form_uuid: this.form.uuid,
        waiver_id: this.marianatek.waiver_id,
      };
      linkMTWaiver(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.MTLoading = false;
          this.marianatek.linked = true;
          EventBus.$emit('form:refresh');
        })
        .catch((err) => {
          this.MTLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    unlinkWaiver() {
      this.MTLoading = true;
      const payload = {
        form_uuid: this.form.uuid,
        unlink: true,
      };
      unlinkMTWaiver(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.MTLoading = false;
          this.mtIntegration = false;
          if (!this.$store.getters.isHQ) this.saveAutoAccountCreationSync();
          this.marianatek.linked = false;
          this.marianatek.waiver_type = null;
          EventBus.$emit('form:refresh');
        })
        .catch((err) => {
          this.MTLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    createWaiver() {
      this.MTLoading = true;
      const payload = {
        form_uuid: this.form.uuid,
        name: this.marianatek.name,
        is_required: this.marianatek.is_required,
        type: this.marianatek.waiver_type,
      };
      createMTWaiver(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.marianatek.linked = true;
          this.MTLoading = false;
          EventBus.$emit('form:refresh');
        })
        .catch((err) => {
          this.MTLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    uploadFile(payload) {
      const formData = new FormData();
      formData.append('pdf_file', payload.file, payload.file.name);
      formData.append('type', 'pdf');

      uploadAssetImage(formData)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.redirect.url = response.url;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    validateUrl() {
      this.urlValidationError = '';
      this.mergeTagValidationError = '';

      if (!this.redirect.url) {
        return;
      }

      if (this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        const isTypingMergeTag =
          this.redirect.url.includes('[%') && !this.redirect.url.endsWith('%]');
        if (isTypingMergeTag) {
          return;
        }
      }

      const mergeTagRegex = /\[%([^%]+)%\]/g;
      const mergeTags = this.redirect.url.match(mergeTagRegex);

      if (mergeTags) {
        const availableIdentifiers = this.filteredMergeTags.map(
          (tag) => tag.identifier
        );
        const invalidTags = [];

        mergeTags.forEach((tag) => {
          const identifier = tag.replace(/\[%|%\]/g, '');
          if (!availableIdentifiers.includes(identifier)) {
            invalidTags.push(tag);
          }
        });

        if (invalidTags.length > 0) {
          this.mergeTagValidationError = `Invalid merge tags: ${invalidTags.join(
            ', '
          )}. Please select a valid franchise merge tag.`;
          return;
        }

        const tagsWithoutValues = [];
        mergeTags.forEach((tag) => {
          const identifier = tag.replace(/\[%|%\]/g, '');
          const mergeTag = this.filteredMergeTags.find(
            (t) => t.identifier === identifier
          );
          if (mergeTag && !mergeTag.value) {
            tagsWithoutValues.push(tag);
          }
        });
      }

      if (!mergeTags) {
        try {
          new URL(this.redirect.url);
        } catch {
          this.urlValidationError = 'Please enter a valid URL';
        }
      }
    },
    resolveMergeTags(url) {
      if (!url || !url.includes('[%')) {
        return url;
      }

      const mergeTagRegex = /\[%([^%]+)%\]/g;
      let resolvedUrl = url;
      let match;
      const unresolvedTags = [];

      while ((match = mergeTagRegex.exec(url)) !== null) {
        const identifier = match[1];
        const mergeTag = this.filteredMergeTags.find(
          (tag) => tag.identifier === identifier
        );

        if (mergeTag && mergeTag.value) {
          resolvedUrl = resolvedUrl.replace(match[0], mergeTag.value);
        } else {
          unresolvedTags.push(identifier);
        }
      }

      if (unresolvedTags.length > 0) {
        return null;
      }

      return resolvedUrl;
    },
    getResolvedUrlPreview() {
      if (!this.redirect.url || !this.redirect.url.includes('[%')) {
        return this.redirect.url;
      }

      return this.resolveMergeTags(this.redirect.url);
    },
    saveRedirect() {
      if (!this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        this.validateUrl();

        if (this.urlValidationError) {
          this.$message({
            type: 'error',
            message: 'Please fix the URL validation error before saving',
          });
          return;
        }

        if (
          this.mergeTagValidationError &&
          !this.mergeTagValidationError.startsWith('Warning:')
        ) {
          this.$message({
            type: 'error',
            message: 'Please fix the merge tag validation error before saving',
          });
          return;
        }
      } else {
        // Validate when feature flag is ON
        if (this.getRedirectUrlError) {
          this.$message({
            type: 'error',
            message: 'Please fix the URL validation error before saving',
          });
          return;
        }
      }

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

      updateForm(this.form.id, payload)
        .then((response) => {
          this.redirectLoading = false;
          this.$message({ type: 'success', message: response });
          EventBus.$emit('form:refresh');
        })
        .catch((err) => {
          this.redirectLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    onMergeTagsChange(newMergeTags) {
      this.mergeTags = newMergeTags;
    },
    onEmailChange(newEmail) {
      this.notification.email = newEmail;
    },
    onEmailValidationChange(validationData) {
      this.hasEmailValidationError = validationData.hasError;
    },
    saveNotification() {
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

      this.notificationLoading = true;
      const payload = {
        settings: {
          notification: {
            active: this.notification.active,
            email: this.notification.email,
          },
        },
      };

      if (this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        payload.settings.notification.mergeTags = this.mergeTags;
        payload.settings.notification.active = Boolean(
          this.notification.email || this.mergeTags?.length
        );
      }

      updateForm(this.form.id, payload)
        .then((response) => {
          this.notificationLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.notificationLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    async refreshActiveIntegrations() {
      this.MTLoading = true;
      try {
        const [activeIntegration] = await vendorIntegration.get(this.form.id);
        this.mtIntegration = activeIntegration ? true : false;
        this.integration.active = activeIntegration || null;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.MTLoading = false;
      }
    },
    async saveAutoAccountCreationSync(e) {
      this.mtIntegration = e;
      this.MTLoading = true;
      let mtFields = [
        'birthday',
        'emg_email',
        'emg_name',
        'emg_phone',
        'emg_relationship',
      ];
      this.formFields.forEach((field) => {
        if (mtFields.includes(field.id)) field.include = true;
      });

      if (!this.mtIntegration) {
        let mtFields = [
          'birthday',
          'emg_email',
          'emg_name',
          'emg_phone',
          'emg_relationship',
        ];
        this.formFields.forEach((field) => {
          if (mtFields.includes(field.id)) field.include = false;
        });
      }

      const integrationPayload = {
        webhook_id: this.availableIntegrations[0].id,
        form_id: this.form.id,
        attributes: {
          mt_subdomain: this.supportedIntegration.identifier,
          home_location: this.defaultLocation,
        },
      };

      // Xplor growth form config payload
      const formSettingsPayload = {
        settings: {
          sync: {
            ...(this.form.settings?.sync || {}),
            update_mt_user: this.mtIntegration,
          },
        },
        fields: this.formFields,
      };
      try {
        this.MTLoading = true;
        const response = await updateForm(this.form.id, formSettingsPayload);
        // toggle vendor integration

        if (this.mtIntegration)
          await vendorIntegration.create(integrationPayload);
        else if (this.integration.active) {
          await vendorIntegration.delete(this.integration.active.id);
        }
        this.$message({ type: 'success', message: response });
        await this.refreshActiveIntegrations();
        EventBus.$emit('form:refresh');
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.MTLoading = false;
      }
      this.MTLoading = false;
    },
    async onInit() {
      getMTLinkedLocations().then((res) => {
        this.defaultLocation = res.locations[0]?.id;
      });
      //this.defaultLocation = locations[0]?.id;

      getActiveIntegrations().then(
        ({ integrations }) => (this.supportedIntegration = integrations[0])
      );

      // get available vendor integrations for the current form
      vendorIntegration.getAvailableIntegrations().then((response) => {
        this.availableIntegrations = [
          response.find(
            ({ vendor }) => vendor.toLowerCase() === this.integration.name
          ),
        ];
      });
      await this.refreshActiveIntegrations();
    },
    loadRedirectData() {
      if (!this.form || !this.form.settings) {
        return;
      }

      const { redirect, sync, notification } = this.form.settings;
      const { fields } = this.form;

      if (sync) {
        this.sync = sync;
      }

      if (notification) {
        this.notification = notification;
      }

      if (redirect) {
        let newRedirect = { ...this.redirect, ...redirect };
        if (newRedirect.url && !redirect.type) {
          newRedirect = {
            ...newRedirect,
            type: newRedirect.url.endsWith('.pdf') ? 'pdf' : 'url',
          };
        }
        this.redirect = newRedirect;
      }

      if (this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        this.mergeTags = notification?.mergeTags || [];
      }

      if (fields) {
        this.formFields = fields;
      }
    },
  },
  watch: {
    'redirect.url'() {
      if (!this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        this.validateUrl();
      } else {
        this.urlValidationError = '';
        this.mergeTagValidationError = '';
      }
    },
    form: {
      handler(newForm) {
        if (newForm && newForm.settings && newForm.settings.redirect) {
          const { redirect } = newForm.settings;
          let newRedirect = { ...this.redirect, ...redirect };
          if (newRedirect.url && !redirect.type) {
            newRedirect = {
              ...newRedirect,
              type: newRedirect.url.endsWith('.pdf') ? 'pdf' : 'url',
            };
          }
          this.redirect = newRedirect;
        }
      },
      deep: true,
      immediate: false,
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}

.sub-text {
  color: var(--lightmode-Text-Subdued, #6a6d7d);
  font-size: 12px;
  font-weight: 500;
  line-height: var(--size-100, 16px);
}

.url-input-container {
  width: 100%;
}

.url-options {
  padding: 1.25rem;
  background-color: #f5f8fb;
  margin-top: 0.75rem;
}

.url-validation-error,
.merge-tag-validation-error {
  color: #f56c6c;
  font-size: 12px;
  margin-top: 4px;
}

.merge-tag-option {
  padding: 4px 0;
}

.merge-tag-option-label {
  font-weight: 600;
  color: #303133;
  margin-bottom: 2px;
}

.merge-tag-option-identifier {
  font-family: monospace;
  color: #409eff;
  font-size: 12px;
  margin-bottom: 2px;
}

.merge-tag-option-value {
  color: #606266;
  font-size: 11px;
  word-break: break-all;
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.url-preview {
  margin-top: 8px;
  padding: 8px;
  background-color: #f0f9ff;
  border: 1px solid #e1f5fe;
  border-radius: 4px;
}

.url-preview label {
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
  display: block;
}

.resolved-url-preview {
  font-size: 13px;
  word-break: break-all;
}

.resolved-url-preview a {
  color: #409eff;
  text-decoration: none;
}

.resolved-url-preview a:hover {
  text-decoration: underline;
}

.unresolved-warning {
  color: #e6a23c;
  font-style: italic;
}

.subtext {
  line-height: 15px;
}

.url-redirect {
  padding-top: 10px;
}
</style>
