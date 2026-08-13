<template>
  <xpl-toolbar v-show="show">
    <xpl-button
      v-for="(button, index) in visibleButtons"
      :key="index"
      slot="actions-right"
      :variant="button.variant || 'secondary'"
      :state="button.state || 'neutral'"
      size="sm"
      @click="() => button.onClick && button.onClick()"
      :disabled="button.disable"
    >
      <xpl-icon :icon="button.icon" />
      {{ button.text }}
    </xpl-button>
  </xpl-toolbar>
</template>

<script>
export default {
  props: {
    show: Boolean,
    buttons: {
      type: Array,
      required: true,
      default: () => [],
    },
    selected: {
      type: Number,
      default: 0,
    },
  },
  watch: {
    selected(newVal) {
      this.updateSelectedCount(newVal);
    },
  },
  methods: {
    updateSelectedCount(count) {
      const toolbar = this.$el.querySelector('.toolbar');
      if (!toolbar) return;
      const item = toolbar.querySelector('.selected-item-count');
      if (item) {
        item.textContent = `${count} Selected`;
      }
    },
  },
  computed: {
    visibleButtons() {
      return this.buttons.filter((button) => button.show !== false);
    },
  },
};
</script>

<style scoped>
.xpl-toolbar ::v-deep p {
  margin-top: 1rem;
}
.xpl-toolbar ::v-deep .toolbar {
  margin-bottom: 0;
}
</style>
