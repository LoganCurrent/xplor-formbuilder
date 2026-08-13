<!--
 The component enables child accounts to independently (in case this is an HQ synced form,
 and has correct access rights, the child account can change the sync settings, irrespective
 of those offered as part of synced HQ form) manage the vendor
 sync settings for MT auto account creation. As such, this should only be shown to the child accounts.
 -->

<template>
  <div>
    <BbCard
      v-loading="integrationsLoading"
      data-test-mt-vendor-sync-integration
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

        <!-- when the use tries to turn on sync but there's not default home location set, we want to show this alert -->
        <CustomAlert
          v-if="syncActive && !defaultHomeLocationId"
          title="No home location is linked"
          type="error"
          show-icon
          data-test-home-location-alert
        >
          The account needs to be linked to at least one home location for
          vendor integration
        </CustomAlert>

        <BBFormItem v-if="syncActive" data-test-mt-credit-selection>
          <label>
            Do you want to add a credit to the contact’s account once they are
            created in MarianaTek ?
          </label>
          <div>
            <ApolloChoicelist
              v-model="addFreeCredit"
              data-test-free-credit-toggle
              name="addFreeCredit"
              :disabled="isDisabled"
              :choices="[
                { label: 'Yes, add a free credit', value: true },
                { label: 'No, just create a contact', value: false },
              ]"
            />
          </div>
        </BBFormItem>
        <BBFormItem v-if="addFreeCredit" data-test-mt-credit-options>
          <div>
            <label style="width: 100%" data-test-hq-dropdwon>
              Which credit would you like to add?
            </label>
            <ApolloSelect
              v-model="selectedCreditOption"
              filterable
              placeholder="Select"
              :loading="availableCreditOptionsLoading"
              :choices="creditOptionChoices"
              style="min-width: 190px"
            />
          </div>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            :loading="autoAccountCreationLoading"
            :disabled="shouldDisableSaveIntegration || form.deleted_at"
            @click="saveAutoAccountCreationSync()"
            data-test-auto-account-creation-save
            variant="primary"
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
        Redirection
      </div>
      <BBForm>
        <BBFormItem>
          <label data-test-redirect-label
            >Would you like to send customers to another page after they
            complete the form?</label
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
            <ApolloInput
              data-test-email-input
              v-model="redirect.url"
              placeholder="URL"
              :disabled="isDisabled"
            />
            <span
              >Redirect URL:
              <a
                v-if="resolvedRedirectUrl"
                :href="resolvedRedirectUrl"
                target="_blank"
                rel="noopener noreferrer"
                :disabled="isDisabled"
                >{{ resolvedRedirectUrl }}</a
              >
              <span v-else>No Value</span>
            </span>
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
          <ApolloToggle v-model="customMessageEnabled" />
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
            :disabled="
              (syncActive && redirect.active && !redirect.url) || isDisabled
            "
            @click.stop="saveRedirect"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance, computed, watch } from 'vue';
import store from '@/store';
import * as api from '@/api';
import EventBus from '@/event-bus';
import ApolloRadioGroup from '@/components/lib/ApolloRadioGroup.vue';

const props = defineProps(['form']);

const { proxy: app } = getCurrentInstance();

// credits
const addFreeCredit = ref(false);
const availableCreditOptions = ref([]);
const availableCreditOptionsLoading = ref(false);
const selectedCreditOption = ref(null);

// sync
const syncActive = ref(false);
const autoAccountCreationLoading = ref(false);

// integrations
const integrationsLoading = ref(false);
const availableIntegrations = ref([]);
const integration = ref({
  name: store.getters.currentUserActiveVendor,
  active: null,
  metadata: null,
});

const formFields = ref(props.form.fields);
const isLocked = props.form.access === 'READ_ONLY';
const defaultHomeLocationId = ref(null);

const isDisabled = computed(() => {
  return Boolean(props.form.deleted_at) || isLocked;
});

// state snapshot to control save button
const stateSnapshot = ref({
  shouldAddCredit: false,
  selectedCredit: null,
  syncActive: false,
});

