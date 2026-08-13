<template>
  <div>
    <div class="main-wrapper" :style="wrapperStyle" v-if="!loading">
      <div v-if="isHqAccount" class="header-container">
        <SearchBar
          v-model="searchQuery"
          :placeholder="'Search'"
          @search="handleSearch"
          style="width: 670px"
        />

        <div class="sort-container">
          <DropdownButton
            label="Sort by"
            :onClick="handleSortSelection"
            :isVisible="true"
            :dropdownValues="sortOptions"
            :selectedValue="selected_sort"
          />
          <Dropdown :options="options" @select="handleDropdownAction" />
        </div>
      </div>
      <!-- Non-HQ Account View -->
      <div class="wrapper" v-if="!isHqAccount">
        <SegmentList
          :segments="segments"
          :segment-group-id="segmentGroupId"
          @refetch-segments="getSegments"
          @update-segment="updateSingleSegment"
          @update-orders="updateOrders"
          :is-hq-synced="false"
          :is-hq-only="false"
        />
      </div>

      <!-- HQ Account View -->
      <template v-if="isHqAccount">
        <div
          class="content-container"
          :class="{ 'search-loading': searchLoading }"
        >
          <!-- Search Loading Overlay -->
          <div v-if="searchLoading" class="search-loading-overlay">
            <BBLoader height="0.5rem" width="3rem" />
          </div>

          <!-- HQ-Synced Segments -->
          <div v-if="hq_synced_segments.length" class="hq-section">
            <h3 class="xpl-text-title-3">HQ-Synced Segments</h3>
            <div>
              <SegmentList
                :segments="hq_synced_segments"
                :segment-group-id="segmentGroupId"
                :is-hq-synced="true"
                :is-hq-only="false"
                @refetch-segments="getSegments"
                @update-segment="
                  (segment) => updateSingleSegment(segment, 'hq-synced')
                "
                @update-orders="updateOrders"
              />
            </div>
          </div>

          <!-- HQ-Only Segments -->
          <div
            v-if="hq_only_segments.length"
            :class="{
              'hq-section': true,
              'space-out': hq_synced_segments.length,
            }"
          >
            <h3 class="xpl-text-title-3">HQ-Only Segments</h3>
            <div>
              <SegmentList
                :segments="hq_only_segments"
                :segment-group-id="segmentGroupId"
                :is-hq-synced="false"
                :is-hq-only="true"
                @refetch-segments="getSegments"
                @update-segment="
                  (segment) => updateSingleSegment(segment, 'hq-only')
                "
                @update-orders="updateOrders"
              />
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- Loading State -->
    <div class="wrapper empty-state" v-if="loading">
      <BBLoader height="0.5rem" width="3rem" />
    </div>
  </div>
</template>

<script>
import {
  getHQSegments,
  getSegmentsWithContacts,
  updateDashboard,
  updateSegmentGroupOrders,
} from '@/api';
import EventBus from '@/event-bus';
import DropdownButton from '@/components/lib/DropdownButton.vue';
import Dropdown from '../SegmentGroups/DropdownButton.vue';
import SegmentList from './SegmentList.vue';
import SearchBar from '@/components/Campaigns/Campaign/Shared/SearchBar.vue';

