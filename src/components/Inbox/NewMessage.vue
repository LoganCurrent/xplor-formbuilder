<template>
  <div
    :class="['thread', { active: active }]"
    data-testid="new-message-catalogue-item"
  >
    <div class="header">
      <div class="contact">
        {{
          thread.first_name
            ? `New message to: ${thread.first_name}`
            : 'New message'
        }}
      </div>

      <div
        @click.stop="deleteThread('new-message')"
        data-testid="cancel-new-message"
        class="close"
      >
        <ApolloIcon icon="circle-xmark" :size="16" />
      </div>
    </div>
  </div>
</template>

<script>
export default {
  props: ['thread', 'active', 'deleteThread'],
};
</script>

<style lang="scss" scoped>
.close {
  .icon {
    font-size: 15px;
  }
}
.thread {
  width: 100%;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 0.75rem;
  border-bottom: var(--xpl-color-gray-400);
  cursor: pointer;
  transition: all 150ms ease-in-out;
}
.thread-inner {
  width: 100%;
  overflow: hidden;
}
.thread.active {
  background-color: var(--xpl-color-purple-50);
}
.header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-left: 20px;
  height: 40px;
}
.contact {
  font-weight: bold;
}
.body {
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}
</style>
