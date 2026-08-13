<template>
  <div class="all-selected-message">
    <template v-if="!selectedEverything">
      <span>
        All
        <span class="bold-text">{{ selectedOnPage }}</span>
        contacts on this page are selected.
      </span>
      &nbsp;
      <a href="#select-all" @click="selectAllContacts">
        Select all
        <span class="bold-text">{{ totalContacts.toLocaleString() }}</span>
        contacts.</a
      >
    </template>
    <template v-else>
      <span class="icon-wrapper">
        <ApolloIcon icon="circle-check-1" :size="16" />
      </span>
      &nbsp;All
      <span class="bold-text">{{ totalContacts.toLocaleString() }}</span>
      contacts are selected. &nbsp;
      <a href="#unselect-all" @click="unselectAllContacts"> Unselect all. </a>
    </template>
  </div>
</template>

<script setup>
defineProps(['selectedOnPage', 'totalContacts', 'selectedEverything']);
const emit = defineEmits(['update:selectedEverything']);

// select all contacts, even those which are not on the current page
const selectAllContacts = () => emit('update:selectedEverything', true);
const unselectAllContacts = () => emit('update:selectedEverything', false);
</script>

<style scoped>
.all-selected-message {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0.625rem 0;
  font-size: 0.875rem;
}
.icon-wrapper {
  align-self: center;
  color: var(--xpl-color-secondary-lm);
  line-height: 1;
}

.bold-text {
  white-space: pre;
  font-weight: 600;
}
</style>
