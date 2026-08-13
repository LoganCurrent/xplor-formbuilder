<template>
  <div>
    <LandingPageSetup v-if="show_modal_setup" :account="account" />
    <div class="bb-container">
      <header class="bb-header" v-if="!$isGrowthHubActive">
        <div class="xpl-text-title-1 page-header">Landing Pages</div>
      </header>
      <div
        class="bb-container inner"
        :class="{ 'inner--bridge': useBridgeHub }"
      >
        <!-- Drop useBridgeHub ternary once legacy layout is deleted; always apply inner--bridge -->
        <!-- useBridgeHub legacy layout start: delete once Bridge is the only supported layout -->
        <aside v-if="!useBridgeHub" class="bb-aside bb-aside--fixed-width">
          <TabItem
            :value="TABS.landingPages"
            :isActive="selectedTab === TABS.landingPages"
          >
            All Landing Pages
          </TabItem>
          <TabItem
            v-if="$store.getters.featureFlags.moveLandingPageSettings"
            :value="TABS.defaultSettings"
            :isActive="selectedTab === TABS.defaultSettings"
          >
            Default Settings
          </TabItem>
          <TabItem
            v-if="$store.getters.featureFlags.archiveLandingPage"
            :value="TABS.archived"
            :isActive="selectedTab === TABS.archived"
          >
            Archived
          </TabItem>
        </aside>
        <!-- useBridgeHub legacy layout end -->
        <!-- Remove v-else once legacy aside is deleted; bridge-banner becomes unconditional -->
        <div v-else class="bridge-banner">
          <div class="bb-row heading bridge-heading">
            <div class="bb-col bb-col--half-width">
              <div
                class="xpl-text-title-1 page-header"
                data-test-landing-pages-title
              >
                Landing Pages
              </div>
            </div>
            <div class="bb-col bb-col--action-button">
              <ApolloButton
                v-if="showBridgeCreateButton"
                variant="primary"
                data-test-create-landing-page-button
                @click.prevent="newFlow"
                >Create a Landing Page</ApolloButton
              >
            </div>
          </div>
          <div class="tabs-header" data-test-landing-pages-tabs>
            <ApolloTabs v-model="selectedTab">
              <ApolloTab :target="TABS.published">Published</ApolloTab>
              <ApolloTab :target="TABS.draft">Draft</ApolloTab>
              <ApolloTab
                v-if="$store.getters.featureFlags.archiveLandingPage"
                :target="TABS.archived"
              >
                Archived
              </ApolloTab>
              <ApolloTab
                v-if="$store.getters.featureFlags.moveLandingPageSettings"
                :target="TABS.defaultSettings"
              >
                Default Settings
              </ApolloTab>
            </ApolloTabs>
          </div>
        </div>
        <main
          class="bb-main"
          :class="{ 'bb-main--bridge': useBridgeHub }"
          v-if="
            (!useBridgeHub && selectedTab === TABS.landingPages) ||
            (useBridgeHub && showBridgeCreateButton)
          "
        >
          <!-- Drop useBridgeHub ternary once legacy layout is deleted; always apply bb-main--bridge -->
          <!-- useBridgeHub legacy layout start: delete once Bridge is the only supported layout -->
          <div v-if="!useBridgeHub" class="bb-row heading">
            <div class="bb-col bb-col--half-width">
              <div class="xpl-text-title-1 page-header">All Landing Pages</div>
            </div>
            <div class="bb-col bb-col--action-button">
              <ApolloButton variant="primary" @click.prevent="newFlow"
                >Create a Landing Page</ApolloButton
              >
            </div>
          </div>
          <!-- useBridgeHub legacy layout end -->

          <div class="bb-row search">
            <div class="bb-col bb-col--full-width">
              <XplSearch
                v-if="useBridgeHub"
                :placeholder="searchPlaceholder"
                v-model="query"
                width="34.24rem"
                data-test-landing-pages-search
              />
              <!-- useBridgeHub legacy layout start: delete once Bridge is the only supported layout -->
              <ApolloInput
                v-else-if="checkoutflows.length"
                :placeholder="searchPlaceholder"
                v-model.trim="query"
              />
              <!-- useBridgeHub legacy layout end -->
            </div>
          </div>

          <div
            class="v2__card"
            v-for="checkoutflow in filteredFlows"
            :key="checkoutflow.id"
          >
            <div class="card-body">
              <div class="bb-row">
                <div class="bb-col bb-col--one-third">
                  <div
                    class="name"
                    @click.stop="
                      $router.push('/apps/landing-pages/' + checkoutflow.uuid)
                    "
                  >
                    <div class="name-container" data-test-name-container>
                      <span class="lp-name"> {{ checkoutflow.name }}</span>
                      <template v-if="checkoutflow.parent_checkoutflow_id">
                        <span
                          class="access-indicator"
                          v-if="checkoutflow.access === 'READ_ONLY'"
                        >
                          HQ Landing Page - View Only</span
                        >
                        <span class="access-indicator" v-else
                          >HQ Landing Page</span
                        >
                      </template>
                    </div>
                  </div>
                  <div class="state active" v-if="checkoutflow.published">
                    Published
                  </div>
                  <div class="state paused" v-if="!checkoutflow.published">
                    Not Published
                  </div>
                  <div
                    class="display-caption subdued"
                    v-if="!checkoutflow.published"
                  >
                    Created on
                    {{ $filters.humanDateTime(checkoutflow.created_at) }}
                  </div>
                  <div
                    class="display-caption subdued"
                    v-if="checkoutflow.published"
                  >
                    Last published on
                    {{ $filters.humanDateTime(checkoutflow.updated_at) }}
                  </div>
                </div>
                <div class="stats bb-col bb-col--stats">
                  <div class="in" v-if="checkoutflow.purchases">
                    {{ $filters.prettyNumber(checkoutflow.purchases) }}
                  </div>
                  <div class="in" v-else>&mdash;</div>
                  <div class="display-caption">Purchases</div>
                </div>
                <div class="stats bb-col bb-col--quarter-width" v-if="false">
                  <div class="all" v-if="checkoutflow.amount">
                    {{ $filters.prettyCurrency(checkoutflow.amount) }}
                  </div>
                  <div class="all" v-else>&mdash;</div>
                  <div class="display-caption">Revenue</div>
                </div>
              </div>
            </div>
          </div>
        </main>
        <main
          class="bb-main"
          :class="{ 'bb-main--bridge': useBridgeHub }"
          v-if="
            $store.getters.featureFlags.moveLandingPageSettings &&
            selectedTab === TABS.defaultSettings
          "
        >
          <CheckoutFlowSettings />
        </main>
        <main
          class="bb-main"
          :class="{ 'bb-main--bridge': useBridgeHub }"
          v-if="
            selectedTab === TABS.archived &&
            $store.getters.featureFlags.archiveLandingPage
          "
        >
          <CheckoutFlowsArchived :archivedFlows="archivedFlows" />
        </main>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import XplSearch from '@/components/lib/XplSearch.vue';
