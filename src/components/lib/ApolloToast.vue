<template>
  <xpl-toast
    v-if="visible"
    :variant="variant"
    :show-icon="showIcon"
    :show-action="showAction"
    :toast-title="toastTitle"
    :caption="caption"
    :dismissable="dismissable"
    :timeout="timeout"
    :class="`apollo-toast ${$attrs.class || ''}`"
    style="z-index: 99999"
    @dismiss="onDismiss"
  >
    <p v-if="title" slot="title">{{ title }}</p>
    <slot name="title" v-else></slot>
    <slot></slot>
  </xpl-toast>
</template>

<script setup>
const props = defineProps({
  id: {
    type: [String, Number],
    required: true,
  },
  variant: {
    type: String,
    default: 'neutral',
    validator: (value) => ['success', 'warning', 'neutral'].includes(value),
  },
  showIcon: {
    type: [String, Boolean],
    default: true,
  },
  showAction: {
    type: [String, Boolean],
    default: true,
  },
  toastTitle: {
    type: String,
    default: '',
  },
  title: {
    type: String,
    default: '',
  },
  caption: {
    type: String,
    default: '',
  },
  dismissable: {
    type: [String, Boolean],
    default: true,
  },
  timeout: {
    type: [String, Number],
    default: 8000,
  },
  visible: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['dismiss']);

const onDismiss = () => {
  emit('dismiss', props.id);
};
</script>
