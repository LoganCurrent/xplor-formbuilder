<template>
  <div class="apollo-skeleton-overlay">
    <xpl-skeleton shape="square" width="100%" height="100%"></xpl-skeleton>
  </div>
</template>

<style scoped>
.apollo-skeleton-overlay {
  top: 0;
  position: absolute;
  width: 100%;
  height: 100%;
  background-color: var(--xpl-color-background-lm);
  z-index: 100;
  overflow: hidden;
  xpl-skeleton {
    display: block;
  }
}
</style>
