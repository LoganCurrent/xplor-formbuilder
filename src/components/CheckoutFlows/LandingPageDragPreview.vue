<template>
  <Teleport to="body">
    <div
      v-show="active"
      ref="chip"
      class="lp-drag-preview"
      data-drag-preview
    >
      {{ label }}
    </div>
  </Teleport>
</template>
<script>
const HIDDEN = 'translate(-9999px, -9999px)';

export default {
  name: 'LandingPageDragPreview',
  props: {
    active: {
      type: Boolean,
      default: false,
    },
    label: {
      type: String,
      default: '',
    },
  },
  watch: {
    active: {
      immediate: true,
      handler(value) {
        if (value) {
          this.bind();
          return;
        }
        this.unbind();
        this.hide();
      },
    },
  },
  beforeUnmount() {
    this.unbind();
  },
  methods: {
    bind() {
      window.addEventListener('dragover', this.onDragOver, true);
    },
    unbind() {
      window.removeEventListener('dragover', this.onDragOver, true);
    },
    hide() {
      const el = this.$refs.chip;
      if (el) {
        el.style.transform = HIDDEN;
      }
    },
    onDragOver(event) {
      const el = this.$refs.chip;
      if (!el || typeof event.clientX !== 'number') {
        return;
      }
      el.style.transform = `translate(${event.clientX + 16}px, ${
        event.clientY + 16
      }px)`;
    },
  },
};
</script>
<style scoped>
.lp-drag-preview {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10050;
  pointer-events: none;
  max-width: 16rem;
  padding: 0.5rem 0.75rem 0.5rem 0.85rem;
  overflow: hidden;
  background: #fff;
  border: 1px solid #1589c2;
  border-left-width: 4px;
  border-radius: 6px;
  box-shadow: 0 10px 28px rgba(29, 54, 75, 0.2);
  color: #1d364b;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  text-overflow: ellipsis;
  transform: translate(-9999px, -9999px);
  will-change: transform;
}
</style>
