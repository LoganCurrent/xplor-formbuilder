<template>
  <div class="new-experience-indicator" data-testid="new-experience-indicator">
    <span class="strong-msg">
      Welcome to our redesigned segmentation experience.
    </span>
    <span
      class="light-msg"
      title="If you need conditions that are not yet available, create a new segment in the classic builder instead."
    >
      If you need conditions that are not yet available, create a new segment in
      the classic builder instead.
    </span>

    <button class="close-button" @click="emit('dismiss')">
      <ApolloIcon icon="xmark" :size="24" />
    </button>
  </div>
</template>
<script setup>
const emit = defineEmits(['dismiss']);
</script>
<style>
.new-experience-indicator {
  position: absolute;
  top: -1px;
  right: 0;
  width: 100%;
  min-height: 3rem;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: auto auto;
  align-items: center;
  column-gap: clamp(0.375rem, 1.2vw, 0.5rem);
  row-gap: 0.125rem;
  background-color: var(--xpl-color-purple-50);
  border: 1px solid var(--xpl-color-purple-700);
  padding: 0.5rem clamp(0.75rem, 2vw + 0.5rem, 2rem);

  .strong-msg {
    font-weight: 500;
    color: var(--xpl-color-gray-900);
    min-width: 0;
  }

  .light-msg {
    grid-column: 1;
    grid-row: 2;
    min-width: 0;
  }

  .close-button {
    grid-column: 2;
    grid-row: 1 / -1;
    align-self: center;
    border: none;
    background: transparent;
    cursor: pointer;
  }
}
</style>
