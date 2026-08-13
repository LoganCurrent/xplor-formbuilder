<template>
  <div>
    <SubdomainModal
      data-test-subdomain-modal
      v-if="ask_subdomain"
      :account="$store.getters.contextAccount"
    />

    <!-- LEGACY-START: full legacy layout. Delete at Bridge GA. -->
    <div v-if="!useBridgeHub" class="bb-container">
      <header class="bb-header" v-if="!$isGrowthHubActive">
        <div data-test-main-header class="xpl-text-title-1 main-header">
          {{ formType }}s
        </div>
      </header>
      <div class="bb-container inner">
        <aside class="bb-aside" style="width: 17rem">
          <TabItem :value="TABS.all" :isActive="selectedTab === TABS.all">
            All {{ formType }}s
          </TabItem>
          <TabItem
            v-if="canArchive"
            :value="TABS.archived"
            :isActive="selectedTab === TABS.archived"
          >
            Archived
          </TabItem>
        </aside>
        <main class="bb-main" v-loading="loading">
          <div class="bb-row heading">
            <div class="bb-col" style="width: 50%">
              <div
                v-if="selectedTab === TABS.all"
                data-test-all-forms-header-2
                class="xpl-text-title-1 form-header"
              >
                All {{ formType }}s
              </div>
              <div
                v-else
                data-test-all-forms-header-2
                class="xpl-text-title-1 form-header"
              >
                Archived
              </div>
            </div>
            <div
              class="bb-col"
              style="
                display: flex;
                justify-content: flex-end;
                width: 33.33%;
                margin-left: 16.67%;
              "
            >
              <ApolloButton
                v-if="selectedTab === TABS.all"
                data-test-create-form-button
                variant="primary"
                @click.prevent="newForm"
                >Create a new {{ formType }}</ApolloButton
              >
            </div>
          </div>

          <div class="bb-row search">
            <div class="bb-col" style="width: 100%">
              <ApolloInput
                data-test-search-for-form
                :placeholder="searchPlaceholder"
                v-model="query"
              />
            </div>
          </div>

          <BbCard
            class="bb-card"
            data-test-form-card
            shadow="none"
            v-for="form in filteredForms"
            :key="form.id"
          >
            <div @click="$router.push(`/apps/${formType}s/${form.uuid}`)">
              <div class="status-col bb-col archive-col" v-if="form.deleted_at">
                <img
                  class="status-img"
                  src="https://assets.brandbot.com/public/icons/scheduled-items/archived.svg"
                />
                <div class="state archived">Archived</div>
              </div>
              <div class="form-title-container">
                <span class="form-name">{{ form.name }}</span>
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
              <div class="small text-muted" v-if="!form.deleted_at">
                Last updated on {{ $filters.humanDateTime(form.updated_at) }}
              </div>
              <div class="small text-muted" v-else>
                Archived on {{ $filters.humanDateTime(form.deleted_at) }}
              </div>
            </div>
          </BbCard>
        </main>
      </div>
    </div>
    <!-- LEGACY-END -->

    <div v-else class="bb-container">
      <div class="bb-container inner inner--bridge">
        <div class="bridge-banner">
          <div class="bb-row heading bridge-heading">
            <div class="bb-col bb-col--half-width">
              <div class="xpl-text-title-1 form-header">{{ formType }}s</div>
            </div>
            <div class="bb-col bb-col--action-button">
              <ApolloButton
                v-if="showBridgeCreateButton"
                data-test-create-form-button
                variant="primary"
                @click.prevent="newForm"
                >Create a new {{ formType }}</ApolloButton
              >
            </div>
          </div>
          <div class="tabs-header" data-test-forms-tabs>
            <ApolloTabs v-model="bridgeSelectedTab">
              <ApolloTab :target="BRIDGE_TABS.published">Published</ApolloTab>
              <ApolloTab :target="BRIDGE_TABS.draft">Draft</ApolloTab>
              <ApolloTab v-if="canArchive" :target="BRIDGE_TABS.archived">
                Archived
              </ApolloTab>
            </ApolloTabs>
          </div>
        </div>
        <main
          class="bb-main bb-main--bridge"
          v-if="isBridgeListTab"
          v-loading="loading"
        >
          <div class="bb-row search">
            <div class="bb-col bb-col--full-width">
              <XplSearch
                data-test-search-for-form
                :placeholder="bridgeSearchPlaceholder"
                v-model="query"
                width="34.24rem"
              />
            </div>
          </div>

          <BbCard
            class="bb-card"
            data-test-form-card
            shadow="none"
            v-for="form in bridgeFilteredForms"
            :key="form.id"
          >
            <div @click="$router.push(`/apps/${formType}s/${form.uuid}`)">
              <div class="status-col bb-col archive-col" v-if="form.deleted_at">
                <img
                  class="status-img"
                  src="https://assets.brandbot.com/public/icons/scheduled-items/archived.svg"
                />
                <div class="state archived">Archived</div>
              </div>
              <div class="form-title-container">
                <span class="form-name">{{ form.name }}</span>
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
              <div class="small text-muted" v-if="!form.deleted_at">
                Last updated on {{ $filters.humanDateTime(form.updated_at) }}
              </div>
              <div class="small text-muted" v-else>
                Archived on {{ $filters.humanDateTime(form.deleted_at) }}
              </div>
            </div>
          </BbCard>
        </main>
      </div>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import { getFormsSmall, createForm, getWaivers } from '@/api';
