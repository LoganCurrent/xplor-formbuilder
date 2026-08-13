<template>
  <div>
    <div class="segment-groups-container" v-if="hasCards">
      <div class="segment-groups-header">
        <span>Key segment groups</span>
        <div class="line"></div>

        <Dropdown
          v-if="activeGroupId && hasCards && !isHqAccount"
          :options="dropdownOptions"
          @select="handleRemoveSegmentGroup"
          :segment_id="activeGroupId"
          :segment_uuid="activeGroupId"
        />
      </div>

      <div class="segment-groups-carousel">
        <button
          v-if="showLeftButton"
          class="xpl-button xpl-button--secondary chevron-button"
          @click="prevSlide"
        >
          <ApolloIcon icon="chevron-left" />
        </button>

        <SortableList
          v-model="visibleCards"
          class="segment-groups-draggable"
          :options="{
            animation: 150,
            direction: 'horizontal',
            ghostClass: 'ghost-card',
            draggable: '.segment-group-card',
          }"
          @end="onDragEnd"
        >
          <SegmentGroupCard
            v-for="(card, index) in visibleCards"
            :key="currentSlide + index"
            :color-index="currentSlide + index"
            :title="card.name"
            :count="card.all"
            :type="card.type"
            :groupId="card.id"
            :activeCard="card.id === activeGroupId"
            @setActiveGroup="handleGroupClick"
          />

          <AddSegmentGroupCard
            v-if="!showRightButton"
            @openSegmentGroupSidebar="showSidebar = true"
            class="add-segment-group-card"
          />
        </SortableList>

        <button
          v-if="showRightButton"
          class="xpl-button xpl-button--secondary chevron-button"
          @click="nextSlide"
        >
          <ApolloIcon icon="chevron-right" />
        </button>
      </div>

      <Segments
        :segmentGroupId="activeGroupId"
        :activeColorIndex="activeColorIndex"
        :key="activeGroupId"
      />
    </div>

    <SegmentGroupSidebar
      v-if="showSidebar"
      :isLoading="false"
      :onClose="() => (showSidebar = false)"
      :onAddComplete="handleAddComplete"
    />

    <div v-if="loading" class="loading-container">
      <BBLoader height="0.5rem" width="3rem" />
    </div>

    <EmptySegments
      :onGetStarted="handleGetStarted"
      v-if="!hasCards && !loading"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import SortableList from '@/components/lib/SortableList.vue';
import AddSegmentGroupCard from './AddSegmentGroupCard.vue';
import Dropdown from './DropdownButton.vue';
import EmptySegments from './EmptySegments.vue';
import SegmentGroupCard from './SegmentGroupCard.vue';
import SegmentGroupSidebar from './SegmentGroupSidebar.vue';
import Segments from './Segments.vue';

