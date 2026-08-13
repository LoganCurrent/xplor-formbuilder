<template>
  <div :class="wrapperClass" :style="{ maxWidth }">
    <slot />
  </div>
</template>

<script>
export default {
  name: 'StatBoxesWrapper',
  props: {
    statCount: {
      type: Number,
      required: true,
    },
    containerId: {
      type: String,
      default: null,
    },
  },
  data() {
    return {
      maxWidth: '980px',
    };
  },
  computed: {
    wrapperClass() {
      return this.statCount > 5 ? 'stats-scroll' : 'stats';
    },
  },
  mounted() {
    if (this.containerId) {
      const wrapper = document.querySelector(`#${this.containerId}`);
      if (wrapper) {
        const width = wrapper.getBoundingClientRect().width;
        this.maxWidth = `${width - 50}px`;
      }
    }
  },
};
</script>

<style lang="scss" scoped>
.stats {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
}

.stats-scroll {
  display: grid;
  grid-auto-flow: column;
  overflow-x: scroll;
  height: 200px;
}
</style>
