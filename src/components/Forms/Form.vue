<template>
  <div v-if="form" class="form-wrapper">
    <div class="form-container">
      <div class="header-container">
        <div class="left-content">
          <router-link
            data-test-back-link
            :to="`/apps/${formType}s`"
            class="go-back"
          >
            <ApolloIcon icon="chevron-left" :size="16" />
            Go Back
          </router-link>
          <div class="name-cont">
            <div
              data-test-name-container
              @mouseover="hover_edit = true"
              @mouseleave="hover_edit = false"
              class="nameContain"
            >
              <span
                data-test-name-input
                autocomplete="off"
                :class="{ 'edit-border': show_edit }"
                style="cursor: default"
                :contenteditable="show_edit"
                ref="formName"
                >{{ form.name }}</span
              >
              <span @click.prevent="show_edit = true">
                <ApolloIcon
                  icon="pen-2"
                  data-test-edit-icon
                  v-if="hover_edit && !show_edit && !form.deleted_at"
                />
              </span>
            </div>
            <button
              v-if="show_edit === true"
              type="button"
              class="xpl-button xpl-button--secondary name-save"
              @click="editName"
            >
              Save
            </button>
            <template v-if="form.parent_form_id">
              <span
                class="form-access-indicator"
                v-if="form.access === 'READ_ONLY'"
              >
                HQ {{ formType }} - View Only</span
              >
              <span class="form-access-indicator" v-else
                >HQ {{ formType }}</span
              >
            </template>
          </div>
          <span data-test-merge-tag v-if="formMergeTag" class="merge-tag-name">
            {{ formMergeTag }}
            <div
              class="copy"
              v-if="!store.getters.isHQ"
              @click="copyMergeTagToClipboard"
            >
              <ApolloIcon icon="duplicate" />
            </div>
          </span>
        </div>
        <div class="actions">
          <ApolloButton
            v-if="
              form.parent_form_uuid &&
              form.parent_account_id &&
              (store.state.user.is_hq_admin || store.getters.isBrandBotAdmin)
            "
            @click="goBackToHqForm"
            data-test-back-to-hq-form-button
            variant="secondary"
            size="md"
          >
            Go to HQ {{ formType }}
          </ApolloButton>
          <ApolloTooltip
            v-if="form.published && isHostedBlockedForHqMt"
            :text="hostedBlockedTooltip"
            position="bottom-middle"
            data-test-view-hosted-form-tooltip
          >
            <ApolloButton
              data-test-view-hosted-form-button
              variant="secondary"
              style="text-transform: capitalize"
              :disabled="true"
            >
              View Hosted {{ formType }}
            </ApolloButton>
          </ApolloTooltip>
          <ApolloButton
            data-test-view-hosted-form-button
            variant="secondary"
            style="text-transform: capitalize"
            @click.stop="openHostedForm"
            v-else-if="form.published"
            >View Hosted {{ formType }}</ApolloButton
          >
          <ApolloPopover
            position="top-left"
            display="arrow"
            :disabled="isLocked || !hasOptions"
          >
            <template #trigger>
              <span>
                <ApolloButton
                  data-test-options-button
                  variant="secondary"
                  class="options-dropdown-button"
                  :disabled="!hasOptions"
                >
                  Options <ApolloIcon icon="chevron-down" />
                </ApolloButton>
              </span>
            </template>
            <div class="bb-button-dropdown-content">
              <ApolloDropdownOption
                data-test-unpublish-form-dropdown-item
                :onClick="() => handleCommand('unpublish')"
                v-if="form.published"
                >Unpublish</ApolloDropdownOption
              >
              <ApolloDropdownOption
                data-test-delete-form-dropdown-item
                :onClick="() => handleCommand('archive')"
                v-if="canArchive"
              >
                <span class="text-danger">Archive</span>
              </ApolloDropdownOption>
              <ApolloDropdownOption
                data-test-delete-form-dropdown-item
                :onClick="() => handleCommand('unarchive')"
                v-else-if="canUnarchive"
              >
                <span class="text-danger">Unarchive</span>
              </ApolloDropdownOption>
              <ApolloDropdownOption
                data-test-delete-form-dropdown-item
                :onClick="() => handleCommand('delete')"
                v-else-if="canDelete"
              >
                <span class="text-danger">Delete</span>
              </ApolloDropdownOption>
            </div>
          </ApolloPopover>
          <ApolloButton
            variant="primary"
            data-test-publish-button
            @click.stop="askPublishForm"
            :disabled="isLocked || form.deleted_at"
            v-if="!form.published"
            >{{ form.published ? 'Re-publish' : 'Publish' }}</ApolloButton
          >
        </div>
      </div>
      <div
        v-loading="loading"
        class="bb-container main-container"
        :class="{ 'merge-tag-shown': formMergeTag }"
      >
        <aside class="bb-aside" style="width: 20%">
          <div class="sidebar">
            <div class="links">
              <div
                v-for="(value, key) in filteredTabs"
                :key="key"
                :data-testid="`${value.toLowerCase()}`"
                :class="['link', activeTab === value ? 'active' : '']"
                @click="toggleTab(key)"
              >
                {{ value }}
              </div>

              <div
                data-test-hq-sync-tab
                v-if="store.getters.isHQ"
                :class="[
                  'link',
                  activeTab === tabs.HQ_SYNC_MANAGER ? 'active' : '',
                ]"
                @click="
                  toggleTab(
                    Object.keys(tabs).find(
                      (key) => tabs[key] === tabs.HQ_SYNC_MANAGER
                    )
                  )
                "
              >
                {{ tabs.HQ_SYNC_MANAGER }}
              </div>
            </div>
          </div>
        </aside>
        <main class="bb-main" id="main-form-container">
          <slot
            :form="form"
            :activeTab="activeTab"
            :utmFields="utmFields"
          ></slot>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  getCurrentInstance,
  onBeforeMount,
  onMounted,
  computed,
  onBeforeUnmount,
} from 'vue';
import store from '@/store';
import EventBus from '@/event-bus';
import {
  getForm,
  deleteForm,
  updateForm,
  publishForm,
  unpublishForm,
  archiveForm,
  unarchiveForm,
} from '@/api';
import { switchMembership } from '@/api';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import FormTabsEnum from './FormTabs.enum';
import WaiverTabsEnum from '../Waivers/WaiverTabs.enum';
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import ApolloTooltip from '../lib/ApolloTooltip.vue';
import { HOSTED_WAIVER_SYNC_STATUS_EVENT } from '@/utils/hostedWaiverSyncStatus';
import { canArchiveForm, canDeleteForm } from '@/utils/archivePermissions';

