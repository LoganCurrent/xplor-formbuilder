<template>
  <xpl-tab :target.attr="target" slot="heading">
    <slot />
  </xpl-tab>
</template>

<script>
export default {
  props: {
    target: {
      type: String,
      required: true,
    },
  },
};
</script>
