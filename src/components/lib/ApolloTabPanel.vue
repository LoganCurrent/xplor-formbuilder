<template>
  <xpl-tab-panel :target.attr="target" slot="panel">
    <slot />
  </xpl-tab-panel>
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