const props = defineProps(['uuid', 'isWaiver']);
const formType = props.isWaiver ? 'waiver' : 'form';
const tabs = props.isWaiver ? WaiverTabsEnum : FormTabsEnum;
const hover_edit = ref(false);
const show_edit = ref(false);
const formName = ref();

const loading = ref(false);
const { proxy: app } = getCurrentInstance();
const form = ref();
const isLocked = computed(() => form.value?.access === 'READ_ONLY');

const isHostedBlockedForHqMt = computed(() => {
  if (!props.isWaiver) {
    return false;
  }

  if (!store.getters.featureFlags.enableHomeLocationsSelector) {
    return false;
  }

  if (!form.value?.published) {
    return false;
  }

  const isHqParent = store.getters.isHQ && !form.value.parent_form_id;
  const isMtSyncOn =
    store.getters.currentUserActiveVendor === 'marianatek' &&
    form.value.settings?.sync?.active;

  return isHqParent && isMtSyncOn && form.value.has_synced_children === false;
});

const hostedBlockedTooltip =
  'This waiver needs to have at least one synced child account.';

const canArchive = computed(
  () => !form.value?.deleted_at && canArchiveForm(store, form.value)
);

const canUnarchive = computed(
  () => Boolean(form.value?.deleted_at) && canArchiveForm(store, form.value)
);

const canDelete = computed(() => canDeleteForm(store, form.value));

const hasOptions = computed(
  () =>
    Boolean(form.value?.published) ||
    canArchive.value ||
    canUnarchive.value ||
    canDelete.value
);

