<template>
  <ApolloPopover position="bottom-middle" display="arrow" v-if="isVisible">
    <template #trigger>
      <span class="left-space">
        <ApolloButton :variant="variant" :size="size" :disabled="disabled">
          {{ label }}
          <ApolloIcon icon="chevron-down" />
        </ApolloButton>
      </span>
    </template>
    <div class="bb-button-dropdown-content">
      <div class="empty-message" v-if="!dropdownValues?.length">
        <slot name="empty" />
      </div>
      <ApolloDropdownOption
        v-for="item in dropdownValues"
        :key="item.value || item.id"
        :onClick="() => onClick(item)"
        :selected="(item.value || item.id) === selectedValue"
      >
        <ApolloIcon :icon="item.icon" v-if="item.icon" />
        {{ item.label || item.name }}
      </ApolloDropdownOption>
    </div>
  </ApolloPopover>
</template>

<script>
export default {
  name: 'DropdownButton',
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
      default: true,
    },
    dropdownValues: {
      type: Array,
      required: true,
    },
    selectedValue: {
      type: [String, Number],
      required: false,
      default: null,
    },
    disabled: {
      type: Boolean,
      require: false,
    },
    variant: {
      type: String,
      default: 'secondary',
    },
    size: {
      type: String,
      default: 'sm',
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
</style>

<style lang="scss" scoped>
::v-deep .xpl-popover__content {
  padding: 0.5rem 0;
  width: max-content;
  max-width: 20rem;
  z-index: 96;
  max-height: 30rem;
  overflow-y: auto;
}

::v-deep .xpl-popover__arrow {
  z-index: 97;
}

::v-deep .bb-button-dropdown-content {
  width: 100%;
  max-width: 100%;
  white-space: normal;
  overflow-wrap: break-word;
  word-break: break-word;
}

::v-deep .xpl-dropdown-option {
  font-weight: normal;
}

.empty-message {
  padding: 0.5rem 1rem;
}
</style>
