<template>
  <div :class="['item', isActive ? 'active' : '']" @click="handleClick">
    <slot></slot>
  </div>
</template>

<script>
import eventBus from '@/event-bus';

export default {
  props: {
    isActive: {
      type: Boolean,
      required: true,
    },
    value: {
      type: String,
      required: true,
    },
  },
  methods: {
    handleClick() {
      eventBus.$emit('tab_item.selected', this.value);
    },
  },
};
</script>

<style scoped>
.item {
  display: flex;
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.375rem;
  padding-bottom: 0.375rem;
  font-size: 0.875rem;
  color: #2e4457;
  transition: all 150ms ease-in-out;
  border-radius: 6px;
  margin-bottom: 0.375rem;
}
.item:hover,
.item.active {
  cursor: pointer;
  background-color: var(--xpl-color-secondary-bg-lm);
}

.item.active {
  font-weight: 700;
}

.item .count {
  margin-left: auto;
  color: #617080;
}
</style>
