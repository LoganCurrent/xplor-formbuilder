<template>
  <div v-if="showSkeletonLoading" style="position: relative">
    <xpl-button
      :link="props.link || false"
      :variant="props.variant"
      :size="props.size"
      :text="props.text"
      :state="props.state"
      :sentiment="props.sentiment"
      :type="nativeButtonType"
      :disabled.attr="isDisabled ? 'true' : undefined"
      :full-width="props.fullWidth"
      :icon-only="props.iconOnly"
      @click.prevent="clickForwarder.click"
    >
      <div class="spinner" v-show="isLoading"></div>
      <slot></slot>
    </xpl-button>
    <ApolloSkeletonOverlay />
  </div>
  <xpl-button
    v-else
    :link="props.link || false"
    :variant="props.variant"
    :size="props.size"
    :text="props.text"
    :state="props.state"
    :sentiment="props.sentiment"
    :type="nativeButtonType"
    :disabled.attr="isDisabled ? 'true' : undefined"
    :full-width="props.fullWidth"
    :icon-only="props.iconOnly"
    @click.prevent="clickForwarder.click"
  >
    <div class="spinner" v-show="isLoading"></div>
    <slot></slot>
  </xpl-button>
</template>
<script setup>
import { computed } from 'vue';
import ApolloSkeletonOverlay from './ApolloSkeletonOverlay.vue';
const props = defineProps([
  'link',
  'type',
  'variant',
  'size',
  'disabled',
  'state',
  'sentiment',
  'text',
  'icon',
  'fullWidth',
  'loading',
  'iconOnly',
  'showSkeletonLoading',
]);

const emit = defineEmits(['click']);

const HTML_BUTTON_TYPES = new Set(['submit', 'button', 'reset']);

const nativeButtonType = computed(() => {
  const t = props.type;
  if (typeof t !== 'string') return undefined;
  const normalized = t.toLowerCase();
  return HTML_BUTTON_TYPES.has(normalized) ? normalized : 'button';
});

const isLoading = computed(() => props.loading);
const isDisabled = computed(() => props.loading || props.disabled);

const clickForwarder = computed(() => ({
  click: (e) => {
    return emit('click', e);
  },
}));
</script>

<style scoped>
.spinner {
  width: 16px;
  height: 16px;
  margin-right: 8px;
  border: 2px solid var(--xpl-color-text-secondary-lm);
  border-top: 2px solid transparent;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

xpl-button {
  position: relative;
}
</style>
