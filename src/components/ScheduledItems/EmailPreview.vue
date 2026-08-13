<template>
  <div class="email-preview">
    <div v-html="preview_html"></div>
  </div>
</template>
<script>
export default {
  props: ['preview_html'],
};
</script>
<style lang="scss">
h3 {
  font-family: initial !important;
  font-size: initial !important;
  font-weight: initial !important;
  color: initial !important;
}

.email-preview h3 {
  font-family: initial !important;
  font-size: initial !important;
  font-weight: initial !important;
  color: initial !important;
}

.email-preview * {
  font-family: initial !important;
  font-size: initial !important;
  font-weight: initial !important;
  color: initial !important;
}
</style>
