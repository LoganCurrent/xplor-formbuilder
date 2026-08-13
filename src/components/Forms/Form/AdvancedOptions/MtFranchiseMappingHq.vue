<template>
  <div>
    <BbCard
      v-loading="franchiseMappingSyncLoading"
      data-test-mt-franchise-mapping-hq
    >
      <div
        data-test-auto-account-creation-header
        class="display-small"
        style="margin-bottom: 1rem"
      >
        MarianaTek Integration
      </div>
      <BBForm>
        <BBFormItem>
          <label data-test-mt-sync-label
            >Do you want to create an account in MarianaTek when a customer
            fills out this form?</label
          >
          <div>
            <ApolloChoicelist
              data-test-vendor-sync-toggle-radio
              v-model="syncActive"
              name="syncActive"
              :disabled="isDisabled"
              :choices="[
                { label: 'Yes, create a new Mariana Tek account', value: true },
                {
                  label: 'No, only create a contact in Xplor Growth',
                  value: false,
                },
              ]"
              @input="toggleMTVendorSync"
            />
          </div>
        </BBFormItem>

        <BBFormItem v-if="syncActive" data-test-mt-credit-selection>
          <label>
            Do you want to add a credit to the contact’s account once they are
            created in MarianaTek ?
          </label>
          <div>
            <ApolloChoicelist
              v-model="addFreeCredit"
              name="addFreeCredit"
              :disabled="isDisabled"
              :choices="[
                { label: 'Yes, add a free credit', value: true },
                { label: 'No, just create a contact', value: false },
              ]"
            />
          </div>
        </BBFormItem>
        <BBFormItem v-if="addFreeCredit" data-test-mt-franchise-mappings>
          <div>
            <label style="width: 100%" data-test-hq-dropdwon>
              Which mapped values would you like to add?
            </label>
            <ApolloSelect
              v-model="selectedCreditOption"
              filterable
              placeholder="Select"
              :loading="franchiseMappingOptionsLoading"
              :disabled="isDisabled"
              :choices="franchiseMappingChoices"
              style="min-width: 190px"
            />
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            @click="saveFranshiseMappingSync()"
            data-test-franchise-mapping-save
            variant="primary"
            :disabled="isDisabled"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
    <BbCard v-loading="redirectLoading">
      <div
        data-test-redirect-header
        class="display-small"
        style="margin-bottom: 1rem"
      >
        Success Messaging & Redirection
      </div>
      <BBForm>
        <BBFormItem>
          <label data-test-redirect-label
            >Would you like to redirect to another page after form
            completion?</label
          >
          <div v-if="$store.getters.featureFlags.customRedirectMessage">
            <ApolloRadioGroup
              :choices="redirectChoices"
              :model-value="redirect.active ? 'true' : 'false'"
              @input="redirect.active = $event === 'true'"
              name="redirect-radio-group"
              :disabled="isDisabled"
              data-test-redirect-radio-group
            />
          </div>
          <div v-else>
            <ApolloChoicelist
              data-test-redirect-radio
              v-model="redirect.active"
              name="redirect_active"
              :disabled="isDisabled"
              :choices="[
                { label: 'Yes, redirect them', value: true },
                { label: 'No, just show a success message', value: false },
              ]"
            />
          </div>
        </BBFormItem>

        <BBFormItem v-if="redirect.active">
          <CustomAlert
            v-if="!redirect.url"
            title="Class schedule URL is not configured!"
            type="warning"
            style="margin-bottom: 1rem"
            :closable="false"
            show-icon
          >
            Please consider setting a class schedule URL [%class_schedule_url%]
            at:
            <router-link to="/settings/merge_tags" data-test-merge-tag-link>
              Settings > Merge Tags > class_schedule_url
            </router-link>
          </CustomAlert>
          <div class="options">
            <label v-if="!redirect.url"
              >Or, you can enter the details manually. &nbsp;
            </label>

            <label data-test-message-label
              >Once form is submitted, the user will be redirected to:</label
            >
            <div class="url-input-container">
              <ApolloNumberOrMergeTagInput
                v-if="
                  $store.getters.featureFlags.enableMergeTagsInFormsAndWaivers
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
                :disabled="isDisabled"
                inputClass="white-bg-input"
                style="min-width: 190px"
              />
              <ApolloInput
                v-else
                data-test-email-input
                v-model="redirect.url"
                placeholder="URL"
                @input="validateUrl"
                :disabled="isDisabled"
              />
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
                $store.getters.featureFlags.enableMergeTagsInFormsAndWaivers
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
            <span
              >Already set?
              <a href="#" @click.prevent="getMergeTag">Click here</a> to add the
              merge tag.</span
            >
          </div>
        </BBFormItem>
        <BBFormItem
          v-if="
            !redirect.active &&
            !$store.getters.featureFlags.customRedirectMessage
          "
        >
          <div class="options">
            <label data-test-message-label
              >What message would you like to show?</label
            >
            <ApolloInput
              data-test-message-input
              v-model="redirect.message"
              placeholder="You have successfully completed this form!"
              :disabled="isDisabled"
            />
          </div>
        </BBFormItem>
        <div v-if="$store.getters.featureFlags.customRedirectMessage">
          <label data-test-redirect-label
            >Would you like to customize a success message after form
            completion?</label
          >
          <div class="small subtext subtext-info">
            All form submissions will use a default success message unless
            customized.
          </div>
          <ApolloToggle
            data-test-custom-message-toggle
            v-model="customMessageEnabled"
          />
        </div>
        <BBFormItem v-if="$store.getters.featureFlags.customRedirectMessage">
          <div class="options">
            <label data-test-message-label>Success message</label>
            <ApolloInput
              data-test-message-input
              v-model="displayedMessage"
              :disabled="!customMessageEnabled || isDisabled"
              :placeholder="defaultMessage"
            />
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            data-test-redirect-save
            variant="primary"
            :disabled="isRedirectSaveDisabled"
            @click.stop="saveRedirect"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>

