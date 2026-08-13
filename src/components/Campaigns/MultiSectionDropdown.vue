<template>
  <ApolloPopover position="bottom-middle" display="arrow" v-if="isVisible">
    <template #trigger>
      <span class="left-space">
        <ApolloButton variant="secondary" size="sm" :disabled="disabled">
          {{ label }}
          <ApolloIcon icon="chevron-down" />
        </ApolloButton>
      </span>
    </template>
    <div class="bb-button-dropdown-content">
      <div v-for="(section, index) in dropdownValues" :key="index">
        <div v-if="section.title" class="dropdown-section-title">
          {{ section.title }}
        </div>
        <ApolloDropdownOption
          v-for="item in section.items"
          :key="item.value"
          :onClick="() => onClick(section.title, item.value)"
          :selected="item.value === selectedItems[section.title]"
        >
          {{ item.label }}
        </ApolloDropdownOption>
      </div>
    </div>
  </ApolloPopover>
</template>

<script>
export default {
  name: 'MultiSectionDropdown',
  props: {
    label: {
      type: String,
      required: true,
    },
    onClick: {
      type: Function,
      required: true,
    },
    isVisible: {
      type: Boolean,
      required: true,
    },
    dropdownValues: {
      type: Array,
      required: true,
    },
    disabled: {
      type: Boolean,
      required: false,
    },
    selectedItems: {
      type: Object,
      required: true,
      default: null,
    },
  },
};
</script>

<style>
.move-to {
  margin-bottom: 1.25rem;
}

.left-space {
  margin-left: 1rem;
}

.selected-item {
  font-weight: bold;
  background-color: #f0e9fe;
}

.dropdown-section-title {
  font-size: 12px;
  padding-bottom: 8px;
  color: #6a6d7d;
  border-bottom: 1px solid var(--xpl-color-stroke-lm);
  text-align: center;
}
</style>
<style lang="scss" scoped>
::v-deep .xpl-popover__content {
  padding: 0.5rem 0;
}
</style>
