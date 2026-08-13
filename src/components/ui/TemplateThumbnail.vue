<template>
  <div class="template-thumbnail" :style="bgStyle">
    <div class="template-thumbnail__placeholder" v-if="!src">
      <ApolloIcon icon="image" :size="20" />
      <span>Preview generating</span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'TemplateThumbnail',
  props: {
    src: {
      type: String,
      default: null,
    },
  },
  computed: {
    bgStyle() {
      return this.src ? { backgroundImage: `url(${this.src})` } : {};
    },
  },
};
</script>

<style scoped>
.template-thumbnail {
  width: 4rem;
  height: 4rem;
  flex-grow: 0;
  flex-shrink: 0;
  margin-right: 1rem;
  background-color: #d8d8d8;
  border: solid 1px #979797;
  background-position: top center;
  background-size: cover;
  background-repeat: no-repeat;
}

.template-thumbnail__placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #8b9bac;
}

.template-thumbnail__placeholder span {
  margin-top: 0.125rem;
  font-size: 0.5rem;
  line-height: 1;
}
</style>
