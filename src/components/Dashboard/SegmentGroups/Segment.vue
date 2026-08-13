<template>
  <div class="xpl-data-card card-wrapper" v-if="!isLoading">
    <div
      :class="{
        'wrapper header-wrapper': true,
        'header-wrapper-v2': isHqSyncedSegment,
      }"
    >
      <div class="title-wrapper">
        <div class="wrapper-name">
          <p class="title">{{ segment.name }}</p>
          <xpl-tooltip
            :text="`Last updated ${formatDate(latestUpdatedDate)}`"
            position="bottom-middle"
            hide-arrow="false"
          >
            <xpl-icon icon="circle-info" :size="16"></xpl-icon>
          </xpl-tooltip>
        </div>

        <p class="contacts_number">{{ segment.contact_count }}</p>
        <p class="subtitle">Customers</p>

        <xpl-badge variant="inactive" v-if="isHqSyncedSegment">
          {{ segment?.child_accounts_count }}
          {{ segment?.child_accounts_count === 1 ? 'Account' : 'Accounts' }}
          synced
        </xpl-badge>
      </div>

      <xpl-icon
        v-if="this.$store.getters.isHQ"
        @click="handleGoToSegment()"
        icon="chevron-right"
        size="16"
        class="chevron-icon"
        test-chevron-icon
      ></xpl-icon>
      <Dropdown
        :options="options"
        @select="handleDropdownAction"
        v-else
        test-dropdown
      />
    </div>

    <div v-if="emptyState()" class="segment-customer-wrapper image-wrapper">
      <img
        src="https://assets.brandbot.com/public/empty-states/contact-list.svg"
        class="image"
      />
      <h3>You have no contacts in this segment.</h3>
    </div>

    <div class="segment-customer-wrapper" @scroll="handleScroll">
      <SegmentCustomer
        v-for="contact in displayedData"
        :key="contact.id"
        :data="contact"
        :isHqSyncedSegment="isHqSyncedSegment"
        :isHqOnlySegment="isHqOnlySegment"
      />
      <div v-if="isLoadingMore" class="loading-more">
        <BBLoader height="0.5rem" width="3rem" />
      </div>
    </div>
  </div>
  <div v-else class="xpl-data-card card-wrapper loader-wrapper">
    <BBLoader height="0.5rem" width="3rem" />
  </div>
</template>

<script>
import { getSegmentsWithContactsById, removeSegmentFromGroup } from '@/api';
import EventBus from '@/event-bus';
import { useInfiniteScroll } from '@/utils/useInfiniteScroll';
import { isEmpty } from 'lodash';
import moment from 'moment-timezone';
import { computed } from 'vue';
import SegmentCustomer from './SegmentCustomer.vue';
import Dropdown from './DropdownButton.vue';

export default {
  props: ['segment', 'isHqSyncedSegment', 'isHqOnlySegment'],
  components: {
    SegmentCustomer,
    Dropdown,
  },
  emits: ['refetchSegments', 'updateSegment'],
  data() {
    return {
      options: [
        {
          label: 'Go to segment',
          value: 'go_to_segment',
        },
        {
          label: 'Refresh segment',
          value: 'refresh_segment',
        },
        {
          label: 'Remove from group',
          value: 'remove_group',
        },
      ],
      isLoading: false,
    };
  },
  setup(props) {
    // Create a computed ref for the data that will be used by infinite scroll
    const renderData = computed(() => {
      if (props.isHqSyncedSegment) {
        return props.segment?.child_accounts ?? [];
      } else return props.segment?.contacts ?? [];
    });

    const { displayedData, isLoadingMore, handleScroll } = useInfiniteScroll(
      renderData,
      {
        itemsPerPage: 10,
        scrollThreshold: 50,
        loadingDelay: 300,
      }
    );

    return {
      displayedData,
      isLoadingMore,
      handleScroll,
      renderData,
    };
  },
  methods: {
    handleCustomerClick(uuid) {
      this.$router.push(`contacts/${uuid}`);
    },
    handleGoToSegment() {
      const segment_uuid = this.segment.uuid;
      this.$router.push('/contacts/lists/' + segment_uuid);
    },
    handleDropdownAction(option) {
      const segment_uuid = this.segment.uuid;
      const segment_id = this.segment.id;
      if (option.value === 'go_to_segment') {
        this.$router.push('/contacts/lists/' + segment_uuid);
      } else if (option.value === 'remove_group') {
        this.removeSegment(segment_id);
      }
      // TODO: Handle HQ synced segment refresh in different ticket
      else if (option.value === 'refresh_segment' && !this.isHqSyncedSegment) {
        this.refreshSegment(segment_uuid);
      }
    },
    emptyState() {
      return isEmpty(this.renderData);
    },
    removeSegment(segmentId) {
      removeSegmentFromGroup(segmentId)
        .then((res) => {
          this.$message({ type: 'success', message: res.message });
          this.$emit('refetchSegments');
          EventBus.$emit('segment.removed_from_group');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    formatDate(date) {
      return this.$filters.humanDateLocalTimeTz(date);
    },
    async refreshSegment(uuid) {
      try {
        this.isLoading = true;
        const response = await getSegmentsWithContactsById(uuid);
        this.$emit('updateSegment', response?.segment_with_contacts);
        this.isLoading = false;
        EventBus.$emit('segment.refreshed');
      } catch (e) {
        this.isLoading = false;
        this.$message({ type: 'error', message: e });
      }
    },
  },
  computed: {
    latestUpdatedDate() {
      if (this.isHqSyncedSegment && this.segment?.child_accounts?.length > 0) {
        const hqTimestamp =
          this.segment.updated_at?.date || this.segment.updated_at;
        const allTimestamps = [
          hqTimestamp,
          ...this.segment.child_accounts.map((child) => child.updated_at),
        ];

        const oldestTimestamp = allTimestamps.reduce((oldest, current) => {
          return moment(current).isBefore(moment(oldest)) ? current : oldest;
        });
        return oldestTimestamp;
      }

      return this.segment.updated_at?.date || this.segment.updated_at;
    },
  },
};
</script>

<style lang="scss" scoped>
.wrapper {
  display: flex;
  width: 100%;
  flex-direction: row;
  justify-content: space-between;
  align-items: flex-start;
}

.wrapper-name {
  display: flex;
  align-items: center;
  gap: 6px;
  xpl-icon {
    cursor: pointer;
  }
}

.header-wrapper {
  min-height: 76px;
  margin-bottom: 1rem;
  max-height: 76px;
}

.header-wrapper-v2 {
  min-height: 100px;
  max-height: 100px;
}

.title-wrapper {
  width: calc(100% - 40px);
}

.title {
  font-weight: 500;
  font-size: 16px;

  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}

.contacts_number {
  font-weight: 600;
  font-size: 24px;
  line-height: 36px;
}

.subtitle {
  font-weight: 400;
  color: #6a6d7d;
}

p {
  margin: 0;
}

.card-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 100%;
  max-height: 420px;
  min-height: 420px;
  border-width: 1px;
}

.segment-customer-wrapper {
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: scroll;
}

.image {
  width: 70%;
}

.image-wrapper {
  align-items: center;
}

xpl-icon {
  cursor: pointer;
}

.loader-wrapper {
  align-items: center;
  justify-content: center;
}

.loading-more {
  display: flex;
  justify-content: center;
  padding: 1rem 0;
}

:deep(.xpl-badge) {
  margin-top: 0.5rem !important;
}

.chevron-icon {
  cursor: pointer;
  margin-top: 5px;
}
</style>
