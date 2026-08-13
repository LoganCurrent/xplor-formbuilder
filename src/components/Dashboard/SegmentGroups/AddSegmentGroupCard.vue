<template>
  <div
    class="xpl-data-card add-segment-card"
    @click="$emit('openSegmentGroupSidebar')"
  >
    <div class="add-segment-card__content">
      <ApolloIcon icon="plus" class="segment-card__icon" />
    </div>
  </div>
</template>

<script>
export default {
  emits: ['openSegmentGroupSidebar'],
};
</script>

<style lang="scss" scoped>
.xpl-data-card {
  background-color: transparent;
  border-radius: 10px;
  border: 2px dashed #e1e2e8;
  transition: opacity 200ms;
  min-height: 133px;
  max-width: 270px;

  &:hover {
    border: 2px dashed var(--xpl-color-purple-600);
    z-index: 2;
    cursor: pointer;

    .segment-card__icon {
      color: var(--xpl-color-purple-600);
    }
  }
}

.add-segment-card__content {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.segment-card__icon {
  font-size: 24px;
  color: #ebe5ff;
}
</style>