export default {
  props: ['segmentGroupId', 'activeColorIndex'],
  components: {
    SegmentList,
    DropdownButton,
    Dropdown,
    SearchBar,
  },
  data() {
    return {
      segments: [],
      loading: true,
      searchLoading: false,
      hq_synced_segments: [],
      hq_only_segments: [],
      selected_sort: null,
      searchQuery: null,
      sortOptions: [
        { label: 'Alphabetically', value: 'alphabetical' },
        { label: 'Size - high to low', value: 'size_high_to_low' },
        { label: 'Size - low to high', value: 'size_low_to_high' },
      ],
      options: [
        {
          label: 'Go to segment group',
          value: 'go_to_segment',
        },
        {
          label: 'Remove from dashboard',
          value: 'remove_group',
        },
      ],
    };
  },
  mounted() {
    this.getSegments();
    EventBus.$on('segment.linked_with_group', (segment) => {
      if (segment) {
        this.segments.push(segment);
      }
    });
  },
  methods: {
    async getSegments(isSearch = false) {
      try {
        if (isSearch) {
          this.searchLoading = true;
        } else {
          this.loading = true;
        }

        if (this.isHqAccount) {
          const response = await getHQSegments(
            this.segmentGroupId ?? '',
            this.selected_sort,
            this.searchQuery
          );
          this.hq_synced_segments = response.hq_synced_segments;
          this.hq_only_segments = response.hq_only_segments;
        } else {
          const response = await getSegmentsWithContacts(
            this.segmentGroupId ?? ''
          );
          this.segments = response?.segments_with_contacts ?? [];
        }
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        if (isSearch) {
          this.searchLoading = false;
        } else {
          this.loading = false;
        }
      }
    },
    handleSortSelection(value) {
      this.selected_sort = value.value;
      this.getSegments(this.isHqAccount);
    },
    handleSearch(query) {
      this.searchQuery = query || '';
      this.getSegments(true);
    },
    updateSingleSegment(updatedSegment, segmentType = null) {
      if (this.isHqAccount && segmentType) {
        if (segmentType === 'hq-synced') {
          this.hq_synced_segments = this.hq_synced_segments.map((segment) =>
            segment.uuid === updatedSegment.uuid ? updatedSegment : segment
          );
        } else if (segmentType === 'hq-only') {
          this.hq_only_segments = this.hq_only_segments.map((segment) =>
            segment.uuid === updatedSegment.uuid ? updatedSegment : segment
          );
        }
      } else {
        this.segments = this.segments.map((segment) =>
          segment.uuid === updatedSegment.uuid ? updatedSegment : segment
        );
      }
    },
    async updateOrders(payload) {
      const fromLegacy = Array.isArray(payload);
      const reordered = fromLegacy ? payload : payload?.segments;

      if (Array.isArray(reordered) && reordered.length) {
        this.segments = [...reordered];
      }

      if (!this.segments.length) {
        return;
      }

      const orders = this.segments.map((item, index) => ({
        id: item.id,
        order: index + 1,
      }));

      await updateSegmentGroupOrders({
        orders,
        group_id: this.segmentGroupId,
      })
        .then(() =>
          this.$message({
            type: 'success',
            message: 'Segment order updated successfully.',
          })
        )
        .catch((err) => this.$message({ type: 'error', message: err }));
    },
    handleDropdownAction(option) {
      if (option.value === 'go_to_segment') {
        this.$router.push(`/contacts/lists?group=${this.segmentGroupId}`);
      } else if (option.value === 'remove_group') {
        this.handleRemoveSegmentGroup();
      }
    },
    async handleRemoveSegmentGroup() {
      if (!this.segmentGroupId) {
        return;
      }
      try {
        this.loading = true;
        await updateDashboard({
          visible_ids: [],
          hidden_ids: [this.segmentGroupId],
        });
        EventBus.$emit('segment.removed_from_group');
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
  },
  computed: {
    wrapperStyle() {
      const colors = [
        '#F0FFFA', // Light Green for index 0
        '#FFFAFE', // Light Pink for index 1
        '#FBFFE4', // Light Yellow for index 2
        '#FEF7F3', // Light Red for index 3
        '#F7F3FF', // Light Blue for index 4
      ];
      const dynamicColor = colors[this.activeColorIndex % colors.length];
      return {
        background: `linear-gradient(97.02deg, #ffffff 44.52%, ${dynamicColor} 99.52%)`,
      };
    },
    isHqAccount() {
      return this.$store.getters.isHQ;
    },
  },
};
</script>

<style lang="scss" scoped>
.main-wrapper {
  padding: 20px;
  border: 1px solid var(--border-default, #e1e2e8);
  min-height: 460px;
  border-radius: 0 8px 8px 8px;
  margin-top: -1px; /* Important! closes the visual gap */
  z-index: 1;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.header-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.content-container {
  position: relative;
}

.search-loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 10;
  border-radius: 8px;
}

.sort-container {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;

  :deep(.move-to) {
    margin: 0;
  }
  :deep(.left-space) {
    margin: 0;
  }
}

.hq-section {
  h3 {
    margin-bottom: 1rem;
  }
}

.space-out {
  margin-top: 2rem;
}

.empty-state {
  grid-template-columns: none;
  justify-items: center;
  align-items: center;

  img {
    width: 20%;
  }
}
</style>
