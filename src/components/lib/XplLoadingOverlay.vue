<template>
  <div class="surface-overlay">
    <BBLoader width="3rem" height="3rem" />
  </div>
</template>

<script setup>
import BBLoader from './BBLoader.vue';
</script>

<style scoped>
.surface-overlay {
  position: absolute;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  top: 0;
  right: 0;
  /* backdrop-filter: blur(15px); */
  background-color: #fffd;
}
</style>