<script setup>
import mappingTypes from '@/components/Settings/FranchiseHQDataSidebar.enum';
import { ref, onMounted, getCurrentInstance, computed, watch } from 'vue';
import * as api from '@/api';
import EventBus from '@/event-bus';
import store from '@/store';
import ApolloSelect from '@/components/lib/ApolloSelect.vue';
import ApolloRadioGroup from '@/components/lib/ApolloRadioGroup.vue';
import ApolloNumberOrMergeTagInput from '@/components/lib/ApolloNumberOrMergeTagInput.vue';
import redirectUrlValidation from '@/mixins/redirectUrlValidation';

const props = defineProps(['form']);

const { proxy: app } = getCurrentInstance();
const franchiseMappingOptions = ref([]);
const franchiseMappingOptionsLoading = ref(false);
const selectedCreditOption = ref(null);
const addFreeCredit = ref(false);
const syncActive = ref(false);
const franchiseMappingSyncLoading = ref(false);
const formFields = ref(props.form.fields);
const redirectLoading = ref(false);
const LEGACY_DEFAULT_MESSAGE = 'You have successfully completed your form!';

const redirect = ref({
  active: false,
  message: LEGACY_DEFAULT_MESSAGE,
  url: null,
});
const urlValidationError = ref('');
const mergeTagValidationError = ref('');
const customMessageEnabled = ref(false);
const editedCaseKey = ref(null);
const editedMessage = ref(null);
const redirectUrlError = ref('');

// Mixin validation
const mixinContext = {
  get redirectUrlError() {
    return redirectUrlError.value;
  },
  set redirectUrlError(value) {
    redirectUrlError.value = value;
  },
};
const validateRedirectUrlMixin =
  redirectUrlValidation.methods.validateRedirectUrl.bind(mixinContext);

const getMessageKey = () => {
  const creditIsOn = syncActive.value && addFreeCredit.value;
  const redirectIsOn = redirect.value.active;
  return `${redirectIsOn ? 1 : 0}-${creditIsOn ? 1 : 0}`;
};

const defaultMessage = computed(() => {
  const creditIsOn = syncActive.value && addFreeCredit.value;
  const redirectIsOn = redirect.value.active;

  if (!redirectIsOn && !creditIsOn) {
    return 'Your account has successfully been created. You can close this window.';
  }
  if (creditIsOn && !redirectIsOn) {
    return 'Your account has been created and your free credit is now available. You can close this window.';
  }
  if (!creditIsOn && redirectIsOn) {
    return 'Your account has successfully been created. Please wait while we redirect you to book your first class!';
  }
  if (creditIsOn && redirectIsOn) {
    return 'Your account has been created and your free credit is now available. Please wait while we redirect you to book your first class!';
  }

  return LEGACY_DEFAULT_MESSAGE;
});

const availableMergeTags = computed(() => {
  const currentAccount = store.getters.contextAccount;
  return currentAccount && currentAccount.merge_tags
    ? currentAccount.merge_tags
    : [];
});

const isDisabled = computed(() => {
  return Boolean(props.form.deleted_at);
});

