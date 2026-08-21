<template>
  <div class="palette">
    <div class="palette-heading-row">
      <div class="palette-heading">Components</div>
      <button
        ref="helpTip"
        type="button"
        class="palette-help-tip"
        :aria-label="helpText"
        aria-describedby="palette-help-bubble"
        @mouseenter="openHelp"
        @mouseleave="closeHelp"
        @focus="openHelp"
        @blur="closeHelp"
      >
        <xpl-icon class="palette-help-icon" icon="circle-info" :size="12" />
      </button>
      <Teleport to="body">
        <div
          v-if="helpOpen"
          id="palette-help-bubble"
          class="palette-help-bubble"
          role="tooltip"
          :style="helpStyle"
        >
          <span class="palette-help-arrow" aria-hidden="true"></span>
          {{ helpText }}
        </div>
      </Teleport>
    </div>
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
  CUSTOM_CARD,
  CUSTOM_COLUMNS,
  CUSTOM_DIVIDER,
  CUSTOM_HEADING,
  CUSTOM_IMAGE,
  CUSTOM_SECTION,
  CUSTOM_TEXT,
} from '@/utils/landingPageLayout';

const HELP_TEXT =
  'Drag a component onto the page. Components must sit on a card, which sits on a section. Each row can hold at most two sections. Click a component to edit it on the right.';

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
      helpOpen: false,
      helpStyle: {},
      helpText: HELP_TEXT,
      items: [
        { type: CUSTOM_HEADING, label: 'Heading', icon: 'plus' },
        { type: CUSTOM_TEXT, label: 'Text', icon: 'unordered-list-2' },
        { type: CUSTOM_IMAGE, label: 'Image', icon: 'image' },
        { type: CUSTOM_BUTTON, label: 'Button', icon: 'link' },
        { type: CUSTOM_COLUMNS, label: 'Columns', icon: 'copy' },
        { type: CUSTOM_DIVIDER, label: 'Divider', icon: 'minus' },
        { type: CUSTOM_CARD, label: 'Card', icon: 'copy' },
        { type: CUSTOM_SECTION, label: 'Section', icon: 'image' },
      ],
    };
  },
  methods: {
    openHelp(event) {
      const target = event?.currentTarget || this.$refs.helpTip;
      const rect = target?.getBoundingClientRect?.();
      this.helpStyle = {
        zIndex: 2147483647,
        ...(rect
          ? {
              left: `${Math.max(8, rect.left + rect.width / 2 - 14)}px`,
              top: `${rect.bottom + 10}px`,
            }
          : {}),
      };
      this.helpOpen = true;
    },
    closeHelp() {
      this.helpOpen = false;
    },
    onDragStart(event, type) {
      event.dataTransfer.effectAllowed = 'copyMove';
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
.palette-heading-row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-bottom: 1rem;
}

.palette-heading {
  font-size: 0.75rem;
  line-height: 1;
  color: #617080;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.palette-help-tip {
  display: inline-flex;
  align-items: center;
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  color: #617080;
  cursor: help;
}

.palette-help-icon {
  display: block;
  color: #8b9bac;
}

.palette-help-bubble {
  position: fixed;
  z-index: 2147483647;
  width: max-content;
  max-width: min(18rem, calc(100vw - 1.5rem));
  padding: 0.625rem 0.75rem;
  border: 1px solid #d9e7f0;
  border-radius: 6px;
  background: #fff;
  color: #1d364b;
  font-size: 0.75rem;
  line-height: 1.45;
  text-align: left;
  pointer-events: none;
  box-shadow: 0 8px 24px rgba(29, 54, 75, 0.14);
}

.palette-help-arrow {
  position: absolute;
  top: -5px;
  left: 9px;
  width: 10px;
  height: 10px;
  background: #fff;
  border-top: 1px solid #d9e7f0;
  border-left: 1px solid #d9e7f0;
  transform: rotate(45deg);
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
