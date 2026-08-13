<template>
  <div
    class="conditions-sidebar-header-container"
    data-testid="conditions-sidebar-header"
  >
    <div class="conditions-sidebar-header">
      <p class="header-title" data-testid="conditions-sidebar-header-title">
        {{ title }}
      </p>
      <button
        type="button"
        class="close"
        data-testid="sidebar-header-close-button"
        aria-label="Close"
        @click="onClose"
      >
        <span aria-hidden="true">&times;</span>
      </button>
    </div>
  </div>
</template>

<script>
export default {
  props: ['title', 'onClose'],
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
@import 'src/scss/global/_new_main.scss';

.conditions-sidebar-header-container {
  background-color: #ffffff;
}
.conditions-sidebar-header {
  display: flex;
  justify-content: space-between;
  padding: 1rem;
  border-color: var(--xpl-color-gray-400);
  border-bottom: 1px solid var(--xpl-color-gray-400);
}

.header-title {
  color: #302d3b;
  line-height: $extra-loose-small-line-height;
  font-size: $loose-font-size;
  font-weight: 600;
  display: inline;
  margin: 0;
}

.close {
  display: flex;
  cursor: pointer;
  height: 1.5rem;
  max-height: 1.5rem;
  min-width: 1.5rem;
  width: 1.5rem;
}
</style>
