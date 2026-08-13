<template>
  <xpl-input
    @valueChange="handleInputChange"
    type="file"
    :disabled="disabled"
    :accept="accept"
    :multiple="multiple ? 'true' : 'false'"
    v-bind="$attrs"
    :hide-file-names="hideFileNames ? 'true' : 'false'"
    :hide-accept-text="hideAcceptText ? 'true' : 'false'"
  >
    <span slot="trigger">
      <slot></slot>
    </span>
  </xpl-input>
</template>

<script setup>
const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
  accept: {
    type: String,
    default: '',
  },
  multiple: {
    type: Boolean,
    default: false,
  },
  httpRequest: {
    type: Function,
    default: undefined,
  },
  fileList: {
    type: Array,
    default: () => [],
  },
  listType: {
    type: String,
    default: 'text',
  },
  autoUpload: {
    type: Boolean,
    default: true,
  },
  onChange: {
    type: Function,
    default: undefined,
  },
  data: {
    type: Object,
    default: undefined,
  },
  hideFileNames: {
    type: Boolean,
    default: false,
  },
  hideAcceptText: {
    type: Boolean,
    default: true,
  },
});

const handleInputChange = (event) => {
  const file = props.multiple ? event.detail.value : event.detail.value?.[0];
  const payload = {
    data: props.data,
    file,
  };
  props.httpRequest?.(payload);
  props.onChange?.(payload);
};
</script>