export default {
  components: {
    SegmentGroupCard,
    AddSegmentGroupCard,
    SegmentGroupSidebar,
    Segments,
    EmptySegments,
    SortableList,
    Dropdown,
  },
  data() {
    return {
      loading: true,
      listGroups: [],
      currentSlide: 0,
      showSidebar: false,
      activeGroupId: null,
      activeColorIndex: 0,
      options: [
        {
          label: 'Remove from dashboard',
          value: 'remove_from_dashboard',
        },
      ],
    };
  },
  mounted() {
    this.fetchListGroups();
    EventBus.$on('segment.linked_with_group', () => {
      this.fetchListGroups(true);
    });
    EventBus.$on('segment.removed_from_group', () => {
      this.fetchListGroups(true);
    });
    EventBus.$on('segment.refreshed', () => {
      this.fetchListGroups(true);
    });
  },
  computed: {
    totalCards() {
      return this.listGroups.length;
    },
    hasCards() {
      return this.totalCards > 0;
    },
    visibleCards: {
      get() {
        return this.listGroups.slice(this.currentSlide, this.currentSlide + 5);
      },
      set() {
        // This allows v-model to work with draggable
        // but we'll update the full array in onDragEnd
      },
    },
    showLeftButton() {
      return this.totalCards > 4 && this.currentSlide > 0;
    },
    showRightButton() {
      return (
        this.totalCards >= 5 && this.currentSlide + 5 < this.totalCards + 1
      );
    },
    dropdownOptions() {
      return this.options.map((c) => ({
        ...c,
        loading: this.loading,
        disabled: this.loading,
      }));
    },
    isHqAccount() {
      return this.$store.getters.isHQ;
    },
  },
  methods: {
    handleGetStarted() {
      this.showSidebar = true;
    },
    fetchListGroups(skipActiveGroup = false) {
      this.loading = true;
      return api
        .getKeySegmentGroups()
        .then((response) => {
          this.listGroups = response.list_groups;
          if (response?.list_groups?.length === 0) {
            this.activeGroupId = null;
          }
          if (response?.list_groups?.length > 0 && !skipActiveGroup) {
            this.activeGroupId = response.list_groups[0].id;
            this.activeColorIndex = 0;
            if (
              this.currentSlide > 0 &&
              this.totalCards - 4 < this.currentSlide
            ) {
              this.currentSlide =
                this.totalCards - 4 < 0 ? 0 : this.totalCards - 4;
            } else {
              this.currentSlide =
                this.currentSlide === 0 ? 0 : this.currentSlide - 1;
            }
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    prevSlide() {
      if (this.currentSlide > 0) {
        this.currentSlide--;
      }
    },
    nextSlide() {
      if (this.currentSlide + 5 < this.totalCards + 1) {
        this.currentSlide++;
      }
    },
    handleGroupClick(groupId) {
      this.activeGroupId = groupId;
      const groupIndex = this.listGroups.findIndex(
        (group) => group.id === groupId
      );
      if (groupIndex !== -1) {
        this.activeColorIndex = groupIndex;
      }
    },
    handleAddComplete() {
      this.fetchListGroups(true).then(() => {
        const allGroups = this.listGroups || [];
        const lastGroup = allGroups[allGroups?.length - 1];
        if (lastGroup) {
          this.activeGroupId = lastGroup.id;
          this.activeColorIndex = allGroups?.length - 1;
        }
        this.showSidebar = false;
      });
    },
    onDragEnd(evt) {
      const oldIndex = this.currentSlide + evt.oldIndex;
      const newIndex = this.currentSlide + evt.newIndex;
      if (oldIndex === newIndex) return;

      const previousFirstId = this.listGroups[0]?.id;
      const updatedGroups = [...this.listGroups];
      const [movedItem] = updatedGroups.splice(oldIndex, 1);
      updatedGroups.splice(newIndex, 0, movedItem);

      const orderPayload = {};
      updatedGroups.forEach((group, index) => {
        orderPayload[group.uuid] = index + 1;
      });

      this.listGroups = updatedGroups;

      const newFirstId = updatedGroups[0]?.id;
      if (
        newFirstId != null &&
        newFirstId !== previousFirstId &&
        this.activeGroupId === previousFirstId
      ) {
        this.activeGroupId = newFirstId;
        this.activeColorIndex = 0;
      } else {
        const idx = updatedGroups.findIndex((g) => g.id === this.activeGroupId);
        if (idx !== -1) this.activeColorIndex = idx;
      }

      api
        .updateSegmentGroupOrder({ order: orderPayload })
        .then(() => {
          this.$message({
            type: 'success',
            message: 'Segment group order updated successfully.',
          });
        })
        .catch((err) => {
          this.$message({
            type: 'error',
            message: err,
            caption: 'Failed to update order',
          });
          this.fetchListGroups();
        });
    },
    async handleRemoveSegmentGroup() {
      if (!this.activeGroupId) {
        return;
      }
      try {
        this.loading = true;
        await api.updateDashboard({
          visible_ids: [],
          hidden_ids: [this.activeGroupId],
        });
        this.fetchListGroups();
        this.loading = false;

        if (this.listGroups.length > 0) {
          this.activeGroupId = this.listGroups[0].id;
        } else {
          this.activeGroupId = null;
        }
      } catch (err) {
        this.loading = false;
        this.$message({ type: 'error', message: err });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.segment-groups-container {
  display: flex;
  flex-direction: column;
  padding-top: 1rem;
  position: relative;
  overflow-x: visible;
}

.segment-groups-carousel {
  display: flex;
  gap: 0.5rem;
  padding: 1.5rem 0 0 0;
  position: relative;
}

.segment-groups-draggable {
  display: flex;
  gap: 0.5rem;
  flex: 1;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 150px;
}

.chevron-button {
  background-color: var(--xpl-color-gray-100);
  border-radius: 8px;
  height: 122px;
  width: 40px;
  border: none;
  background: var(--xpl-color-background-lm);
  margin: auto 0;

  margin-left: 0.3rem;
  margin-right: 0.3rem;
}

.chevron-button:hover {
  background-color: var(--xpl-color-gray-100);
  border-radius: 8px;
}

.segment-groups-header {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--xpl-size-font-title-1);
  gap: 20px;
  padding-right: 0.5rem;
}

.line {
  flex: 1;
  height: 1px;
  background-color: #e1e2e8;
}

.ghost-card {
  opacity: 0.5;
  background: #f7fafc;
  border: 1px dashed #cbd5e0;
}
</style>