const utmFields = ref({
  medium: '',
  source: '',
  campaign: '',
});

const filteredTabs = computed(() => {
  const entries = Object.entries(tabs).filter(
    ([, value]) => value !== tabs.HQ_SYNC_MANAGER
  );

  if (props.isWaiver && !store.getters.featureFlags.enableWaiverEmbed) {
    return Object.fromEntries(
      entries.filter(([, value]) => value !== tabs.EMBED)
    );
  }

  return Object.fromEntries(entries);
});
const { tab } = app.$route.query;
const activeTab = ref(tab ? tabs[tab.toUpperCase()] : tabs.CREATE);
if (!tab) {
  app.$router.replace({ query: { tab: 'create' } });
}

const toggleTab = (key) => {
  const selectedTab = tabs[key];
  if (activeTab.value !== selectedTab) {
    activeTab.value = selectedTab;
    app.$router.push({ query: { tab: key.toLowerCase() } });
    const el = document.getElementById('main-form-container');
    if (el) el.scrollTop = 0;
  }
};

const formMergeTag = computed(() => {
  let mergeTagName = null;
  if (form.value && store.getters.isHQ)
    mergeTagName = `Merge Tag: HQ - ${form.value.name}`;
  if (form.value?.settings?.merge_tag)
    mergeTagName = `Merge Tag: ${form.value.settings.merge_tag.label}`;
  return mergeTagName;
});

const goBackToHqForm = async () => {
  if (!form.value?.parent_form_uuid) return;

  const hqAccountId = form.value?.parent_account_id;
  if (!hqAccountId) {
    app.$message({ type: 'error', message: 'Unable to find HQ account' });
    return;
  }

  const redirectUrl = `/apps/${formType}s/${form.value?.parent_form_uuid}?tab=create`;

  const payload = {
    account_id: hqAccountId,
    redirect_url: redirectUrl,
  };

  try {
    const response = await switchMembership(payload);
    await store.dispatch('refreshUser');
    app.$message({ type: 'success', message: response });
    window.location.href = await buildAccountScopedHrefAfterSwitch(
      response.redirect_url || '/dashboard',
      { accountId: hqAccountId }
    );
  } catch (err) {
    app.$message({ type: 'error', message: err });
  }
};

const stringTokens = {
  PUBLISH_CONFIRM: `Are you sure you want to publish this ${formType}?`,
  UNPUBLISH_CONFIRM: `Are you sure you want to unpublish this ${formType}? Unpublishing a form does *not* stop your Embed Code from working.`,
  DELETE_CONFIRM: `This will permanently delete this ${formType}. Continue?`,
  ARCHIVE_CONFIRM: `${
    store.getters.isHQ
      ? `This will archive this ${formType} and all synced child ${formType}s, and these child ${formType}s will be unpublished. Continue?`
      : `Are you sure you want to archive this ${formType}?`
  }`,
  UNARCHIVE_CONFIRM: `${
    store.getters.isHQ
      ? `This will unarchive this ${formType} and all synced child ${formType}s,  and these child ${formType}s will be unpublished Continue?`
      : `Are you sure you want to unarchive this ${formType}?`
  }`,
};

const setUtmFields = (fields) => {
  const getUtmParam = (fieldName) => {
    const field = fields.find((field) => field.id === fieldName);
    return field?.options?.[0]?.url;
  };
  utmFields.value.campaign = getUtmParam('utm_campaign');
  utmFields.value.source = getUtmParam('utm_source');
  utmFields.value.medium = getUtmParam('utm_medium');
};
const fetchForm = async () => {
  loading.value = true;
  try {
    const { form: data } = await getForm(props.uuid);
    form.value = data;
    loading.value = false;
    setUtmFields(data.fields);
  } catch (error) {
    app.$message({ type: 'error', message: error });
  }
};

const handleHostedWaiverUnblock = () => {
  if (
    !store.getters.featureFlags.enableHomeLocationsSelector ||
    !form.value ||
    form.value.has_synced_children === true
  ) {
    return;
  }

  form.value.has_synced_children = true;
};