import EventBus from '@/event-bus';
import CheckoutFlowSettings from '../Settings/CheckoutFlowSettings.vue';
import CheckoutFlowsArchived from './CheckoutFlowsArchived.vue';
import LandingPageSetup from './LandingPageSetup.vue';
import TabItem from './TabItem.vue';

const TABS = {
  defaultSettings: 'default-settings',
  landingPages: 'landing-pages',
  archived: 'archived',
  published: 'published',
  draft: 'draft',
};
export default {
  components: {
    LandingPageSetup,
    CheckoutFlowSettings,
    CheckoutFlowsArchived,
    TabItem,
    XplSearch,
  },

  data() {
    return {
      TABS,
      account: null,
      show_modal_setup: false,
      query: '',
      checkoutflows: [],
      archivedFlows: [],
      selectedTab: TABS.landingPages,
    };
  },
  mounted() {
    // eslint-disable-next-line
    document.title = `Landing Pages | ${this.$store.getters.brandName}`;

    EventBus.$on('checkout_modal.close', () => {
      this.create_modal = false;
    });

    EventBus.$on('tab_item.selected', (value) => {
      if (!this.useBridgeHub) {
        this.selectedTab = value;
      }
    });
  },
  created() {
    this.fetchCheckoutFlows();

    api
      .getCurrentAccount()
      .then((response) => {
        if (!response.account.did_setup_landing_page) {
          this.account = response.account;
          this.show_modal_setup = true;
        }
      })
      .catch((err) => {
        // eslint-disable-next-line
        console.log(err);
      });
  },
  beforeUnmount() {
    document.title = this.$store.getters.brandName;
    EventBus.$off('checkout_modal.close');
    EventBus.$off('tab_item.selected');
  },
  watch: {
    useBridgeHub: {
      handler(value) {
        if (value && this.selectedTab === TABS.landingPages) {
          this.selectedTab = TABS.published;
          return;
        }

        if (!value && [TABS.published, TABS.draft].includes(this.selectedTab)) {
          this.selectedTab = TABS.landingPages;
        }
      },
      immediate: true,
    },
    selectedTab(value) {
      this.query = '';

      if (
        value === TABS.archived &&
        this.$store.getters.featureFlags.archiveLandingPage &&
        !this.archivedFlows.length
      ) {
        this.fetchArchivedFlows();
      }
    },
  },
  computed: {
    useBridgeHub() {
      return this.$store.getters.featureFlags.useBridgeHub === true;
    },
    showBridgeCreateButton() {
      return [TABS.published, TABS.draft].includes(this.selectedTab);
    },
    filteredFlows() {
      const searchQuery = this.query.trim().toLowerCase();

      const filteredBySearch = this.checkoutflows.filter((flow) =>
        flow.name.toLowerCase().includes(searchQuery)
      );

      if (!this.useBridgeHub) {
        return filteredBySearch;
      }

      if (this.selectedTab === TABS.published) {
        return filteredBySearch.filter((flow) => flow.published);
      }

      if (this.selectedTab === TABS.draft) {
        return filteredBySearch.filter((flow) => !flow.published);
      }

      return filteredBySearch;
    },
    searchPlaceholder() {
      if (!this.useBridgeHub) {
        return 'Search for all landing pages';
      }

      if (this.selectedTab === TABS.draft) {
        return 'Search for draft landing pages';
      }

      return 'Search for published landing pages';
    },
  },
  methods: {
    newFlow() {
      this.$prompt('Name', 'New Landing Page', {
        confirmButtonText: 'Create',
        cancelButtonText: 'Cancel',
        inputPattern: /^.{3,}$/,
        inputErrorMessage:
          'A Landing Page name of at least 3 characters is required.',
      }).then(({ value }) => {
        this.createFlow(value);
      });
    },
    createFlow(name) {
      api
        .createCheckoutFlow({ name })
        .then((response) => {
          this.$router.push(
            `/apps/landing-pages/${response.checkoutflow.uuid}`
          );
        })
        .catch((err) => {
          this.$message({
            type: 'error',
            message: err,
          });
        });
    },
    fetchCheckoutFlows() {
      const loading = this.$loading({
        lock: true,
        text: 'Loading',
        spinner: 'xpl-skeleton',
      });
      api
        .checkoutFlows()
        .then((response) => {
          this.checkoutflows = response.checkoutflows;
          loading.close();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          loading.close();
        });
    },
    fetchArchivedFlows() {
      const loading = this.$loading({
        lock: true,
        text: 'Loading',
        spinner: 'xpl-skeleton',
      });
      api
        .checkoutFlows({ archived: true })
        .then((response) => {
          this.archivedFlows = response.checkoutflows;
          loading.close();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          loading.close();
        });
    },
    setSelectedTab(tab) {
      this.selectedTab = tab;
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-header {
  display: block;
  width: 100%;
  position: fixed;
  z-index: 10;
  border-bottom: 1px solid #d9e7f0;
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

.inner--bridge {
  flex-direction: column;
}

/* useBridgeHub legacy layout start: delete once Bridge is the only supported layout */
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
/* useBridgeHub legacy layout end */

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

.bb-main .heading .page-header {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-header {
  font-size: 2rem;
  font-weight: 600;
  line-height: 36px;
  color: #1d364b;
}

.bb-row.search {
  margin-bottom: 2.5rem;
}

.v2__card {
  margin-bottom: 0.75rem;
}

.bb-col .name {
  line-height: 1.5;
  font-weight: 700;
  color: #00152a;
  margin-bottom: 2px;
  transition: all 150ms ease-in-out;
  transition: text-decoration 150ms ease-in-out;
}

.bb-col .name:hover {
  cursor: pointer;
  text-decoration: underline;
  color: #6923f4;
}

.state {
  font-size: 0.875rem;
  font-weight: bold;
  line-height: 1.43;
  margin-bottom: 0.5rem;
}

.state.active {
  color: #49e295;
}

.state.paused {
  color: #8b9bac;
}

.bb-col .in,
.bb-col .all {
  font-weight: 700;
  font-size: 1rem;
  text-align: right;
}

.bb-col.stats .display-caption {
  line-height: 1.67;
  text-align: right;
}

.bb-col .in {
  color: var(--xpl-color-secondary-lm);
}

.bb-col .all {
  color: #8301f1;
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
  min-width: fit-content;
}
.name-container {
  display: flex;
  gap: 1rem;
  align-items: center;
}
.lp-name {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  color: #1d364b;
}

.bb-aside--fixed-width {
  width: 17rem;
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

.bb-col--one-third {
  width: 33.33%;
}

.bb-col--stats {
  width: 25%;
  margin-left: 25%;
}

.bb-col--quarter-width {
  width: 25%;
}
</style>
