<template>
  <div class="palette">
    <div class="palette-heading">Components</div>
    <p class="palette-help">
      Drag a component between fields. Double-click heading, text, or button
      copy to edit.
    </p>
    <button
      v-for="item in items"
      :key="item.type"
      type="button"
      class="palette-item"
      :class="{ armed: armedType === item.type }"
      draggable="true"
      @dragstart="onDragStart($event, item.type)"
      @click="arm(item.type)"
    >
      <ApolloIcon :icon="item.icon" :size="16" />
      <span>{{ item.label }}</span>
    </button>
  </div>
</template>
<script>
import {
  CUSTOM_BUTTON,
  CUSTOM_COLUMNS,
  CUSTOM_DIVIDER,
  CUSTOM_HEADING,
  CUSTOM_IMAGE,
  CUSTOM_TEXT,
} from '@/utils/landingPageLayout';

export default {
  name: 'LandingPageDesignPalette',
  props: {
    armedType: {
      type: String,
      default: null,
    },
  },
  data() {
    return {
      items: [
        { type: CUSTOM_HEADING, label: 'Heading', icon: 'plus' },
        { type: CUSTOM_TEXT, label: 'Text', icon: 'unordered-list-2' },
        { type: CUSTOM_IMAGE, label: 'Image', icon: 'image' },
        { type: CUSTOM_BUTTON, label: 'Button', icon: 'link' },
        { type: CUSTOM_COLUMNS, label: 'Columns', icon: 'copy' },
        { type: CUSTOM_DIVIDER, label: 'Divider', icon: 'minus' },
      ],
    };
  },
  methods: {
    onDragStart(event, type) {
      event.dataTransfer.effectAllowed = 'copy';
      event.dataTransfer.setData('text/plain', type);
      if (typeof event.dataTransfer.setDragImage === 'function') {
        const node = document.createElement('div');
        node.style.cssText =
          'position:absolute;top:-9999px;width:1px;height:1px;overflow:hidden;';
        document.body.appendChild(node);
        try {
          event.dataTransfer.setDragImage(node, 0, 0);
        } catch {
          // jsdom does not implement setDragImage
        }
        window.setTimeout(() => {
          node.remove();
        }, 0);
      }
      this.$emit('drag-start', type);
    },
    arm(type) {
      this.$emit('arm', type);
    },
  },
};
</script>
<style lang="scss" scoped>
.palette-heading {
  font-size: 0.75rem;
  line-height: 1.33;
  color: #617080;
  margin-bottom: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.palette-help {
  font-size: 0.75rem;
  color: #8b9bac;
  margin-bottom: 1rem;
  line-height: 1.4;
}

.palette-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  margin-bottom: 0.5rem;
  padding: 0.625rem 0.75rem;
  border: 1px solid #d9e7f0;
  border-radius: 4px;
  background: #fff;
  cursor: grab;
  font-size: 0.875rem;
  color: #1d364b;
  text-align: left;
}

.palette-item:hover,
.palette-item.armed {
  border-color: #1589c2;
  background: #f3f9fc;
}
</style>