onBeforeMount(() => fetchForm());
onMounted(() => {
  EventBus.$on('form:refresh', fetchForm);
  EventBus.$on(HOSTED_WAIVER_SYNC_STATUS_EVENT, handleHostedWaiverUnblock);
});
onBeforeUnmount(() => {
  EventBus.$off('form:refresh', fetchForm);
  EventBus.$off(HOSTED_WAIVER_SYNC_STATUS_EVENT, handleHostedWaiverUnblock);
});

function openHostedForm() {
  if (isHostedBlockedForHqMt.value) {
    return;
  }
  let link = `${process.env.VUE_APP_FORMS_BASE_URL}/${form.value.settings.subdomain}/${formType}s/${form.value.settings.vanity}.html`;
  if (store.getters.enableUtmFormFieldsStatus)
    link += `?utm_source=${utmFields.value.source}&utm_medium=${utmFields.value.medium}&utm_campaign=${utmFields.value.campaign}`;
  return window.open(link);
}

function handleCommand(command) {
  if (command === 'delete') {
    app
      .$confirm(stringTokens.DELETE_CONFIRM, 'Warning', {
        confirmButtonText: 'Continue',
        cancelButtonText: 'Cancel',
        type: 'warning',
      })
      .then(delForm);
  }
  if (command === 'archive') {
    app
      .$confirm(stringTokens.ARCHIVE_CONFIRM, 'Warning', {
        confirmButtonText: 'Continue',
        cancelButtonText: 'Cancel',
        type: 'warning',
      })
      .then(archaveWaiver);
  }
  if (command === 'unarchive') {
    app
      .$confirm(stringTokens.UNARCHIVE_CONFIRM, 'Warning', {
        confirmButtonText: 'Continue',
        cancelButtonText: 'Cancel',
        type: 'warning',
      })
      .then(unarchaveWaiver);
  }
  if (command === 'unpublish') {
    app
      .$confirm(stringTokens.UNPUBLISH_CONFIRM, 'Warning', {
        confirmButtonText: 'Continue',
        cancelButtonText: 'Cancel',
        type: 'warning',
      })
      .then(unpublish);
  }
}

function editName() {
  if (!formName.value.textContent) return;
  const payload = {
    name: formName.value.textContent.trim(),
  };

  updateForm(form.value.id, payload)
    .then((response) => {
      app.$message({ type: 'success', message: response });
    })
    .catch((err) => {
      app.$message({ type: 'error', message: err });
    });
  show_edit.value = false;
}

function delForm() {
  loading.value = true;
  deleteForm(form.value.id)
    .then((response) => {
      app.$message({ type: 'success', message: response });
      app.$router.push(`/apps/${formType}s`);
      loading.value = false;
    })
    .catch((err) => {
      loading.value = false;
      app.$message({ type: 'error', message: err });
    });
}

function archaveWaiver() {
  loading.value = true;
  archiveForm(form.value.id)
    .then((response) => {
      app.$message({ type: 'success', message: response });
      app.$router.push(`/apps/${formType}s`);
      loading.value = false;
    })
    .catch((err) => {
      loading.value = false;
      app.$message({ type: 'error', message: err });
    });
}

function unarchaveWaiver() {
  loading.value = true;
  unarchiveForm(form.value.id)
    .then((response) => {
      app.$message({ type: 'success', message: response });
      app.$router.push(`/apps/${formType}s`);
      loading.value = false;
    })
    .catch((err) => {
      loading.value = false;
      app.$message({ type: 'error', message: err });
    });
}

function askPublishForm() {
  app.$confirm(stringTokens.PUBLISH_CONFIRM, 'Publish?').then(callPublishForm);
}

function copyMergeTagToClipboard() {
  let mergeTag;
  mergeTag = '[%' + form.value?.settings?.merge_tag?.identifier + '%]';

  navigator.clipboard
    .writeText(mergeTag)
    .then(() => {
      app.$message({ type: 'success', message: 'Copied!' });
    })
    .catch(() => {
      app.$message({ type: 'error', message: 'Failed to copy' });
    });
}

