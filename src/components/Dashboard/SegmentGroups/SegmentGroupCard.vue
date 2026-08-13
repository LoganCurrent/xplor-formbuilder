<template>
  <div
    class="xpl-data-card segment-group-card"
    @click="setActiveGroup('campaigns')"
    :class="[colorClass, { active: activeCard }]"
  >
    <div class="xpl-data-card__header">
      <span class="card-text">{{ title }}</span>
      <xpl-tooltip
        :text="`This is a unique count of contacts in ${title}`"
        position="top-right"
        hide-arrow="false"
      >
        <xpl-icon icon="circle-info" :size="16" />
      </xpl-tooltip>
      <div class="drag-icon">
        <span v-for="n in 6" :key="n" class="dot"></span>
      </div>
    </div>

    <div class="customers-number">{{ count }}</div>
    <span class="customers-title">Unique Customers</span>
  </div>
</template>

<script>
export default {
  props: [
    'title',
    'count',
    'type',
    'growth',
    'colorIndex',
    'groupId',
    'activeCard',
  ],
  emits: ['setActiveGroup'],
  data() {
    return {
      activeCardId: null,
    };
  },
  computed: {
    colorClass() {
      const colors = ['green', 'pink', 'yellow', 'red', 'blue'];
      const index = this.colorIndex % colors.length;
      return `border-${colors[index]}`;
    },
  },
  methods: {
    setActiveGroup() {
      this.$emit('setActiveGroup', this.groupId);
      this.activeCardId = this.groupId;
    },
  },
};
</script>

<style lang="scss" scoped>
.xpl-data-card {
  cursor: pointer;
  flex-direction: column;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  border-width: 10px 1px 1px 1px;
  position: relative;
  max-width: 270px;
}

.xpl-data-card__header {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: var(--xpl-size-font-title-5);
  color: var(--xpl-color-gray-900);
  line-height: 1;
}

.drag-icon {
  width: 6px;
  height: 10px;
  display: grid;
  grid-template-columns: repeat(2, 2px);
  grid-template-rows: repeat(3, 2px);
  grid-gap: 2px;
  cursor: grab;
  margin-left: auto;
}

.drag-icon:active {
  cursor: grabbing;
}

.dot {
  width: 2px;
  height: 2px;
  border-radius: 0.5px;
  background-color: #292632;
}

.xpl-data-card:not(.active) {
  border-bottom: 1px solid var(--xpl-color-gray-300);
}

.xpl-data-card.active {
  border-bottom: none;
  z-index: 2;
}

.customers-number {
  font-size: 40px;
  line-height: 1.2;
}
.customers-title {
  color: #6a6d7d;
  font-size: var(--xpl-size-font-callout);
}

.card-text {
  line-height: 1.45;
  color: var(--xpl-color-gray-900);
  font-size: var(--xpl-size-font-title-5);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.border-green {
  border-top-color: var(--xpl-color-green-200);
}

.border-pink {
  border-top-color: var(--xpl-color-pink-400);
}

.border-yellow {
  border-top-color: var(--xpl-color-yellow-200);
}

.border-red {
  border-top-color: var(--xpl-color-orange-600);
}

.border-blue {
  border-top-color: var(--xpl-color-purple-700);
}

.info-icon {
  font-size: 1rem;
  color: #292632;
  line-height: 0.5;
}

.active {
  border-bottom: 1px solid white;
  z-index: 1;
}
</style>
