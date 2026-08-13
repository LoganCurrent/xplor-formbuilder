<template>
  <ConditionsSidebarHybrid v-if="modelValue" :contact_list="segment" />
</template>
<script setup>
import { onMounted, onUnmounted } from 'vue';
import ConditionsSidebarHybrid from '../Contacts/ContactLists/Conditions/ConditionsSidebarHybrid.vue';
import eventBus from '@/event-bus';

defineProps(['segment', 'modelValue']);
const emit = defineEmits(['input', 'update:modelValue', 'refreshSegment']);

onMounted(() => {
  eventBus.$on('contact_list.conditions_sidebar.close', () => {
    emit('input', false);
    emit('update:modelValue', false);
  });
  eventBus.$on('contact_list.refresh', () => emit('refreshSegment'));
});

onUnmounted(() => {
  eventBus.$off('contact_list.conditions_sidebar.close');
  eventBus.$off('contact_list.refresh');
});
</script>
