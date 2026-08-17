<template>
  <div class="spacing-fields">
    <div
      v-for="group in groups"
      :key="group.label"
      class="spacing-group"
    >
      <label>{{ group.label }}</label>
      <div class="spacing-box">
        <ApolloInput
          v-for="edge in edges"
          :key="edge.key"
          type="number"
          :class="edge.area"
          :model-value="value(group.prefix + edge.suffix)"
          :aria-label="`${group.label} ${edge.label}`"
          @update:model-value="set(group.prefix + edge.suffix, $event)"
        />
      </div>
    </div>
  </div>
</template>
<script>
import {
  SYSTEM_CHECKOUT,
  defaultSpacingForType,
  usesButtonPadding,
} from '@/utils/landingPageLayout';

export default {
  name: 'LandingPageSpacingFields',
  props: {
    block: {
      type: Object,
      required: true,
    },
  },
  data() {
    return {
      edges: [
        { suffix: 'Top', key: 'top', area: 'top', label: 'top' },
        { suffix: 'Right', key: 'right', area: 'right', label: 'right' },
        { suffix: 'Bottom', key: 'bottom', area: 'bottom', label: 'bottom' },
        { suffix: 'Left', key: 'left', area: 'left', label: 'left' },
      ],
    };
  },
  computed: {
    groups() {
      const groups = [{ label: 'Margin (px)', prefix: 'margin' }];
      if (usesButtonPadding(this.block.type)) {
        groups.push({
          label:
            this.block.type === SYSTEM_CHECKOUT
              ? 'Button padding (px)'
              : 'Padding (px)',
          prefix: 'padding',
        });
      }
      return groups;
    },
  },
  methods: {
    value(key) {
      const defaults = defaultSpacingForType(this.block.type);
      const raw = this.block.props?.[key];
      if (raw == null || raw === '') {
        return defaults[key];
      }
      const parsed = Number(raw);
      return Number.isNaN(parsed) ? defaults[key] : parsed;
    },
    set(key, raw) {
      const parsed = Number(raw);
      this.$emit('update-props', {
        [key]: Number.isNaN(parsed) ? 0 : parsed,
      });
    },
  },
};
</script>
<style lang="scss" scoped>
.spacing-fields {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin: 0.5rem 0 1rem;
}

.spacing-group label {
  display: block;
  margin-bottom: 0.35rem;
}

.spacing-box {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  grid-template-areas:
    '. top .'
    'left . right'
    '. bottom .';
  gap: 0.25rem;
  max-width: 12rem;
}

.top {
  grid-area: top;
}

.right {
  grid-area: right;
}

.bottom {
  grid-area: bottom;
}

.left {
  grid-area: left;
}
</style>
