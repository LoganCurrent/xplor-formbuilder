<template>
  <div
    class="conditions-sidebar-footer"
    data-testid="custom-automation-sidebar-footer"
  >
    <button
      data-testid="sidebar-footer-close-button"
      class="xpl-button xpl-button--secondary"
      href="#"
      @click="close()"
    >
      {{ cancel?.label }}
    </button>
    <button
      v-if="save.isVisible"
      :disabled="save.disabled"
      type="button"
      class="xpl-button xpl-button--primary"
      @click="save.onClick"
      data-testid="sidebar-footer-save-button"
    >
      {{ save.label }}
    </button>
  </div>
</template>

<script>
import EventBus from '@/event-bus';

export default {
  props: ['cancel', 'save'],
  methods: {
    close() {
      if (this.cancel?.onClick) {
        this.cancel.onClick();
      } else {
        EventBus.$emit('contact_list.conditions_sidebar.close');
      }
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_variables.scss';

.conditions-sidebar-footer {
  width: 100%;
  position: absolute;
  bottom: 0;
  left: 0;
  background-color: $white-color;
  padding: 1rem;
  padding-right: 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0px -4px 6px -1px rgba(0, 0, 0, 0.1);

  .xpl-button {
    min-width: 8.125rem;
    justify-content: center;
  }
}
</style>
