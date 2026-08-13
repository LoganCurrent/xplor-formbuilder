<template>
  <div class="contacts-manager-actions">
    <div class="filter-button-container">
      <!-- Add Achived in Last 30 Days button once backend is updated -->
      <ApolloButton
        variant="secondary"
        :disabled="loadingContacts"
        @click.stop="handleFilterItemClick('last_30')"
        size="sm"
        v-if="contactsFilter !== 'archived'"
      >
        Added in Last 30 Days
        <span v-show="contactsFilter === 'last_30'" class="filter-dot" />
      </ApolloButton>
      <ApolloButton
        variant="secondary"
        :disabled="loadingContacts"
        @click.stop="isFilterOpen = true"
        size="sm"
        v-if="contactsFilter !== 'archived'"
      >
        <span>Subscription Status </span>
        <ApolloIcon icon="chevron-down" />
        <span
          v-show="
            contactsFilter === 'subscribed' || contactsFilter === 'unsubscribed'
          "
          class="filter-dot"
        />
      </ApolloButton>
      <ApolloDropdown
        :isOpen="isFilterOpen"
        :closeOnSelect="true"
        @isOpenChange="onFilterDropdownOpenChange"
      >
        <ApolloDropdownOption
          v-for="(label, key) in CONTACT_FILTER"
          :key="key"
          :onClick="() => handleFilterItemClick(key)"
        >
          {{ label }}</ApolloDropdownOption
        >
      </ApolloDropdown>
      <button
        class="clear-filter-button"
        v-show="hasUserAppliedFilter"
        :disabled="loadingContacts"
        @click.stop="handleFilterItemClick('clear-filter')"
      >
        Clear Filter
      </button>
    </div>

    <ApolloPopover position="bottom-middle" display="menu">
      <template #trigger>
        <ApolloButton variant="secondary" :disabled="loadingContacts" size="sm">
          Column Visibility <ApolloIcon icon="eye" :size="32" />
        </ApolloButton>
      </template>

      <xpl-divider tier="1">Default Columns</xpl-divider>
      <ul class="default-column-list" @click.stop>
        <li v-for="column in defaultColumns" :key="column.key">
          <label :for="column.key" class="xpl-label xpl-label--disabled">
            {{ column.label }}
            <input
              type="checkbox"
              :id="column.key"
              class="xpl-checkbox"
              checked
              disabled
            />
          </label>
        </li>
      </ul>

      <xpl-divider tier="1">Optional Columns</xpl-divider>
      <ul class="optional-column-list" @click.stop>
        <li
          v-for="column in optionalColumnsList"
          :key="column.key"
          :class="{ 'has-checked': column.checked }"
        >
          <label :for="column.key" class="xpl-label">
            {{ column.label }}

            <input
              type="checkbox"
              class="xpl-checkbox"
              :id="column.key"
              :checked="column.checked"
              @change="onOptionalColumnChange(column.key, $event)"
            />
          </label>
        </li>
      </ul>
    </ApolloPopover>
  </div>
</template>
<script setup>
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloPopover from '@/components/lib/ApolloPopover.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import { ref, computed } from 'vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';

const CONTACT_FILTER = Object.freeze({
  subscribed: 'Email Subscribed Only',
  unsubscribed: 'Email Unsubscribed Only',
});

const ACTIVE_OPTIONAL_COLUMN_DEFS = [
  { key: 'source', label: 'Source' },
  { key: 'emailSubscribed', label: 'Email Subscribed' },
  { key: 'sms', label: 'SMS Subscribed' },
];

const ARCHIVED_OPTIONAL_COLUMN_DEFS = [
  { key: 'date', label: 'Date Added' },
  { key: 'source', label: 'Source' },
  { key: 'emailSubscribed', label: 'Email Subscribed' },
  { key: 'sms', label: 'SMS Subscribed' },
];

