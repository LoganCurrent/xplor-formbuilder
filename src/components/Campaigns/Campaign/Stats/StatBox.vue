<template>
  <div
    data-test-stat
    :class="['stat', currentStat === type && 'show', 'aggregate-card']"
    @click.prevent="showStat(type)"
  >
    <xpl-data-card
      :stat="totalNumber === '0' || !totalNumber ? '-' : totalNumber"
      :detail="description"
      :class="disabled ? 'disabled' : 'clickable'"
    >
      <div slot="title" class="box-title">
        <div data-test-stat-box-title>{{ title }}</div>
        <xpl-tooltip
          v-if="tooltip"
          :text="tooltip"
          :position="isBottomTooltip ? 'bottom-middle' : 'top-middle'"
          data-test-tooltip
        >
          <xpl-icon
            data-test-stat-box-icon
            icon="circle-info"
            size="16"
            background-color="none"
          ></xpl-icon>
        </xpl-tooltip>
      </div>
    </xpl-data-card>
  </div>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: [
    'totalNumber',
    'type',
    'currentStat',
    'title',
    'description',
    'tooltip',
    'isBottomTooltip',
    'disabled',
  ],
  methods: {
    showStat(type) {
      EventBus.$emit('campaign.change.stat', type);
    },
  },
};
</script>
<style lang="scss" scoped>
.stat:hover,
.stat.show .xpl-data-card {
  border-color: var(--xpl-color-secondary-lm);
  background-color: var(--xpl-color-secondary-bg-lm);
}

.disabled {
  cursor: default;
}
.clickable {
  cursor: pointer;
}

.stat:last-child {
  margin-right: 0;
}

.stat {
  flex: 1;
  margin-right: 0.7rem;
  width: 220px;
}

.xpl-data-card {
  flex-grow: 1;
  flex-basis: auto;
  border: 1px solid #e1e2e8;
  height: 100%;
}

::v-deep(dd) {
  margin-bottom: 0;
}

::v-deep(abbr) {
  color: #6923f4;
  font-size: 32px;
}

::v-deep(header) {
  font-weight: 500;
  flex-direction: row-reverse;
}

.aggregate-card {
  ::v-deep(header) {
    font-weight: 400;
  }
  ::v-deep(abbr) {
    color: #000000;
    font-weight: 600;
    font-size: 24px;
  }
  ::v-deep(.xpl-data-card-stat) {
    padding-bottom: 10px;
  }
}

.box-title {
  display: flex;
  align-items: center;
  height: 44px;
  div {
    padding-bottom: 2px;
  }
}
</style>
