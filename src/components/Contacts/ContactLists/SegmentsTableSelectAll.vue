<template>
  <div class="all-selected-message">
    <template v-if="!selectedEverything">
      <span>
        All
        <span class="bold-text">{{ selectedOnPage }}</span>
        {{ title }} on this page are selected.
      </span>
      &nbsp;
      <BBLoader v-if="loading" height="0.5rem" width="3rem" />
      <a
        v-else
        href="#select-all"
        class="select_all_text"
        @click.prevent="$emit('selectEverything')"
      >
        Select all
        <span class="bold-text">{{ totalContacts }}</span>
        {{ title }}.
      </a>
    </template>
    <template v-else>
      <span class="icon-wrapper">
        <ApolloIcon icon="circle-check-1" :size="16" />
      </span>
      All
      <span class="bold-text">
        {{ totalContacts }}
      </span>
      {{ title }} are selected.
      <a
        v-if="!loading"
        href="#unselect"
        class="unselect_all_text"
        @click.prevent="$emit('unselectEverything')"
        >Unselect</a
      >
    </template>
  </div>
</template>

<script setup>
defineProps({
  selectedOnPage: {
    type: Number,
    required: true,
  },
  totalContacts: {
    type: Number,
    required: true,
  },
  selectedEverything: {
    type: Boolean,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: 'contacts',
  },
});

defineEmits(['selectEverything', 'unselectEverything']);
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
  margin-right: 4px;
}

.unselect_all_text {
  color: #6923f4 !important;
}

.bold-text {
  white-space: pre;
  font-weight: 600;
}

.all-selected-message a {
  color: rgb(29, 54, 75);
  cursor: pointer;
  margin-left: 0.3rem;
}

.select_all_text {
  color: #6923f4 !important;
}
</style>