const defaultColumns = computed(() => {
  if (props.contactsFilter === 'archived') {
    return [
      { key: 'email', label: 'Email' },
      { key: 'name', label: 'Name' },
      { key: 'archived-default', label: 'Date Archived' },
    ];
  }

  return [
    { key: 'email', label: 'Email' },
    { key: 'name', label: 'Name' },
    { key: 'date-default', label: 'Date Added' },
  ];
});

const getOptionalColumnDefs = () => {
  if (props.contactsFilter === 'archived') {
    return ARCHIVED_OPTIONAL_COLUMN_DEFS;
  }
  return ACTIVE_OPTIONAL_COLUMN_DEFS;
};

const props = defineProps({
  contactsFilter: {
    type: String,
    default: null,
  },
  optionalColumns: {
    type: Array,
    default: () => [],
  },
  loadingContacts: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['update:contactsFilter', 'update:optionalColumns']);

const isFilterOpen = ref(false);
const USER_APPLIED_FILTERS = Object.freeze([
  'subscribed',
  'unsubscribed',
  'last_30',
]);

const hasUserAppliedFilter = computed(() =>
  USER_APPLIED_FILTERS.includes(props.contactsFilter)
);

const optionalColumnsList = computed(() => {
  const selected = props.optionalColumns;
  return getOptionalColumnDefs().map((col) => ({
    ...col,
    checked: selected.includes(col.key),
  }));
});

const handleColumnChange = (key, isVisible) => {
  if (isVisible) {
    if (props.optionalColumns.includes(key)) {
      return;
    }
    emit('update:optionalColumns', [...props.optionalColumns, key]);
    return;
  }
  emit(
    'update:optionalColumns',
    props.optionalColumns.filter((c) => c !== key)
  );
};

const onOptionalColumnChange = (key, event) => {
  handleColumnChange(key, event.target.checked);
};

const onFilterDropdownOpenChange = (open) => {
  isFilterOpen.value = open;
};

const handleFilterItemClick = (key) => {
  const nextFilter =
    key === 'clear-filter' || props.contactsFilter === key ? null : key;
  emit('update:contactsFilter', nextFilter);
  isFilterOpen.value = false;
};
</script>
<style scoped>
.contacts-manager-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  justify-content: space-between;
}
.default-column-list li > label,
.optional-column-list li > label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 0.3rem 0;
  padding: var(--xpl-size-spacing-12) var(--xpl-size-spacing-16);
  font-size: var(--xpl-size-font-body, 0.875rem);
  font-weight: 400;
  line-height: 1.25rem;
}
.optional-column-list li.has-checked {
  background-color: #f4f2ff;
}
:deep(.xpl-popover__content) {
  padding: 0.5rem 0;
  width: 18.75rem;
}
:deep(.xpl-divider) {
  padding: 0.8rem 0.5rem;
  margin-bottom: 0.5rem;
}
:deep(.xpl-divider > span) {
  color: var(--xpl-color-gray-900, #302d3b);
  font-size: var(--xpl-size-font-callout);
  line-height: 1rem;
  font-weight: 600;
}
.filter-button-container {
  position: relative;
  display: flex;
  align-items: center;
  gap: 1rem;
}
:deep(.xpl-dropdown) {
  width: 15.625rem;
  left: unset;
  right: 0;
}
.filter-dot {
  width: 0.5rem;
  height: 0.5rem;
  background: var(--xpl-color-purple-700);
  border-radius: 50%;
}
.clear-filter-button {
  color: var(--text-default, #302d3b);
  font-size: var(--font-size-callout, 0.75rem);
  font-style: normal;
  font-weight: 600;
  line-height: var(--size-100, 1rem);
  border: none;
  background: none;
  cursor: pointer;
}
.clear-filter-button:hover {
  color: var(--xpl-color-action-primary-lm);
  transition: all 0.2s ease-in-out;
}
:deep(.xpl-button) {
  font-weight: 600;
}
</style>
