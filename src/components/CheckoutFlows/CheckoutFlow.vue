<template>
  <div class="checkoutflow-wrapper" v-if="checkoutflow">
    <div class="bb-container checkoutflow-container">
      <div class="header-container">
        <div id="back-container">
          <router-link :to="'/apps/landing-pages'" class="go-back">
            <ApolloIcon icon="chevron-left" :size="16" />
            Go Back
          </router-link>
        </div>
        <header
          class="bb-header"
          v-if="checkoutflow.parent_checkoutflow_id || this.$store.getters.isHQ"
          style="align-items: baseline"
        >
          <div>
            <div class="name-container">
              <div
                data-test-name-container
                @mouseover="hover_edit = true"
                @mouseleave="hover_edit = false"
              >
                <span
                  data-test-name-input
                  autocomplete="off"
                  :class="{ 'edit-border': show_edit }"
                  style="cursor: default"
                  :contenteditable="show_edit"
                  ref="checkOutFlowName"
                  >{{ checkoutflow.name }}</span
                >
                <ApolloIcon
                  data-test-edit-icon
                  icon="pen-2"
                  class="edit-pencil-icon"
                  @click="show_edit = true"
                  v-if="hover_edit && !show_edit && !checkoutflow.deleted_at"
                />
              </div>
              <button
                data-test-save-name-button
                v-if="show_edit === true && !checkoutflow.deleted_at"
                type="button"
                class="xpl-button xpl-button--secondary name-save"
                @click="editName"
                :disabled="checkoutflow.deleted_at"
              >
                Save
              </button>
              <template v-if="checkoutflow.parent_checkoutflow_id">
                <span
                  class="access-indicator"
                  v-if="checkoutflow.access === 'READ_ONLY'"
                >
                  HQ Landing Page - View Only</span
                >
                <span class="access-indicator" v-else>HQ Landing Page </span>
              </template>
            </div>
            <div style="display: block">
              <span data-test-merge-tag class="merge-tag-name">
                {{ getMergeTag }}
                <div
                  class="copy"
                  v-if="!$store.getters.isHQ"
                  @click="copyMergeTagToClipboard"
                >
                  <ApolloIcon icon="duplicate" />
                </div>
              </span>
            </div>
          </div>
          <div class="actions">
            <div
              v-if="
                checkoutflow.parent_account_id &&
                checkoutflow.parent_checkoutflow_uuid &&
                ($store.state.user.is_hq_admin ||
                  $store.getters.isBrandBotAdmin)
              "
            >
              <ApolloButton @click="handleGoBack" variant="secondary" size="sm">
                Go to HQ Landing Page
              </ApolloButton>
            </div>
            <ApolloPopover position="top-left" display="arrow">
              <template #trigger>
                <span class="left-space right-space">
                  <ApolloButton variant="secondary" size="sm">
                    Settings
                    <ApolloIcon icon="chevron-down" />
                  </ApolloButton>
                </span>
              </template>
              <div class="bb-button-dropdown-content">
                <ApolloDropdownOption
                  :onClick="() => handleCommand('view')"
                  v-if="checkoutflow.published"
                >
                  View my Landing Page
                </ApolloDropdownOption>
                <ApolloDropdownOption
                  :onClick="() => handleCommand('publish')"
                  v-if="canPublishChildPage"
                  :disabled="isDisabled"
                  >Publish Page</ApolloDropdownOption
                >
                <ApolloDropdownOption
                  :onClick="() => handleCommand('republish')"
                  v-if="canRepublishChildPage"
                  :disabled="isDisabled"
                  >Republish Page</ApolloDropdownOption
                >
                <ApolloDropdownOption
                  :onClick="() => handleCommand('unpublish')"
                  v-if="canRepublishChildPage"
                  :disabled="isDisabled"
                  >Unpublish Page</ApolloDropdownOption
                >
                <ApolloDropdownOption
                  :onClick="() => handleCommand('delete')"
                  v-if="!checkoutflow.deleted_at"
                  :disabled="isViewOnly"
                  ><span
                    :class="[
                      { 'text-danger': !isViewOnly, 'text-normal': isViewOnly },
                    ]"
                    >{{
                      $store.getters.featureFlags.archiveLandingPage
                        ? 'Archive'
                        : 'Delete'
                    }}</span
                  ></ApolloDropdownOption
                >
                <ApolloDropdownOption
                  :onClick="() => handleCommand('unarchive')"
                  v-if="
                    checkoutflow.deleted_at &&
                    $store.getters.featureFlags.archiveLandingPage
                  "
                  :disabled="isViewOnly"
                  >Unarchive</ApolloDropdownOption
                >
              </div>
            </ApolloPopover>
          </div>
        </header>
        <header class="bb-header" v-else>
          <div class="name-cont">
            <div
              data-test-name-container
              @mouseover="hover_edit = true"
              @mouseleave="hover_edit = false"
            >
              <span
                data-test-name-input
                autocomplete="off"
                :class="{ 'edit-border': show_edit }"
                style="cursor: default; font-size: 20px"
                :contenteditable="show_edit"
                ref="checkOutFlowName"
                >{{ checkoutflow.name }}</span
              >
              <ApolloIcon
                data-test-edit-icon
                icon="pen-2"
                class="edit-pencil-icon"
                @click="show_edit = true"
                v-if="hover_edit && !show_edit && !checkoutflow.deleted_at"
              />
            </div>
            <button
              data-test-save-name-button
              v-if="show_edit === true && !checkoutflow.deleted_at"
              type="button"
              class="xpl-button xpl-button--secondary name-save"
              @click="editName"
              :disabled="checkoutflow.deleted_at"
            >
              Save
            </button>
          </div>
          <div class="actions">
            <div style="margin-right: 1rem" v-if="checkoutflow.published">
              <a
                class="display-caption"
                :href="
                  'https://' +
                  subdomain +
                  '.brandbot-checkout.com/' +
                  checkoutflow.settings.vanity +
                  '.html'
                "
                target="_blank"
                >View my Landing Page</a
              >
            </div>
            <ApolloPopover position="bottom-middle" display="arrow">
              <template #trigger>
                <span class="left-space right-space">
                  <ApolloButton variant="secondary" size="sm">
                    Options
                    <ApolloIcon icon="chevron-down" />
                  </ApolloButton>
                </span>
              </template>
              <div class="bb-button-dropdown-content">
                <ApolloDropdownOption
                  :onClick="() => handleCommand('unpublish')"
                  v-if="!$store.getters.isHQ && !checkoutflow.deleted_at"
                  :disabled="isDisabled"
                  >Unpublish Page
                </ApolloDropdownOption>
                <ApolloDropdownOption
                  :onClick="() => handleCommand('delete')"
                  v-if="!checkoutflow.deleted_at"
                  :disabled="isViewOnly"
                >
                  <span class="text-danger">{{
                    $store.getters.featureFlags.archiveLandingPage
                      ? 'Archive'
                      : 'Delete'
                  }}</span>
                </ApolloDropdownOption>
                <ApolloDropdownOption
                  :onClick="() => handleCommand('unarchive')"
                  v-if="
                    checkoutflow.deleted_at &&
                    $store.getters.featureFlags.archiveLandingPage
                  "
                  :disabled="isViewOnly"
                  >Unarchive</ApolloDropdownOption
                >
              </div>
            </ApolloPopover>
            <ApolloButton
              variant="primary"
              size="sm"
              @click.stop="publish"
              v-if="canPublishChildPage"
              :disabled="checkoutflow.deleted_at"
              >Publish Page</ApolloButton
            >
            <ApolloButton
              variant="primary"
              size="sm"
              @click.stop="publish"
              v-if="canRepublishChildPage"
              :disabled="checkoutflow.deleted_at"
              >Republish Page</ApolloButton
            >
          </div>
        </header>
      </div>

      <div class="bb-container main-content">
        <aside class="bb-aside">
          <div class="sidebar">
            <div class="links">
              <div
                :class="['link', tabs.settings ? 'active' : '']"
                @click="toggleTab('settings')"
              >
                Landing Page Settings
              </div>
              <div
                :class="['link', tabs.permissions ? 'active' : '']"
                @click="toggleTab('permissions')"
              >
                Permissions
              </div>
              <div
                :class="['link', tabs.design ? 'active' : '']"
                @click="toggleTab('design')"
              >
                Page Design
              </div>
              <div
                :class="['link', tabs.insights ? 'active' : '']"
                @click="toggleTab('insights')"
              >
                Insights
              </div>
              <div
                :class="['link', tabs.embed ? 'active' : '']"
                @click="toggleTab('embed')"
              >
                Marketing Tracking
              </div>
              <div
                :class="['link', tabs.fields ? 'active' : '']"
                @click="toggleTab('fields')"
              >
                Registration Fields Settings
              </div>
              <div
                v-if="$store.getters.isHQ"
                :class="['link', tabs.hqsync ? 'active' : '']"
                @click="toggleTab('hqsync')"
              >
                Access Management
              </div>
            </div>
          </div>
        </aside>
        <main class="bb-main" v-loading="loading">
          <div
            class="archived-wrapper"
            v-if="
              checkoutflow.deleted_at &&
              tabs.hqsync &&
              $store.getters.featureFlags.archiveLandingPage
            "
          >
            <h2>This landing page has been archived.</h2>
            <p>
              Archived on {{ $filters.humanDateTime(checkoutflow.deleted_at) }}
            </p>
          </div>
          <CheckoutSettings :checkoutflow="checkoutflow" v-if="tabs.settings" />
          <CheckoutPermissions
            :checkoutflow="checkoutflow"
            v-if="tabs.permissions"
          />
          <CheckoutTemplate :checkoutflow="checkoutflow" v-if="tabs.design" />
          <CheckoutInsights :checkoutflow="checkoutflow" v-if="tabs.insights" />
          <CheckoutEmbed :checkoutflow="checkoutflow" v-if="tabs.embed" />
          <CheckoutFields :checkoutflow="checkoutflow" v-if="tabs.fields" />
          <CheckoutFlowHqSyncManager
            :hqCheckoutFlow="checkoutflow"
            v-if="tabs.hqsync && !checkoutflow.deleted_at"
          />
        </main>
      </div>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import CheckoutSettings from './CheckoutSettings.vue';