const filteredMergeTags = computed(() => {
  return availableMergeTags.value.filter(
    (tag) =>
      tag?.franchise === 1 && (!tag?.value || tag?.value?.startsWith('http'))
  );
});

const getRedirectUrlError = computed(() => {
  validateRedirectUrlMixin(redirect.value.url, filteredMergeTags.value);
  return redirectUrlError.value;
});

const isRedirectSaveDisabled = computed(() => {
  const hasRedirectUrlError =
    store.getters.featureFlags.enableMergeTagsInFormsAndWaivers &&
    !!getRedirectUrlError?.value;

  return (
    (syncActive.value && redirect.value.active && !redirect.value.url) ||
    isDisabled.value ||
    hasRedirectUrlError
  );
});

const franchiseMappingChoices = computed(() =>
  franchiseMappingOptions.value.map((credit) => ({
    label: credit.name,
    value: credit.id,
  }))
);

const redirectChoices = computed(() => [
  {
    label: 'Yes, redirect them',
    value: 'true',
  },
  {
    label: 'No, just show a success message',
    value: 'false',
  },
]);

const displayedMessage = computed({
  get() {
    if (!customMessageEnabled.value) {
      return defaultMessage.value;
    }

    const currentKey = getMessageKey();
    if (currentKey === editedCaseKey.value && editedMessage.value) {
      return editedMessage.value;
    }

    return defaultMessage.value;
  },
  set(value) {
    if (!customMessageEnabled.value) return;

    const currentKey = getMessageKey();
    editedCaseKey.value = currentKey;
    editedMessage.value = value;
    redirect.value.message = value;
  },
});

const getAvailableFreeCredits = async () => {
  franchiseMappingOptionsLoading.value = true;
  const { parent_data } = await api.getVendorDataTypes(
    mappingTypes.FREE_CREDITS
  );

  franchiseMappingOptions.value = parent_data;
  franchiseMappingOptionsLoading.value = false;
};

onMounted(() => {
  getAvailableFreeCredits();
  const { sync } = props.form.settings;
  syncActive.value = sync.active;
  addFreeCredit.value = Boolean(sync.franchise_mapping_id);
  selectedCreditOption.value = sync.franchise_mapping_id;
  redirect.value = props.form.settings.redirect;

  const currentDefaultMessage = defaultMessage.value;
  const hasCustomMessage =
    redirect.value.message &&
    redirect.value.message !== currentDefaultMessage &&
    redirect.value.message !== LEGACY_DEFAULT_MESSAGE;

  if (hasCustomMessage) {
    customMessageEnabled.value = true;
    editedCaseKey.value = getMessageKey();
    editedMessage.value = redirect.value.message;
  } else {
    customMessageEnabled.value = false;
    redirect.value.message = currentDefaultMessage;
  }
  getMergeTag();
});

function toggleMTVendorSync(integrationActive) {
  // always set the home location to false, we don't want to include this field anymore
  findAndSetAdvancedSettings('home_location', {
    required: false,
    include: false,
  });
  // Set the terms and services with the right settings
  findAndSetAdvancedSettings('mt_terms_and_service', {
    include: integrationActive,
    required: integrationActive,
  });
  // Set the required standard fields to be included
  if (integrationActive) {
    ['first_name', 'last_name', 'phone'].forEach((field) =>
      findAndSetAdvancedSettings(field, { include: integrationActive })
    );
  }
  // Set the unrequired fields with the right settings
  ['birthday', 'mt_opt_in_email', 'mt_opt_in_sms'].forEach((field) =>
    findAndSetAdvancedSettings(field, {
      include: integrationActive,
      required: false,
    })
  );
  // enable bb opt in fields only when vendor integration is inactive
  ['opt_in_email', 'opt_in_sms'].forEach((field) =>
    findAndSetAdvancedSettings(field, {
      include: !integrationActive,
    })
  );
}

function findAndSetAdvancedSettings(fieldId, changes) {
  formFields.value = formFields.value.map((field) =>
    field.id === fieldId ? { ...field, ...changes } : field
  );
}