import XplSearch from '@/components/lib/XplSearch.vue';
import { canAccessArchivedForms } from '@/utils/archivePermissions';
import SubdomainModal from './SubdomainModal.vue';
import TabItem from '../CheckoutFlows/TabItem.vue';

const TABS = {
  all: 'all',
  archived: 'archived',
};

const BRIDGE_TABS = {
  published: 'published',
  draft: 'draft',
  archived: 'archived',
};

export default {
  components: {
    SubdomainModal,
    TabItem,
    XplSearch,
  },
  props: ['isWaiver'],
  data() {
    return {
      TABS,
      BRIDGE_TABS,
      loading: false,
      ask_subdomain: false,
      query: '',
      forms: {},
      formType: this.isWaiver ? 'waiver' : 'form',
      selectedTab: TABS.all,
      bridgeSelectedTab: BRIDGE_TABS.published,
    };
  },
  created() {
    this.getForms();
  },
  mounted() {
    EventBus.$on('tab_item.selected', (value) => {
      if (!this.useBridgeHub) {
        this.selectedTab = value;
      }
    });
  },
  computed: {
    useBridgeHub() {
      return this.$store.getters.featureFlags.useBridgeHub === true;
    },
    canArchive() {
      return canAccessArchivedForms(this.$store);
    },
    isBridgeListTab() {
      return [
        BRIDGE_TABS.published,
        BRIDGE_TABS.draft,
        BRIDGE_TABS.archived,
      ].includes(this.bridgeSelectedTab);
    },
    showBridgeCreateButton() {
      return (
        this.bridgeSelectedTab === BRIDGE_TABS.published ||
        this.bridgeSelectedTab === BRIDGE_TABS.draft
      );
    },
    filteredForms() {
      if (!this.forms.data) {
        return [];
      }
      const searchQuery = this.query.trim().toLowerCase();

      return this.forms.data.filter(
        (item) =>
          !item.hidden && item.name.trim().toLowerCase().includes(searchQuery)
      );
    },
    bridgeFilteredForms() {
      if (!this.forms.data) {
        return [];
      }
      const searchQuery = this.query.trim().toLowerCase();
      const filteredBySearch = this.forms.data.filter(
        (item) =>
          !item.hidden && item.name.trim().toLowerCase().includes(searchQuery)
      );

      if (this.bridgeSelectedTab === BRIDGE_TABS.archived) {
        return filteredBySearch.filter((item) => item.deleted_at);
      }

      const activeForms = filteredBySearch.filter((item) => !item.deleted_at);

      if (this.bridgeSelectedTab === BRIDGE_TABS.published) {
        return activeForms.filter((item) => item.published);
      }

      if (this.bridgeSelectedTab === BRIDGE_TABS.draft) {
        return activeForms.filter((item) => !item.published);
      }

      return activeForms;
    },
    searchPlaceholder() {
      if (this.selectedTab === TABS.archived) {
        return `Search for archived ${this.formType}s`;
      }

      return `Search for all ${this.formType}s`;
    },
    bridgeSearchPlaceholder() {
      if (this.bridgeSelectedTab === BRIDGE_TABS.archived) {
        return `Search for archived ${this.formType}s`;
      }
      if (this.bridgeSelectedTab === BRIDGE_TABS.draft) {
        return `Search for draft ${this.formType}s`;
      }

      return `Search for published ${this.formType}s`;
    },
  },
  methods: {
    getForms() {
      this.loading = true;
      const isArchivedTab =
        this.$store.getters.featureFlags.archiveWaiver &&
        (this.useBridgeHub
          ? this.bridgeSelectedTab === BRIDGE_TABS.archived
          : this.selectedTab === TABS.archived);

      const fetchForms = this.isWaiver ? getWaivers : getFormsSmall;
      const fetchPromise = this.isWaiver
        ? fetchForms(isArchivedTab)
        : fetchForms('', isArchivedTab);
      fetchPromise
        .then((response) => {
          this.forms = this.isWaiver ? response.waivers : response.forms;
          this.ask_subdomain = response.ask_subdomain;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    newForm() {
      this.$prompt('Name', `New ${this.formType}`, {
        confirmButtonText: 'Create',
        cancelButtonText: 'Cancel',
        inputPattern: /^.{3,}$/,
        inputErrorMessage: `A ${this.formType} name of at least 3 characters is required.`,
      }).then(({ value }) => {
        this.postForm(value);
      });
    },
    postForm(name) {
      const payload = {
        name,
        waiver: this.isWaiver || undefined,
      };
      createForm(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.getForms();
          // eslint-disable-next-line no-undef
          analytics.track('Created a Form');
          this.$router.push(`/apps/${this.formType}s/${response.form.uuid}`);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
  watch: {
    isWaiver: function () {
      this.getForms();
      this.formType = this.isWaiver ? 'waiver' : 'form';
    },
    selectedTab: function () {
      if (!this.useBridgeHub) {
        this.getForms();
      }
    },
    bridgeSelectedTab: function (value, oldValue) {
      if (!this.useBridgeHub) {
        return;
      }

      this.query = '';
      const isEnteringArchived = value === BRIDGE_TABS.archived;
      const isLeavingArchived = oldValue === BRIDGE_TABS.archived;

      if (isEnteringArchived || isLeavingArchived) {
        this.forms = { data: [] };
        this.getForms();
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.inner--bridge {
  flex-direction: column;
}

.bridge-banner {
  width: 100%;
  flex-shrink: 0;
  margin-top: 3.75rem;
  #app.growth-hub-active & {
    margin-top: 0;
  }
  padding: 2.5rem 2.5rem 0;
}

.bridge-heading {
  margin-bottom: 1.5rem;
  height: var(--xpl-size-250);
}

.tabs-header {
  width: 100%;
}

.bb-header {
  display: block;
  width: 100%;
  position: fixed;
  z-index: 10;
  border-bottom: 1px solid var(--xpl-color-gray-400);
  padding-left: 1.25rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
}

.bb-main {
  margin-top: 3.75rem;
  #app.growth-hub-active & {
    margin-top: 0;
  }
  height: calc(100vh - 6.75rem);

  &--bridge {
    width: 100%;
    margin-top: 1.25rem;
    flex: 1;
    min-height: 0;
    height: auto;
    padding: 0 2.5rem;

    #app.growth-hub-active & {
      margin-top: 1.25rem;
    }
  }
}

.bb-aside {
  margin-top: 3.75rem;
  #app.growth-hub-active & {
    margin-top: 0;
  }
  height: calc(100vh - 6.75rem);
  padding-top: 2.5rem;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
}

.bb-aside .item {
  display: flex;
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.375rem;
  padding-bottom: 0.375rem;
  font-size: 0.875rem;
  color: #2e4457;
  transition: all 150ms ease-in-out;
  border-radius: 6px;
  margin-bottom: 0.375rem;
}

.bb-aside .item:hover,
.bb-aside .item.active {
  cursor: pointer;
  background-color: var(--xpl-color-secondary-bg-lm);
}

.bb-aside .item.active {
  font-weight: 700;
}

.bb-aside .item .count {
  margin-left: auto;
  color: #617080;
}

.bb-aside .heading {
  padding-left: 1rem;
  margin-top: 1.875rem;
  font-size: 1rem;
  font-weight: 700;
  color: #00152a;
  margin-bottom: 1.25rem;
}

.bb-aside a {
  display: block;
  margin-top: 1rem;
  padding-left: 1rem;
  font-size: 0.875rem;
  color: #6923f4;
}

.container .container-inner {
  height: calc(100vh - 4rem);
  display: block;
  width: 100%;
  margin-top: 4rem;
  padding-top: 1.875rem;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

.bb-main .heading {
  margin-bottom: 1.875rem;
}

.bb-main .heading .form-header {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-row.search {
  margin-bottom: 2.5rem;
}

.bb-card + .bb-card {
  margin-top: 1rem;
}

.bb-card:hover,
.bb-card:focus {
  border-color: var(--xpl-color-secondary-lm);
  cursor: pointer;
}

.bb-card .form-name {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  color: #1d364b;
}

.bb-card .form-access-indicator {
  font-size: 0.75rem;
  align-content: center;
  font-weight: 500;
  color: var(--xpl-color-gray-1000);
  background-color: var(--xpl-color-gray-400);
  padding: 0 0.5rem;
  border-radius: 10rem;
}

.form-title-container {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.item,
.form-access-indicator {
  text-transform: capitalize;
}

.main-header,
.form-header {
  text-transform: capitalize;
  font-size: 2rem;
  font-weight: 600;
  line-height: 36px;
  color: #1d364b;
}

.status-col {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  margin: 4px 24px 0 26px;
}

.status-img {
  margin-bottom: 7px;
  width: 16px;
}

.state {
  font-size: 0.875rem;
  font-weight: bold;
  line-height: 1.43;
  margin-bottom: 0.5rem;
}

.state.archived {
  color: #6a6d7d;
}

.archive-col {
  width: 55px;
  width: 4.17%;
}

.bb-col--half-width {
  width: 50%;
}

.bb-col--action-button {
  display: flex;
  justify-content: flex-end;
  width: 33.33%;
  margin-left: 16.67%;
}

.bb-col--full-width {
  width: 100%;
}
</style>
