<template>
  <div class="dropdown" ref="dropdown">
    <button
      data-testid="ellipsis-dropdown"
      :class="[
        'xpl-button xpl-button--secondary dropdown-btn custom-style',
        { active: optionsDropdown },
      ]"
      @click.stop="optionsDropdown = !optionsDropdown"
      v-click-away.stop="away"
    >
      <ApolloIcon icon="dots-vertical" />
    </button>
    <div
      :class="[
        'dropdown-menu',
        'dropdown-menu-right',
        'menu-right',
        { show: optionsDropdown },
      ]"
    >
      <a
        :class="['dropdown-item', { 'xpl-skeleton': option.loading }]"
        @click.stop="option.disabled ? null : handleClick(option)"
        v-for="option in options"
        :disabled="option.disabled"
        :key="option.value"
      >
        {{ option.label }}
      </a>
    </div>
  </div>
</template>

<script>
export default {
  props: ['options'],
  emits: ['select'],
  data() {
    return {
      optionsDropdown: false,
    };
  },
  methods: {
    toggleDropdown() {
      this.optionsDropdown = !this.optionsDropdown;
    },
    away() {
      this.optionsDropdown = false;
    },
    handleClick(option) {
      this.$emit('select', option);
      this.optionsDropdown = false;
    },
  },
};
</script>

<style lang="scss" scoped>
.custom-style {
  border-radius: 50%;
  height: 40px;
  width: 40px;
  padding: 0;
  border: 0;
}

.dropdown-menu-right {
  left: auto;
}
a {
  cursor: pointer;
}

a[disabled] {
  cursor: default;
}
</style>
