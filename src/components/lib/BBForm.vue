<template>
  <form :class="['bb-form', $attrs.class]" v-bind="$attrs">
    <slot></slot>
  </form>
</template>
<script setup>
defineOptions({
  inheritAttrs: false,
});
</script>
