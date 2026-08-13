<template>
  <div class="wrapper">
    <SortableList
      v-model="localSegments"
      tag="div"
      class="draggable-contents"
      :options="draggableOptions"
      @end="handleDragEnd"
      :disabled="isHqSynced || isHqOnly"
    >
      <Segment
        v-for="segment in localSegments"
        :key="segment.uuid"
        :segment="segment"
        :isHqSyncedSegment="isHqSynced"
        :isHqOnlySegment="isHqOnly"
        @refetchSegments="$emit('refetch-segments')"
        @updateSegment="$emit('update-segment', $event)"
      />
    </SortableList>

    <AddSegmentCard
      v-if="!isHqSynced && !isHqOnly"
      :group_id="segmentGroupId"
      data-testid="add-segment-card"
    />
  </div>
</template>

<script>
import SortableList from '@/components/lib/SortableList.vue';
import AddSegmentCard from './AddSegmentCard.vue';
import Segment from './Segment.vue';

export default {
  name: 'SegmentList',
  props: {
    segments: {
      type: Array,
      default: () => [],
    },
    segmentGroupId: {
      type: [String, Number],
      default: null,
    },
    isHqSynced: Boolean,
    isHqOnly: Boolean,
  },
  components: {
    SortableList,
    Segment,
    AddSegmentCard,
  },
  emits: ['refetch-segments', 'update-segment', 'update-orders'],
  data() {
    return {
      localSegments: [],
      draggableOptions: {
        animation: 150,
        direction: 'horizontal',
        ghostClass: 'drag-ghost',
      },
    };
  },
  watch: {
    segments: {
      handler(segments) {
        if (!Array.isArray(segments) || !segments.length) {
          this.localSegments = [];
          return;
        }
        let savedSegment = [];
        try {
          savedSegment = JSON.parse(
            sessionStorage.getItem(this.orderStorageKey) || '[]'
          );
        } catch {
          /* ignore corrupt session */
        }
        if (!Array.isArray(savedSegment) || !savedSegment.length) {
          this.localSegments = [...segments];
          return;
        }
        const byUuid = new Map(segments.map((s) => [s.uuid, s]));
        this.localSegments = [
          ...savedSegment.map((uuid) => byUuid.get(uuid)).filter(Boolean),
          ...segments.filter((s) => !savedSegment.includes(s.uuid)),
        ];
      },
      deep: true,
      immediate: true,
    },
  },
  computed: {
    orderStorageKey() {
      return `segment-order-${this.segmentGroupId}-${this.isHqSynced}-${this.isHqOnly}`;
    },
  },
  methods: {
    handleDragEnd() {
      sessionStorage.setItem(
        this.orderStorageKey,
        JSON.stringify(this.localSegments.map((s) => s.uuid))
      );
      this.$emit('update-orders', {
        segments: [...this.localSegments],
      });
    },
  },
};
</script>

<style lang="scss" scoped>
.draggable-contents {
  display: contents;

  .drag-ghost {
    opacity: 0.5;
    background: #f7fafc;
    border: 1px dashed #cbd5e0;
  }
}
.wrapper {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}
</style>
