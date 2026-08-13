<template>
  <Teleport to="body">
    <xpl-slideout
      :is-open.attr="isOpen ? true : undefined"
      :show-footer="showFooter"
      :backdrop="backdrop"
      :variant="variant ? variant : 'default'"
      :class="['slideoutContainer', slideoutClass]"
      ref="slideoutRef"
    >
      <div slot="title">
        <slot name="title"></slot>
      </div>
      <div slot="subtitle">
        <slot name="subtitle"></slot>
      </div>
      <div slot="search">
        <slot name="search"></slot>
      </div>

      <div slot="content">
        <slot name="content"></slot>
      </div>
      <div slot="tertiary">
        <slot name="tertiary"></slot>
      </div>
      <div slot="secondary">
        <slot name="secondary"></slot>
      </div>
      <div slot="primary">
        <slot name="primary"></slot>
      </div>
    </xpl-slideout>
  </Teleport>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';

defineProps({
  isOpen: Boolean,
  showFooter: Boolean,
  backdrop: Boolean,
  variant: String,
  slideoutClass: {
    type: String,
    default: '',
  },
});

const slideoutRef = ref(null);
const emit = defineEmits(['isOpenChange']);

const handleSlideoutChange = (e) => {
  emit('isOpenChange', e.detail);
};

onMounted(() => {
  const el = slideoutRef.value;
  if (!el) return;

  el.addEventListener('isOpenChange', handleSlideoutChange);

  onUnmounted(() => {
    el.removeEventListener('isOpenChange', handleSlideoutChange);
  });
});
</script>

<!-- Unscoped: Teleport renders xpl-slideout on document.body; scoped styles do not apply reliably -->
<style>
xpl-slideout.slideoutContainer {
  position: fixed;
  inset: 0;
  z-index: 10000000000 !important;
  pointer-events: none;
}

xpl-slideout.slideoutContainer xpl-backdrop {
  z-index: 10100;
  pointer-events: auto;
}

xpl-slideout.slideoutContainer .slideout {
  z-index: 10101;
  width: 33.333vw;
  max-width: 100vw;
  pointer-events: auto;
}

xpl-slideout.slideoutContainer .slideout .header {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

xpl-slideout.slideoutContainer .slideout .header .subtitle {
  margin-top: 0;
}

xpl-slideout.slideoutContainer
  .slideout
  .header
  .subtitle:has([slot='subtitle']:empty) {
  display: none;
}

xpl-slideout.slideoutContainer
  .slideout
  .header
  .title
  xpl-button.close-button.xpl-button--tertiary {
  background: transparent;
}

xpl-slideout.slideoutContainer
  .slideout
  .header
  .title
  xpl-button.close-button
  button,
xpl-slideout.slideoutContainer
  .slideout
  .header
  .title
  .close-button.xpl-button--tertiary
  button {
  background-color: transparent !important;
  border: none !important;
  border-radius: 50%;
  box-shadow: none !important;
  outline: none;
}

xpl-slideout.slideoutContainer
  .slideout
  .header
  .title
  xpl-button.close-button
  button:hover {
  background-color: var(--xpl-background-action-tertiary-hover) !important;
}

xpl-slideout.slideoutContainer
  .slideout
  .header
  .title
  xpl-button.close-button
  button:focus-visible {
  background-color: var(--xpl-background-action-tertiary-focus) !important;
  outline: 2px solid var(--xpl-border-subtle);
  outline-offset: var(--xpl-border-large);
}

xpl-slideout.slideoutContainer .slideout > xpl-divider.divider,
xpl-slideout.slideoutContainer .slideout footer > xpl-divider.divider {
  display: block;
  width: 100%;
  margin: 0 !important;
  padding-bottom: 0;
  border-bottom: 1px solid var(--xpl-color-gray-400);
}

xpl-slideout.slideoutContainer .slideout .content xpl-divider {
  margin-left: -1rem;
  margin-right: -1rem;
  width: calc(100% + 2rem);
  margin-bottom: 0;
  padding-bottom: 0;
}

xpl-slideout.slideoutContainer .slideout .content,
xpl-slideout.slideoutContainer .slideout .content.has-shadow {
  box-shadow: none !important;
}
</style>
