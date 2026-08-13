<template>
  <xpl-tabs ref="tabsRef" @tabChange="onTabChange">
    <slot />
  </xpl-tabs>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
});

const tabsRef = ref(null);

/**
 * Vue 3 doesn't reliably pass value to xpl-tabs web component (attr or prop).
 * Manually sync value so tab content displays.
 */
function syncValue(el, val) {
  if (!el) return;
  const str = val ?? '';
  el.setAttribute('value', str);
  if ('value' in el) {
    el.value = str;
  }
}

watch([tabsRef, () => props.modelValue], ([el, val]) => syncValue(el, val), {
  immediate: true,
  flush: 'post',
});

const emit = defineEmits(['change', 'input', 'update:modelValue']);

const onTabChange = (event) => {
  const tab = event.detail;

  emit('change', tab);
  emit('input', tab);
  emit('update:modelValue', tab);
};
</script>
