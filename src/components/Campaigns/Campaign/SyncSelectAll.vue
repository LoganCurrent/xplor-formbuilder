<template>
  <div class="all-selected-message">
    <template v-if="arePageOnlyAccountsSelected">
      <span>
        All
        <span class="bold-text">{{ selectedOnPage }}</span>
        accounts on this page are selected. &nbsp;
      </span>
      <BBLoader v-if="loadingChildren" height="0.5rem" width="3rem" />
      <a
        v-else
        href="#"
        data-testid="select-all-checkbox"
        @click.prevent="selectAllAccounts"
      >
        Select all
        <span class="bold-text">{{ totalAccounts }}</span>
        accounts.</a
      >
    </template>

    <template v-else>
      <span class="icon-wrapper">
        <ApolloIcon icon="circle-check-1" :size="16" />
      </span>
      <span data-testid="all-selected-message">
        &nbsp; All
        <span class="bold-text">
          {{ totalAccounts }}
        </span>
        accounts are selected.
      </span>
    </template>
  </div>
</template>

<script>
import { campaignSubaccounts } from '@/api';

export default {
  props: {
    totalAccounts: { type: Number, required: true },
    /** Matches the number of rows on the current table page (parent’s `pageAccounts.length`). */
    pageRowCount: { type: Number, required: true },
    campaignId: { type: [Number, String], required: true },
    filterType: { type: String, default: '' },
    searchQuery: { type: String, default: '' },
    sortParam: { type: String, default: '' },
  },
  data() {
    return {
      loadingChildren: false,
    };
  },

  computed: {
    selectedOnPage() {
      return this.pageRowCount;
    },
    /** Parent only mounts this when the current page is fully selected; link shows if franchise total > page. */
    arePageOnlyAccountsSelected() {
      return (
        this.$store.getters['campaigns/selectedAccountsCount'] <
        this.totalAccounts
      );
    },
  },

  methods: {
    async selectAllAccounts() {
      this.loadingChildren = true;

      try {
        const payload = {
          franchise_campaign_id: this.campaignId,
          page: 1,
          limit: this.totalAccounts,
          type: this.filterType || '',
          search: this.searchQuery || '',
          sort: this.sortParam || '',
        };

        const response = await campaignSubaccounts(payload);
        this.$store.dispatch('campaigns/deselectAllAccounts');
        this.$store.dispatch('campaigns/setAccounts', response.campaigns);
        this.$store.dispatch('campaigns/selectAllAccounts');
      } catch (err) {
        console.error('Error selecting all accounts:', err);
      } finally {
        this.loadingChildren = false;
      }
    },
  },
};
</script>

<style scoped>
.all-selected-message {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0.625rem 0;
  font-size: 0.875rem;
}
.icon-wrapper {
  align-self: center;
  color: var(--xpl-color-secondary-lm);
  line-height: 1;
}

.bold-text {
  white-space: pre;
  font-weight: 600;
}
</style>
