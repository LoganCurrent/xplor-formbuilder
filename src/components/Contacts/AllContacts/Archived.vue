<template>
  <div>
    <h3>
      Archived Contacts
      <span>({{ $filters.prettyNumber(count) }})</span>
    </h3>
    <div class="sub-text">All archived contacts</div>
    <form class="filters filters-form" @submit.prevent>
      <div class="input-group">
        <span class="input-group-addon">
          <ApolloIcon icon="magnifier" :size="16" />
        </span>
        <input
          type="search"
          name="query"
          v-model="query"
          class="form-control"
          placeholder="Search"
        />
      </div>
      <div v-if="selectedContactIds.length" class="xpl-buttons">
        <button
          type="button"
          class="xpl-button xpl-button--secondary"
          :disabled="isPollingWithSelectedContacts"
          data-test-unarchive-contacts
          @click.prevent="unarchiveSelectedContacts"
        >
          {{
            selectedContactIds.length === 1
              ? 'Unarchive Contact'
              : `Unarchive Contacts (${selectedContactIds.length} selected)`
          }}
        </button>
      </div>
    </form>

    <PollingProgress
      v-if="isPolling"
      :status="unarchivePollingStatus"
      item-label="contacts"
      operation-label="unarchived"
      :in-progress-message="pollingMessage"
      :enable-close="!isPollingWithSelectedContacts"
      @close="stopPolling"
    />

    <div
      v-loading="loading && !isPolling"
      :class="{ 'table-disabled': isPollingWithSelectedContacts }"
    >
      <BrandbotTable :data="contacts.data || []" row-key="id">
        <BrandbotTableColumn
          prop="selected"
          width="48px"
          class-name="row-select"
        >
          <template #header>
            <XplCheckbox
              :model-value="areAllCurrentPageSelected"
              :disabled="isPollingWithSelectedContacts"
              @change="toggleSelectAllCurrentPage"
            />
          </template>
          <template #default="{ row }">
            <XplCheckbox
              :model-value="isRowSelected(row)"
              :disabled="isPollingWithSelectedContacts"
              @change="() => toggleRow(row)"
            />
          </template>
        </BrandbotTableColumn>

        <BrandbotTableColumn prop="email" sortable label="Email">
          <template #default="{ row }">
            {{ $filters.maskEmail(row.email, row.fullname) }}
          </template>
        </BrandbotTableColumn>

        <BrandbotTableColumn prop="fullname" sortable label="Name">
          <template #default="{ row }">
            {{ row.fullname }}
          </template>
        </BrandbotTableColumn>

        <BrandbotTableColumn prop="source" sortable label="Source">
          <template #default="{ row }">
            {{ $filters.contactSource(row.source) }}
          </template>
        </BrandbotTableColumn>

        <BrandbotTableColumn prop="created_at" sortable label="Date Added">
          <template #default="{ row }">
            {{ $filters.humanDate(row.created_at) }}
          </template>
        </BrandbotTableColumn>

        <BrandbotTableColumn
          prop="unsubscribed_sms_at"
          sortable
          label="SMS Subscription"
        >
          <template #default="{ row }">
            <span class="text-capitalize text-muted">{{
              getSubscriptionStatus(row, 'unsubscribed_sms_at')
            }}</span>
          </template>
        </BrandbotTableColumn>

        <BrandbotTableColumn
          prop="unsubscribed_at"
          sortable
          label="Email Subscription"
        >
          <template #default="{ row }">
            <span class="text-right text-capitalize text-muted">{{
              getSubscriptionStatus(row, 'unsubscribed_at')
            }}</span>
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>

      <div
        v-if="contacts.data && contacts.data.length > 0"
        class="pagination-wrapper"
      >
        <ApolloPagination
          :totalItems="contacts.total || 0"
          :rowsPerPage="contacts.per_page || 10"
          :currentPage="contacts.current_page || 1"
          @pageChange="handlePageChange"
        />
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import _ from 'lodash';
import EventBus from '@/event-bus';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';
import XplCheckbox from '@/components/lib/XplCheckbox.vue';
import PollingProgress from '@/components/lib/PollingProgress.vue';