const saveFranshiseMappingSync = async () => {
  const formSettingsPayload = {
    settings: {
      sync: {
        vendor: 'marianatek',
        active: syncActive.value,
        franchise_mapping_id: addFreeCredit.value
          ? selectedCreditOption.value
          : null,
      },
    },
    fields: formFields.value,
  };

  try {
    franchiseMappingSyncLoading.value = true;
    const response = await api.updateForm(props.form.id, formSettingsPayload);
    app.$message({ type: 'success', message: response });
    EventBus.$emit('form:refresh');
  } catch (err) {
    app.$message({ type: 'error', message: err });
  } finally {
    franchiseMappingSyncLoading.value = false;
  }
};
async function saveRedirect() {
  if (!store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
    validateUrl();

    if (urlValidationError.value) {
      app.$message({
        type: 'error',
        message: 'Please fix the URL validation error before saving',
      });
      return;
    }

    if (
      mergeTagValidationError.value &&
      !mergeTagValidationError.value.startsWith('Warning:')
    ) {
      app.$message({
        type: 'error',
        message: 'Please fix the merge tag validation error before saving',
      });
      return;
    }
  }

  const payload = {
    settings: {
      redirect: {
        ...redirect.value,
      },
    },
  };

  try {
    redirectLoading.value = true;
    const response = await api.updateForm(props.form.id, payload);
    app.$message({ type: 'success', message: response });
  } catch (err) {
    app.$message({ type: 'error', message: err });
  } finally {
    redirectLoading.value = false;
  }
}
function getMergeTag() {
  const currentAccount = store.getters.contextAccount;
  if (currentAccount && currentAccount.merge_tags) {
    if (!redirect.value.url) {
      const { merge_tags } = currentAccount;
      let mergTag =
        merge_tags.find((tag) => tag.identifier === 'class_schedule_url')
          ?.identifier || null;
      if (mergTag) {
        redirect.value.url = `[%${mergTag}%]`;
      }
    }
  }
}

function validateUrl() {
  urlValidationError.value = '';
  mergeTagValidationError.value = '';

  if (!redirect.value.url) {
    return;
  }

  const mergeTagRegex = /\[%([^%]+)%\]/g;
  const mergeTags = redirect.value.url.match(mergeTagRegex);

  if (mergeTags) {
    const availableIdentifiers = filteredMergeTags.value.map(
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
      mergeTagValidationError.value = `Invalid merge tags: ${invalidTags.join(
        ', '
      )}. Please select a valid franchise merge tag.`;
      return;
    }

    const tagsWithoutValues = [];
    mergeTags.forEach((tag) => {
      const identifier = tag.replace(/\[%|%\]/g, '');
      const mergeTag = filteredMergeTags.value.find(
        (t) => t.identifier === identifier
      );
      if (mergeTag && !mergeTag.value) {
        tagsWithoutValues.push(tag);
      }
    });
  }

  if (!mergeTags) {
    try {
      new URL(redirect.value.url);
    } catch {
      urlValidationError.value = 'Please enter a valid URL';
    }
  }
}

function resolveMergeTags(url) {
  if (!url || !url.includes('[%')) {
    return url;
  }

  const mergeTagRegex = /\[%([^%]+)%\]/g;
  let resolvedUrl = url;
  let match;
  const unresolvedTags = [];

  while ((match = mergeTagRegex.exec(url)) !== null) {
    const identifier = match[1];
    const mergeTag = filteredMergeTags.value.find(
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
}

function getResolvedUrlPreview() {
  if (!redirect.value.url || !redirect.value.url.includes('[%')) {
    return redirect.value.url;
  }

  return resolveMergeTags(redirect.value.url);
}

watch(customMessageEnabled, (enabled) => {
  if (!enabled) {
    redirect.value.message = defaultMessage.value;
  } else {
    const currentKey = getMessageKey();
    if (currentKey === editedCaseKey.value && editedMessage.value) {
      redirect.value.message = editedMessage.value;
    } else {
      redirect.value.message = defaultMessage.value;
    }
  }
});

watch([syncActive, addFreeCredit, () => redirect.value.active], () => {
  const currentKey = getMessageKey();

  if (
    customMessageEnabled.value &&
    currentKey === editedCaseKey.value &&
    editedMessage.value
  ) {
    redirect.value.message = editedMessage.value;
    return;
  }

  redirect.value.message = defaultMessage.value;
});
</script>

<style lang="scss" scoped>
.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
  margin-top: 0.75rem;
}

.url-input-container {
  width: 100%;

  :deep(input) {
    color: rgba(48, 45, 59, 1);
  }
}

.url-validation-error,
.merge-tag-validation-error {
  color: #f56c6c;
  font-size: 12px;
  margin-top: 4px;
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

:deep(.xpl-checkbox-radio-container) {
  margin-bottom: 0.5rem;
}

:deep(.xpl-label) {
  font-weight: 400;
}

.subtext-info {
  margin-bottom: 1rem;
}
</style>