import CheckoutPermissions from './CheckoutPermissions.vue';
import CheckoutTemplate from './CheckoutTemplate.vue';
import CheckoutInsights from './CheckoutInsights.vue';
import CheckoutEmbed from './CheckoutEmbed.vue';
import CheckoutFields from './CheckoutFields.vue';
import CheckoutFlowHqSyncManager from './CheckoutFlowHqSyncManager.vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import { switchMembership } from '@/api';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';

export default {
  props: ['uuid'],
  components: {
    CheckoutSettings,
    CheckoutPermissions,
    CheckoutTemplate,
    CheckoutInsights,
    CheckoutEmbed,
    CheckoutFields,
    CheckoutFlowHqSyncManager,
    ApolloIcon,
  },
  data() {
    return {
      subdomain: this.$store.getters.currentAccountSubdomain,
      loading: false,
      tabs: {
        settings: true,
        permissions: false,
        design: false,
        insights: false,
        embed: false,
        fields: false,
        hqsync: false,
      },
      options_dropdown: false,
      checkoutflow: null,
      hover_edit: false,
      show_edit: false,
    };
  },
  mounted() {
    EventBus.$on('checkoutflow.refresh', () => {
      this.fetchCheckoutFlow();
    });
  },
  created() {
    this.fetchCheckoutFlow();

    if (this.$route.query.tab) {
      for (const tab in this.tabs) {
        if (Object.prototype.hasOwnProperty.call(this.tabs, tab)) {
          this.tabs[tab] = false;
        }
      }
      this.tabs[this.$route.query.tab] = true;
    }
  },
  beforeUnmount() {
    EventBus.$off('checkoutflow.refresh');
  },
  computed: {
    getMergeTag() {
      let mergeTagName = null;
      if (this.checkoutflow) {
        if (this.$store.getters.isHQ)
          mergeTagName = `Merge Tag: HQ - ${this.checkoutflow.name}`;
        if (this.checkoutflow.merge_tag)
          mergeTagName = `Merge Tag: ${this.checkoutflow.merge_tag.label}`;
      }
      return mergeTagName;
    },
    isViewOnly() {
      return this.checkoutflow.access === 'READ_ONLY' ? true : false;
    },
    isDisabled() {
      return this.isViewOnly || this.checkoutflow.deleted_at;
    },
    canPublishChildPage() {
      return (
        !this.checkoutflow.published &&
        !this.$store.getters.isHQ &&
        !this.checkoutflow.deleted_at
      );
    },
    canRepublishChildPage() {
      return (
        this.checkoutflow.published &&
        !this.$store.getters.isHQ &&
        !this.checkoutflow.deleted_at
      );
    },
  },
  methods: {
    toggleTab(t) {
      if (
        t === 'design' &&
        !this.checkoutflow.settings.saleType &&
        !(
          this.checkoutflow.settings.pricing_option ||
          this.checkoutflow.settings.contract
        )
      ) {
        this.$message({
          type: 'error',
          message: 'Please complete the Settings section of your Landing Page.',
        });
        return;
      }
      // eslint-disable-next-line
      for (const tab in this.tabs) {
        // eslint-disable-next-line
        if (Object.prototype.hasOwnProperty.call(this.tabs, tab)) {
          this.tabs[tab] = false;
        }
      }

      this.tabs[t] = true;
      this.$router.push({ query: { tab: t } });
    },
    async fetchCheckoutFlow() {
      if (this.uuid) {
        const loading = this.$loading({
          lock: true,
          text: 'Loading',
          spinner: 'xpl-skeleton',
        });

        try {
          const response = await api.getCheckoutFlow(this.uuid);
          this.checkoutflow = response.checkoutflow;
          loading.close();
        } catch (err) {
          this.$message({ type: 'error', message: err });
          loading.close();
        }
      }
    },
    editName() {
      this.$refs.checkOutFlowName.innerHTML =
        this.$refs.checkOutFlowName.textContent.trim();
      this.checkoutflow.name = this.$refs.checkOutFlowName.textContent;
      const payload = {
        name: this.checkoutflow.name,
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
      this.show_edit = false;
    },
    handleCommand(command) {
      if (command === 'delete') {
        const archiveLandingPageEnabled =
          this.$store.getters.featureFlags.archiveLandingPage;
        const isHqPage =
          !this.checkoutflow.parent_checkoutflow_id && this.$store.getters.isHQ;

        let confirmMessage;
        if (archiveLandingPageEnabled) {
          if (isHqPage) {
            confirmMessage =
              'This will archive this Landing Page and all synced child landing pages, and these child pages will be unpublished. Continue?';
          } else {
            confirmMessage =
              'This will archive and unpublish this Landing Page. Continue?';
          }
        } else {
          confirmMessage =
            'This will permanently delete this Landing Page. Continue?';
        }

        this.$confirm(confirmMessage, 'Warning', {
          confirmButtonText: 'Continue',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }).then(() => {
          if (archiveLandingPageEnabled) {
            this.archiveFlow();
          } else {
            this.deleteFlow();
          }
        });
      }

      if (command === 'unpublish') {
        this.unpublish();
      }

      if (command === 'republish') {
        this.publish();
      }
      if (command === 'publish') {
        this.publish();
      }
      if (command === 'view') {
        let link =
          'https://' +
          this.subdomain +
          '.brandbot-checkout.com/' +
          this.checkoutflow.settings.vanity +
          '.html';
        window.open(link, '_blank');
      }
      if (command === 'unarchive') {
        const isHqPage =
          !this.checkoutflow.parent_checkoutflow_id && this.$store.getters.isHQ;
        let confirmMessage;
        if (isHqPage) {
          confirmMessage =
            'This will unarchive this Landing Page and all synced child landing pages, but the child pages will remain unpublished. Continue?';
        } else {
          confirmMessage = 'This will unarchive this Landing Page. Continue?';
        }
        this.$confirm(confirmMessage, 'Unarchive Landing Page', {
          confirmButtonText: 'Unarchive',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }).then(() => {
          this.unarchiveFlow();
        });
      }
    },
    unpublish() {
      this.$confirm(
        'Are you sure you want to unpublish this Landing Page?',
        'Warning',
        {
          confirmButtonText: 'Unpublish',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }
      ).then(() => {
        this.unpublishLandingPage();
      });
    },
    publish() {
      this.$confirm(
        'Are you sure you want to publish this Landing Page?',
        'Warning',
        {
          confirmButtonText: 'Publish',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }
      ).then(() => {
        this.publishLandingPage();
      });
    },
    publishLandingPage() {
      this.loading = true;
      const payload = {
        checkoutflow_id: this.checkoutflow.id,
      };
      api
        .publishCheckoutFlow(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.checkoutflow.published = true;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    unpublishLandingPage() {
      this.loading = true;
      const payload = {
        checkoutflow_id: this.checkoutflow.id,
      };
      api
        .unpublishCheckoutFlow(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.checkoutflow.published = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    deleteFlow() {
      api
        .deleteCheckoutFlow(this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.$router.push('/apps/landing-pages');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    archiveFlow() {
      api
        .archiveCheckoutFlow(this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.$router.push('/apps/landing-pages');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    unarchiveFlow() {
      api
        .unarchiveCheckoutFlow(this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.$router.push('/apps/landing-pages');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    copyMergeTagToClipboard() {
      let mergeTag;
      mergeTag = '[%' + this.checkoutflow?.merge_tag?.identifier + '%]';

      navigator.clipboard
        .writeText(mergeTag)
        .then(() => {
          this.$message({ type: 'success', message: 'Copied!' });
        })
        .catch(() => {
          this.$message({ type: 'error', message: 'Failed to copy' });
        });
    },
    async handleGoBack() {
      if (
        this.checkoutflow.parent_checkoutflow_id &&
        this.checkoutflow.parent_checkoutflow_uuid &&
        this.checkoutflow.parent_account_id
      ) {
        try {
          const payload = {
            account_id: this.checkoutflow.parent_account_id,
            redirect_url: `/apps/landing-pages/${this.checkoutflow.parent_checkoutflow_uuid}`,
          };

          const response = await switchMembership(payload);
          await this.$store.dispatch('refreshUser');
          this.$message({ type: 'success', message: response });

          window.location.href = await buildAccountScopedHrefAfterSwitch(
            response.redirect_url || '/apps/landing-pages',
            { accountId: this.checkoutflow.parent_account_id }
          );
        } catch (error) {
          this.$message({ type: 'error', message: error });
        }
      } else {
        this.$router.push('/apps/landing-pages');
      }
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
#back-container {
  padding: $space-tight $space-loose 0 $space-loose;
  background-color: white;
}

.checkoutflow-wrapper {
  max-height: calc(100vh - 7.25rem);
  position: relative;
  overflow: hidden;
  background-color: white;
}

.checkoutflow-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: white;
}

.bb-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #d9e7f0;
}

.bb-header input {
  text-align: left;
  border: none;
  outline: none;
  width: calc(100% / 3);
  font-size: 1.25rem;
  line-height: 1.4;
  color: #00152a;
}

.bb-header .actions {
  width: calc(100% / 3);
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;
}

.bb-header .actions .btn:first-child {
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
.sidebar .links .link:hover,
.sidebar .links .link.active {
  background-color: var(--xpl-color-secondary-bg-lm);
}

.sidebar .links .link.disabled {
  color: #617080;
  cursor: not-allowed;
}
.header-container {
  position: fixed;
  z-index: 10;
  width: 100%;
}
.main-content {
  flex: 1;
  display: flex;
  min-height: 0;
  padding-top: 90px;
  gap: 0;
  height: calc(100vh - 7.25rem);
  box-sizing: border-box;
  overflow: hidden;
}

.bb-aside {
  width: 20%;
  padding: 1.25rem;
  flex: 0 0 20%;
  align-self: flex-start;
  height: calc(100vh - 7.25rem - 90px);
  overflow: hidden;
  box-sizing: border-box;
}

.edit-border {
  outline: none !important;
  border-radius: 6px;
  border: solid 1px #e1e2e8 !important;
  padding: 8px;
  // margin-bottom: 0px;
  overflow: hidden;
  font-style: normal;
  font-weight: 400;
  font-size: 16px;
  line-height: 28px;
  cursor: text !important;

  &:focus {
    border: 1px solid #6923f4 !important;
  }
}
.edit-pencil-icon {
  cursor: pointer;
  margin-left: 6px;
  position: relative;
  bottom: 5px;
}
.name-save {
  margin-left: 10px;
  margin-right: 10px;
}
.name-cont {
  display: flex;
  flex-direction: row;
  align-items: center;
}
.name-container {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  font-weight: 600;
  font-size: 1.25rem;
  line-height: 1.75rem;
}
.access-indicator {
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
.merge-tag-name {
  font-size: 0.75rem;
  line-height: 0.908rem;
  color: var(--xpl-color-gray-600);
  display: flex;
}

.copy {
  margin-left: 5px;
  cursor: pointer;
}

.go-back-to-hq {
  color: #6923f4 !important;
  cursor: pointer;
  &:hover {
    text-decoration: underline !important;
  }
  font-size: 0.875rem;
  font-weight: normal;
}

.bb-main {
  flex: 1;
  min-height: 0;
  height: calc(100vh - 7.25rem - 90px);
  overflow-y: auto;
  overflow-x: hidden;
  padding-left: 1.25rem;
  padding-right: 1.25rem;
  padding-bottom: 1.25rem;
}

.archived-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 10%;
  width: 100%;
}

.right-space {
  margin-right: 1rem;
}

::v-deep .xpl-popover__content {
  padding: 0.5rem 0;
}
</style>
