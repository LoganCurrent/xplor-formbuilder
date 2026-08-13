<template>
  <div class="bb-avatar" :style="[style, customStyle]" aria-hidden="true">
    <span>{{ userInitials }}</span>
  </div>
</template>
<script>
export default {
  // TODO:
  // Need to explore whether we can replace some of this code with Apollo's xpl-avatar component

  props: ['username', 'size', 'customStyle'],
  data() {
    return {
      backgroundColors: [
        '#F44336',
        '#FF4081',
        '#9C27B0',
        '#673AB7',
        '#3F51B5',
        '#2196F3',
        '#03A9F4',
        '#00BCD4',
        '#009688',
        '#4CAF50',
        '#8BC34A',
        '#CDDC39',
        '#FFC107',
        '#FF9800',
        '#FF5722',
        '#795548',
        '#9E9E9E',
        '#607D8B',
      ],
    };
  },
  methods: {
    randomBackgroundColor(seed, colors) {
      return colors[seed % colors.length];
    },
  },
  computed: {
    style() {
      const background = this.randomBackgroundColor(
        this.username?.length ?? 0,
        this.backgroundColors
      );
      const size = this.size || 24;

      const style = {
        width: `${size}px`,
        height: `${size}px`,
        lineHeight: `${size + Math.floor(size / 20)}px`,
        font: `${Math.floor(size / 2.5)}px/${size}px Helvetica, Arial, sans-serif`,
        backgroundColor: background,
      };
      return style;
    },

    userInitials() {
      return (
        this.username
          ?.split(/[ -]/)
          .map((parts) => parts.charAt(0))
          .join('') ?? ''
      );
    },
  },
};
</script>

<style scoped>
.bb-avatar {
  color: #fff;
  display: flex;
  border-radius: 50%;
  font-weight: bold;
  align-items: center;
  justify-content: center;
  text-align: center;
  user-select: none;
}
.bb-avatar span {
  text-transform: uppercase;
}
</style>
