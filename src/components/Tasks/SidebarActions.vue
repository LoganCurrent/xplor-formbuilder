<template>
  <div class="assigned-associated" data-testid="buttons-container">
    <button
      type="button"
      class="xpl-button"
      data-test-create-button
      @click.stop="toggleStatus"
      v-if="!scheduled_task.complete && scheduledTaskId"
      data-testid="mark-complete-btn"
    >
      <svg
        class="item-icon"
        data-test-status-complete
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02943 16.9706 3 12 3C7.02943 3 3 7.02943 3 12C3 16.9706 7.02943 21 12 21ZM16.2528 10.0654C16.5823 9.73587 16.5823 9.20163 16.2528 8.87213C15.9233 8.54263 15.3892 8.54263 15.0597 8.87213L10.5938 13.338L8.94037 11.6846C8.61087 11.3551 8.07663 11.3551 7.74713 11.6846C7.41763 12.0141 7.41763 12.5484 7.74713 12.8779L9.99713 15.1278C10.3266 15.4573 10.8609 15.4573 11.1904 15.1278L16.2528 10.0654Z"
          stroke="#fff"
        ></path>
      </svg>
      Mark Complete
    </button>

    <button
      type="button"
      class="xpl-button xpl-button--primary xpl-button--success"
      data-test-create-button
      @click.stop="toggleStatus"
      v-if="scheduled_task.complete && scheduledTaskId"
    >
      <svg
        class="item-icon"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 18 18"
        width="18"
        height="18"
      >
        <path
          d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"
          fill="#fff"
        />
      </svg>
      Mark Incomplete
    </button>

    <button
      v-if="scheduledTaskId"
      type="button"
      class="xpl-button xpl-button--secondary delete-task-btn"
      @click.stop="deleteTask"
    >
      <ApolloIcon icon="trash" class="item-icon" />
      Delete Task
    </button>
  </div>
</template>

<script>
export default {
  props: ['scheduled_task', 'scheduledTaskId'],
  emits: ['toggle-status', 'delete-task'],
  methods: {
    toggleStatus() {
      this.$emit('toggle-status');
    },
    deleteTask() {
      this.$emit('delete-task');
    },
  },
};
</script>

<style lang="scss" scoped>
.assigned-associated {
  display: flex;
  align-items: center;
  gap: 17px;
}

.item-icon {
  margin-right: 6px;
}

.xpl-button--success {
  --tw-bg-opacity: 1;
  background-color: rgba(36, 120, 93, var(--tw-bg-opacity));
  --tw-text-opacity: 1;
  color: rgba(255, 255, 255, var(--tw-text-opacity));
  border-color: rgba(36, 120, 93, var(--tw-bg-opacity));

  &:hover {
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
    color: white;
  }

  &:active {
    --tw-ring-color: var(--xpl-color-green-600) !important;
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
  }

  &:focus {
    --tw-ring-color: var(--xpl-color-green-600) !important;
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
  }
}
</style>
