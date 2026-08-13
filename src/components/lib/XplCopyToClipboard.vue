<template>
  <div class="xpl-clipboard">
    <a v-if="asLink" :href="value" target="_blank">{{
      linkText || formatLinkPath(props.value)
    }}</a>
    <span v-else>{{ value }}</span>
    <button
      :disabled="copySuccess"
      @click="copyToClipboard"
      class="text-button"
    >
      <ApolloIcon
        v-if="copySuccess"
        icon="circle-check-1"
        :size="16"
        style="color: var(--xpl-color-green-500)"
      />
      <ApolloIcon v-else icon="copy" :size="16" />
    </button>
  </div>
</template>
<script setup>
import { ref } from 'vue';

const props = defineProps({
  value: {
    type: String,
    default: '',
  },
  asLink: Boolean,
  linkText: {
    type: String,
    default: '',
  },
});
const copySuccess = ref(false);

const copyToClipboard = () => {
  copySuccess.value = true;
  navigator.clipboard.writeText(props.value);
  setTimeout(() => (copySuccess.value = false), 5000);
};

const formatLinkPath = (link) => {
  const url = new URL(link);
  return url.host + url.pathname;
};
</script>
<style scoped>
.xpl-clipboard {
  font-size: 14px;
  display: flex;
  align-items: center;
  width: 100%;
  gap: 1rem;
}

.xpl-clipboard a {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-weight: 500;
}

.xpl-clipboard .text-button :deep(xpl-icon:hover) {
  color: var(--xpl-color-action-primary-lm);
}

.xpl-clipboard button {
  margin-left: auto;
  outline: none;
}
.text-button {
  border: none;
  background: inherit;
  color: var(--xpl-color-gray-700);
  padding: 0;
  line-height: 1;
  font-size: 1rem;
}
</style>