function callPublishForm() {
  const payload = {
    uuid: form.value.uuid,
  };

  loading.value = true;

  publishForm(payload)
    .then((response) => {
      app.$message({ type: 'success', message: response });
      loading.value = false;
      fetchForm();
    })
    .catch((err) => {
      loading.value = false;
      app.$message({ type: 'error', message: err });
    });
}
function unpublish() {
  const payload = {
    uuid: form.value.uuid,
  };

  loading.value = true;

  unpublishForm(payload)
    .then((response) => {
      app.$message({ type: 'success', message: response });
      loading.value = false;
      fetchForm();
    })
    .catch((err) => {
      loading.value = false;
      app.$message({ type: 'error', message: err });
    });
}
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
// xplor growth header has a height of 7.25rem
.form-wrapper {
  height: calc(100vh - 7.25rem);
  position: relative;
  overflow: hidden;
}

.form-container {
  height: 100%;
  overflow: scroll;
}

.main-container {
  position: relative;
  height: 100%;
  background-color: white;
  // default height of the header container (forms) is 5.5rem
  // so this is the offset we need to push down the actual content
  padding-top: 5.5rem;
}

// height of the forms header container becomes 7.2rem with merge tag
.main-container.merge-tag-shown {
  padding-top: 7.2rem;
}

.header-container {
  position: absolute;
  top: 0rem;
  z-index: 10;
  width: 100%;
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid var(--xpl-color-gray-400);
  padding: 0.75rem 1.25rem;
  background-color: white;
}

.left-content {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  justify-content: center;
}

.merge-tag-name {
  font-size: 0.75rem;
  line-height: 0.908rem;
  color: var(--xpl-color-gray-600);
  display: flex;
}

.bb-aside {
  padding: 1.25rem;
  overflow: visible;
}

.header-container input {
  text-align: left;
  border: none;
  outline: none;
  width: calc(100% / 3);
  font-size: 1.25rem;
  line-height: 1.4;
  color: #00152a;
}
.header-container .actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  height: fit-content;
}
.header-container .actions .btn:first-child {
  margin-right: 1rem;
}
.sidebar .links .link {
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.5;
  color: #00152a;
  margin-bottom: 1rem;
  padding: 4px 16px;
  cursor: pointer;
  transition: all 150ms ease-in-out;
  border-right: 3px solid transparent;
}
.sidebar .links .link.right {
  padding-left: 1.6rem;
}
.sidebar .links .link.disabled {
  cursor: initial;
}
.sidebar .links .link:hover:not(.disabled),
.sidebar .links .link.active {
  background-color: var(--xpl-color-secondary-bg-lm);
}
.bb-main {
  padding-bottom: 5rem;
  overflow: scroll;
}
.xpl-button {
  text-wrap: none;
}

.edit-border {
  outline: none !important;
  border-bottom: solid 1px #e1e2e8 !important;
  padding: 8px;
  overflow: hidden;
  font-style: normal;
  font-weight: 400;
  font-size: 16px;
  line-height: 28px;
  cursor: text !important;

  &:focus {
    border-bottom: 1px solid #6923f4 !important;
  }
}
.nameContain {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 1rem;
}
.name-save {
  margin-left: 10px;
  margin-right: 10px;
}
.name-cont {
  display: flex;
  flex-direction: row;
  align-items: center;
  font-weight: 600;
  font-size: 1.25rem;
  line-height: 1.75rem;
  gap: 1rem;
}

@media screen and (max-width: 1300px) {
  .xpl-button {
    min-width: 100px;
    padding: none;
  }
}

.form-access-indicator {
  font-size: 0.75rem;
  align-content: center;
  font-weight: 500;
  color: var(--xpl-color-gray-1000);
  background-color: var(--xpl-color-gray-400);
  padding: 0 0.5rem;
  border-radius: 10rem;
  line-height: 1.5;
  text-transform: capitalize;
}

:deep(.options-dropdown-button) button[data-test-options-button] {
  border: 1px solid #e1e2e8 !important;
  outline: none !important;
  box-shadow: none !important;
}

.copy {
  margin-left: 5px;
  cursor: pointer;
}

::v-deep .xpl-popover__content {
  padding: 0.5rem 0;
}
</style>