const redirectLoading = ref(false);
const LEGACY_DEFAULT_MESSAGE = 'You have successfully completed your form!';
const redirect = ref({
  active: false,
  message: LEGACY_DEFAULT_MESSAGE,
  url: null,
});

const customMessageEnabled = ref(false);
const hasInitializedMessage = ref(false);
const messagesByCase = ref({});

const getMessageKey = () => {
  const creditIsOn = syncActive.value && addFreeCredit.value;
  const redirectIsOn = redirect.value.active;

  return `${redirectIsOn ? 1 : 0}-${creditIsOn ? 1 : 0}`;
};

const resolvedRedirectUrl = computed(() => {
  if (!redirect.value.url) return null;

  const currentAccount = store.getters.contextAccount;
  if (!currentAccount || !currentAccount.merge_tags) return redirect.value.url;

  let resolvedUrl = redirect.value.url;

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
});

/**
 * this is a snapshot of the existing state.
 * When any one of these are toggled i.e. user has changed their value,
 * we want to enable the save button, which otherwise stays disabled.
 */
const createStateSnapshot = async () => {
  stateSnapshot.value = {
    shouldAddCredit: addFreeCredit.value,
    selectedCredit: selectedCreditOption.value,
    syncActive: syncActive.value,
  };
};
async function refreshActiveIntegrations() {
  integrationsLoading.value = true;
  try {
    const response = await api.vendorIntegration.get(props.form.id);
    const activeIntegration = response?.[0] || null;
    integration.value.active = activeIntegration || null;
    if (activeIntegration) {
      const { attributes } = integration.value.active;
      defaultHomeLocationId.value = attributes.home_location;
      selectedCreditOption.value = attributes.credit_id || null;
      addFreeCredit.value = Boolean(attributes.credit_id || null);
    } else {
      addFreeCredit.value = false;
      selectedCreditOption.value = null;
    }
  } catch (err) {
    app.$message({ type: 'error', message: err });
  } finally {
    createStateSnapshot();
    integrationsLoading.value = false;
  }
}

async function getAvailableFreeCredits() {
  availableCreditOptionsLoading.value = true;
  const { credits } = await api.MTCredits({
    freeCredits: true,
    params: {
      location_id: defaultHomeLocationId.value,
    },
  });
  credits.forEach((credit) => (credit.id = Number(credit.id)));
  availableCreditOptions.value = credits;
  availableCreditOptionsLoading.value = false;
}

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

