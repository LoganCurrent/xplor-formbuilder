<template>
  <div>
    <!-- useBridgeHub legacy layout start -->
    <div class="bb-row heading" v-if="!useBridgeHub">
      <div class="bb-col bb-col--half-width">
        <div class="xpl-text-title-1 page-header">Archived Landing Pages</div>
      </div>
    </div>
    <!-- useBridgeHub legacy layout end -->
    <div class="bb-row search">
      <div class="bb-col bb-col--full-width">
        <XplSearch
          v-if="useBridgeHub"
          placeholder="Search for archived landing pages"
          v-model="query"
          width="34.24rem"
          data-test-archived-landing-pages-search
        />
        <!-- useBridgeHub legacy layout start -->
        <ApolloInput
          v-else-if="archivedFlows.length"
          placeholder="Search for archived landing pages"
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
          <div class="status-col bb-col bb-col--status">
            <img
              class="status-img"
              src="https://assets.brandbot.com/public/icons/scheduled-items/archived.svg"
              v-if="checkoutflow.deleted_at"
            />
            <div class="state archived" v-if="checkoutflow.deleted_at">
              Archived
            </div>
          </div>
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
                  <span class="access-indicator" v-else>HQ Landing Page</span>
                </template>
              </div>
            </div>
            <div class="display-caption subdued" v-if="checkoutflow.deleted_at">
              Archived on
              {{ $filters.humanDateTime(checkoutflow.deleted_at) }}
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
  </div>
</template>

<script>
import XplSearch from '@/components/lib/XplSearch.vue';

export default {
  components: {
    XplSearch,
  },
  props: {
    archivedFlows: {
      type: Array,
      required: true,
      default: () => [],
    },
  },
  data() {
    return {
      query: '',
    };
  },
  computed: {
    useBridgeHub() {
      return this.$store.getters.featureFlags.useBridgeHub;
    },
    filteredFlows() {
      if (this.query.length) {
        return this.archivedFlows.filter((c) =>
          c.name.toLowerCase().includes(this.query.toLowerCase())
        );
      }

      return this.archivedFlows;
    },
  },
};
</script>

<style lang="scss" scoped>
.bb-row.heading {
  margin-bottom: 1.875rem;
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

.state.archived {
  color: #6a6d7d;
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

.bb-col--status {
  width: 5%;
}

.bb-col--half-width {
  width: 50%;
}

.bb-col--full-width {
  width: 100%;
}
</style>