export default {
  props: ['count'],
  components: {
    BrandbotTable,
    BrandbotTableColumn,
    ApolloPagination,
    XplCheckbox,
    PollingProgress,
  },
  data() {
    return {
      loading: false,
      contacts: {},
      currentPage: 1,
      sorting: '',
      query: '',
      selectedContactIds: [],
      unarchivePollingTimeoutId: null,
      unarchivePollingStatus: null,
      initialProcessingTotal: null,
      isPollingWithSelectedContacts: false,
      unarchiveContactIds: [],
      previousSuccessCount: 0,
    };
  },
  mounted() {
    this.fetchContacts(1);
    this.checkInitialUnarchiveStatus();
  },
  beforeUnmount() {
    if (this.unarchivePollingTimeoutId) {
      clearTimeout(this.unarchivePollingTimeoutId);
      this.unarchivePollingTimeoutId = null;
    }
  },
  watch: {
    query() {
      this.searchContacts();
      this.selectedContactIds = [];
    },
    unarchivePollingStatus: {
      handler(newStatus) {
        if (newStatus && newStatus.success) {
          const currentSuccessCount = newStatus.success.length;
          if (currentSuccessCount > this.previousSuccessCount) {
            EventBus.$emit('contacts.segments.refresh');
          }
          this.previousSuccessCount = currentSuccessCount;
        } else if (!newStatus) {
          this.previousSuccessCount = 0;
        }
      },
      deep: true,
    },
  },
  computed: {
    areAllCurrentPageSelected() {
      const currentIds = (this.contacts.data || []).map((c) => c.id);
      if (!currentIds.length) return false;
      return currentIds.every((id) => this.selectedContactIds.includes(id));
    },
    isPolling() {
      return !!(
        this.unarchivePollingStatus &&
        this.unarchivePollingStatus.total.length > 0
      );
    },
    pollingMessage() {
      if (this.isPollingWithSelectedContacts) {
        return 'Unarchiving selected contacts in progress.';
      }
      return 'Unarchiving contacts in progress. Some contacts may still be unarchived.';
    },
  },
  methods: {
    fetchContacts(page, sorting = '', query = '') {
      this.loading = true;
      api
        .getContacts('archived', page, sorting, query)
        .then((response) => {
          this.contacts = response.contacts;
          this.currentPage = page;
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message:
              'Something wrong happened while fetching archived contacts...',
          });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    handlePageChange(page) {
      this.fetchContacts(page, this.sorting, this.query);
    },
    searchContacts: _.debounce(async function debounce() {
      try {
        const response = await api.searchContacts('archived', this.query);
        this.contacts = response.contacts;
      } catch (error) {
        this.$message({ type: 'error', message: error });
      }
    }, 1000),
    getSubscriptionStatus(contact, field) {
      return contact[field] ? 'Unsubscribed' : 'Subscribed';
    },
    isRowSelected(row) {
      return this.selectedContactIds.includes(row.id);
    },
    toggleRow(row) {
      if (this.isPollingWithSelectedContacts) return;
      const id = row.id;
      const index = this.selectedContactIds.indexOf(id);
      if (index === -1) {
        this.selectedContactIds.push(id);
      } else {
        this.selectedContactIds.splice(index, 1);
      }
    },
    toggleSelectAllCurrentPage() {
      if (this.isPollingWithSelectedContacts) return;
      const currentIds = (this.contacts.data || []).map((c) => c.id);
      const allSelected =
        currentIds.length &&
        currentIds.every((id) => this.selectedContactIds.includes(id));

      if (allSelected) {
        this.selectedContactIds = this.selectedContactIds.filter(
          (id) => !currentIds.includes(id)
        );
      } else {
        this.selectedContactIds = Array.from(
          new Set([...this.selectedContactIds, ...currentIds])
        );
      }
    },
    async withLoading(callback) {
      this.loading = true;
      try {
        await callback();
      } catch (err) {
        this.$message({ type: 'error', message: err });
        throw err;
      } finally {
        this.loading = false;
      }
    },
    extractStatusIds(apiStatus) {
      const processing = apiStatus?.processing || {};
      const failed = apiStatus?.failed || {};
      return {
        processingIds: Object.keys(processing).map(Number),
        failedIds: Object.keys(failed).map(Number),
      };
    },
    transformStatusToPollingStatus(apiStatus, allContactIds = []) {
      const { processingIds, failedIds } = this.extractStatusIds(apiStatus);
      const isFullIdsMode =
        Array.isArray(allContactIds) && allContactIds.length > 0;

      let successIds;
      let totalIds;

      if (isFullIdsMode) {
        successIds = allContactIds.filter(
          (id) => !processingIds.includes(id) && !failedIds.includes(id)
        );
        totalIds = allContactIds;
      } else {
        const totalCount =
          this.initialProcessingTotal !== null
            ? this.initialProcessingTotal
            : apiStatus?.processing_count + (apiStatus?.failed_count || 0);

        const successCount = Math.max(
          0,
          totalCount - processingIds.length - failedIds.length
        );

        successIds = successCount > 0 ? Array(successCount).fill(0) : [];
        totalIds = totalCount > 0 ? Array(totalCount).fill(0) : [];
      }

      return {
        success: successIds,
        failed: failedIds,
        total: totalIds,
        completed_at: apiStatus?.processing_count === 0 ? new Date() : null,
      };
    },
    removeProcessedContactsFromTable(apiStatus) {
      if (!this.contacts.data || !this.unarchiveContactIds) return;

      const { processingIds, failedIds } = this.extractStatusIds(apiStatus);

      const contactsToRemove = this.unarchiveContactIds.filter(
        (id) => !processingIds.includes(id) && !failedIds.includes(id)
      );

      if (contactsToRemove.length === 0) return;

      const updatedData = this.contacts.data.filter(
        (contact) => !contactsToRemove.includes(contact.id)
      );

      const removedCount = this.contacts.data.length - updatedData.length;

      this.contacts = {
        ...this.contacts,
        data: updatedData,
        total: Math.max(0, (this.contacts.total || 0) - removedCount),
      };
    },
    clearPollingState(clearContactIds = false) {
      if (this.unarchivePollingTimeoutId) {
        clearTimeout(this.unarchivePollingTimeoutId);
        this.unarchivePollingTimeoutId = null;
      }
      this.unarchivePollingStatus = null;
      this.isPollingWithSelectedContacts = false;
      this.initialProcessingTotal = null;
      if (clearContactIds) {
        this.unarchiveContactIds = [];
      }
    },
    async handlePollingCompletion(apiStatus, options = {}) {
      const { onComplete, shouldRefetch = true } = options;

      if (onComplete) {
        await onComplete();
      }

      if (shouldRefetch) {
        await this.fetchContacts(this.currentPage, this.sorting, this.query);
      }
    },
    async pollUnarchiveStatus(options = {}) {
      const {
        contactIds = null,
        pollDelay = 2000,
        isSelectedContactsMode = false,
        onStatusUpdate = null,
        onComplete = null,
        shouldRemoveFromTable = false,
        shouldShowCompletionMessages = true,
        shouldClearSelection = false,
        shouldClearAfterDelay = false,
      } = options;

      if (isSelectedContactsMode && contactIds) {
        this.unarchiveContactIds = contactIds;
        this.isPollingWithSelectedContacts = true;
      }

      const checkStatus = async (resolve, reject) => {
        try {
          const status = await api.unarchiveContactsStatus(
            contactIds || undefined
          );
          const processingCount = status?.processing_count || 0;
          const failedCount = status?.failed_count || 0;

          this.unarchivePollingStatus = this.transformStatusToPollingStatus(
            status,
            contactIds || []
          );

          if (onStatusUpdate) {
            onStatusUpdate(status);
          }

          if (shouldRemoveFromTable && contactIds) {
            this.removeProcessedContactsFromTable(status);
          }

          if (processingCount === 0) {
            if (shouldShowCompletionMessages) {
              if (failedCount > 0) {
                this.$message({
                  type: 'error',
                  message: `${failedCount} contact(s) failed to unarchive.`,
                });
              } else {
                this.$message({
                  type: 'success',
                  message: 'All contacts have been unarchived.',
                });
              }
            }

            this.unarchivePollingTimeoutId = null;

            if (isSelectedContactsMode) {
              this.isPollingWithSelectedContacts = false;
              if (shouldClearSelection) {
                this.selectedContactIds = [];
              }
            }

            if (shouldClearAfterDelay) {
              setTimeout(() => {
                this.unarchivePollingStatus = null;
                this.initialProcessingTotal = null;
              }, 2000);
            }

            await this.handlePollingCompletion(status, {
              onComplete,
              shouldRefetch: true,
            });

            resolve();
          } else {
            this.unarchivePollingTimeoutId = setTimeout(
              () => checkStatus(resolve, reject),
              pollDelay
            );
          }
        } catch (err) {
          this.$message({ type: 'error', message: err });
          this.clearPollingState(true);
          reject(err);
        }
      };

      return new Promise((resolve, reject) => {
        checkStatus(resolve, reject);
      });
    },
    // Poll with selected contacts (wrapper for unified method)
    async pollUnarchiveStatusWithSelectedContacts(contactIds) {
      return this.pollUnarchiveStatus({
        contactIds,
        isSelectedContactsMode: true,
        shouldRemoveFromTable: true,
        shouldShowCompletionMessages: true,
        shouldClearSelection: true,
      });
    },
    // Poll from initial processing (wrapper for unified method)
    async pollUnarchiveStatusFromProcessing() {
      return this.pollUnarchiveStatus({
        shouldClearAfterDelay: true,
        shouldShowCompletionMessages: false,
      });
    },
    async checkInitialUnarchiveStatus() {
      try {
        const status = await api.unarchiveContactsStatus();
        if (!status) {
          return;
        }

        const processingCount = status?.processing_count || 0;
        const failedCount = status?.failed_count || 0;

        if (processingCount > 0 || failedCount > 0) {
          this.initialProcessingTotal = processingCount;
          this.unarchivePollingStatus =
            this.transformStatusToPollingStatus(status);
          this.pollUnarchiveStatusFromProcessing();
        }
      } catch (error) {
        console.error('Failed to check initial unarchive status:', error);
      }
    },
    async unarchiveSelectedContacts() {
      if (!this.selectedContactIds.length) return;

      const confirmed = confirm(
        `Are you sure you want to unarchive ${this.selectedContactIds.length} contact(s)?`
      );

      if (!confirmed) {
        return;
      }

      // Clear existing polling timeout if any
      if (this.unarchivePollingTimeoutId) {
        clearTimeout(this.unarchivePollingTimeoutId);
        this.unarchivePollingTimeoutId = null;
      }

      const contactIdsForUnarchive = [...this.selectedContactIds];

      await this.withLoading(async () => {
        const payload = {
          ids: contactIdsForUnarchive,
        };

        const response = await api.unarchiveContacts(payload);
        const queuedCount = response?.count;

        if (queuedCount && queuedCount > 1) {
          this.unarchivePollingStatus = {
            success: [],
            failed: [],
            total: contactIdsForUnarchive,
            completed_at: null,
          };

          this.$message({
            type: 'success',
            message: 'Contacts are being unarchived. This may take a moment.',
          });

          // Keep selectedContactIds while processing so rows stay visually selected
          await this.pollUnarchiveStatusWithSelectedContacts(
            contactIdsForUnarchive
          );
        } else {
          // Clear status if not polling
          this.unarchivePollingStatus = null;
          if (response?.message) {
            this.$message({ type: 'success', message: response.message });
          } else {
            this.$message({
              type: 'success',
              message: 'Contacts have been unarchived.',
            });
          }
          EventBus.$emit('contacts.segments.refresh');
          await this.fetchContacts(this.currentPage, this.sorting, this.query);
          this.selectedContactIds = [];
        }
      });
    },
    stopPolling() {
      this.clearPollingState(false);
    },
  },
};
</script>

<style scoped>
.filters-form {
  margin-bottom: 2rem;
  margin-top: 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.pagination-wrapper {
  margin-top: 2rem;
}
.xpl-buttons {
  margin-left: 1rem;
}

.table-disabled {
  pointer-events: none;
  opacity: 0.6;
}
</style>