const creditOptionChoices = computed(() =>
  availableCreditOptions.value.map((credit) => ({
    label: credit.title,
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
    const currentKey = getMessageKey();

    if (!customMessageEnabled.value) {
      return defaultMessage.value;
    }
    const caseMessage = messagesByCase.value[currentKey];
    if (caseMessage) return caseMessage;

    return defaultMessage.value;
  },
  set(value) {
    if (!customMessageEnabled.value) return;

    const currentKey = getMessageKey();
    messagesByCase.value = {
      ...messagesByCase.value,
      [currentKey]: value,
    };
    redirect.value.message = value;
  },
});

const initializeRedirectMessage = () => {
  const currentDefaultMessage = defaultMessage.value;
  const storedRedirect = props.form.settings.redirect || {};
  const storedMessage = storedRedirect.message;

  const hasCustomMessage =
    storedMessage &&
    storedMessage !== currentDefaultMessage &&
    storedMessage !== LEGACY_DEFAULT_MESSAGE;

  if (hasCustomMessage) {
    const currentKey = getMessageKey();
    customMessageEnabled.value = true;
    messagesByCase.value = {
      [currentKey]: storedMessage,
    };
    redirect.value.message = storedMessage;
  } else {
    customMessageEnabled.value = false;
    messagesByCase.value = {};
    redirect.value.message = currentDefaultMessage;
  }
};

onMounted(() => {
  redirect.value = props.form.settings.redirect;
  getMergeTag();
});

onMounted(async () => {
  syncActive.value = props.form.settings.sync.active;
  const current_account = store.getters.contextAccount;
  const metadata = current_account?.metadata
    ? JSON.parse(current_account.metadata)
    : {};
  integration.value.metadata = metadata[integration.value.name];
  integrationsLoading.value = true;
  const asyncCalls = [
    api.vendorIntegration.getAvailableIntegrations().then((response) => {
      availableIntegrations.value = [
        response.find(
          ({ vendor }) => vendor.toLowerCase() === integration.value.name
        ),
      ];
    }),
    refreshActiveIntegrations().then(async () => {
      integrationsLoading.value = true;
      if (!defaultHomeLocationId.value) {
        const { locations } = await api.getMTLinkedLocations();
        if (locations.length) defaultHomeLocationId.value = locations[0].id;
      }
      if (!isDisabled.value) {
        await getAvailableFreeCredits();
      }
      integrationsLoading.value = false;
    }),
  ];

  await Promise.all(asyncCalls);
  initializeRedirectMessage();
  hasInitializedMessage.value = true;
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

const saveAutoAccountCreationSync = async () => {
  const formSettingsPayload = {
    settings: {
      sync: {
        vendor: 'marianatek',
        active: syncActive.value,
      },
    },
    fields: formFields.value,
  };

  try {
    autoAccountCreationLoading.value = true;
    const response = await api.updateForm(props.form.id, formSettingsPayload);
    await createMarianatekIntegration();
    app.$message({ type: 'success', message: response });
    await refreshActiveIntegrations();
    EventBus.$emit('form:refresh');
  } catch (err) {
    app.$message({ type: 'error', message: err });
  } finally {
    autoAccountCreationLoading.value = false;
  }
};

const createMarianatekIntegration = async () => {
  const integrationPayload = {
    webhook_id: availableIntegrations.value[0].id,
    form_id: props.form.id,
    attributes: {
      home_location: defaultHomeLocationId.value,
      mt_subdomain: integration.value.metadata.site,
      credit_id: addFreeCredit.value ? selectedCreditOption.value : undefined,
      credit_name: addFreeCredit.value
        ? availableCreditOptions.value.find(
            (credit) => credit.id === selectedCreditOption.value
          )?.title
        : undefined,
    },
  };

  if (syncActive.value) await api.vendorIntegration.create(integrationPayload);
  else if (integration.value.active) {
    await api.vendorIntegration.delete(integration.value.active.id);
  }
};

const shouldDisableSaveIntegration = computed(() => {
  // When the selected credit option is changed, re-enable the save button: selectedCreditOption
  // credit options are only shown when credit selection is enabled: addFreeCredit
  const prevState = stateSnapshot.value;
  if (syncActive.value === prevState.syncActive) {
    // the sync was already active
    if (prevState.syncActive) {
      // for integration to happen, the default home location id is always required
      if (!defaultHomeLocationId.value) return true;
      // if selected credit option is changed, re-enable the save button
      if (addFreeCredit.value) {
        if (
          selectedCreditOption.value &&
          selectedCreditOption.value !== prevState.selectedCredit
        )
          return false;
      }
      // if credit selection radio is changed, enable save button
      else if (addFreeCredit.value !== prevState.shouldAddCredit) return false;
    }
    return true;
  }
  return false; // enable
});

async function saveRedirect() {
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
      redirect.value.url =
        merge_tags.find((tag) => tag.identifier === 'class_schedule_url')
          ?.value || null;
    }
  }
}

watch(customMessageEnabled, (enabled) => {
  if (!hasInitializedMessage.value) return;

  if (!enabled) {
    redirect.value.message = defaultMessage.value;
  } else {
    const currentKey = getMessageKey();
    const caseMessage =
      messagesByCase.value[currentKey] || defaultMessage.value;
    redirect.value.message = caseMessage;
  }
});

watch([syncActive, addFreeCredit, () => redirect.value.active], () => {
  if (!hasInitializedMessage.value) return;

  const currentKey = getMessageKey();

  if (customMessageEnabled.value) {
    const caseMessage =
      messagesByCase.value[currentKey] || defaultMessage.value;
    redirect.value.message = caseMessage;
    return;
  }
  redirect.value.message = defaultMessage.value;
});
</script>

<style lang="scss" scoped>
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
