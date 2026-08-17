<template>
  <ApolloSelect
    :model-value="modelValue"
    :choices="choices"
    :placeholder="placeholder"
    :error="error"
    style="width: 100%"
    @update:model-value="$emit('update:modelValue', $event)"
    @change="$emit('change', $event)"
  />
</template>
<script>
import {
  cssFontFamily,
  ensureLandingPageFontLoaded,
  landingPageFontOptions,
} from '@/utils/landingPageFonts';

export default {
  name: 'LandingPageFontSelect',
  props: {
    modelValue: {
      type: String,
      default: '',
    },
    placeholder: {
      type: String,
      default: undefined,
    },
    error: {
      type: String,
      default: undefined,
    },
  },
  emits: ['update:modelValue', 'change', 'preview'],
  data() {
    return {
      selectEl: null,
    };
  },
  computed: {
    choices() {
      return landingPageFontOptions();
    },
  },
  mounted() {
    this.$nextTick(() => {
      const root = this.$el;
      const select = root?.matches?.('xpl-select')
        ? root
        : root?.querySelector?.('xpl-select') || root;
      this.selectEl = select;
      select?.addEventListener?.(
        'dropdownStateChange',
        this.onDropdownStateChange
      );
    });
  },
  beforeUnmount() {
    this.stopListening();
    this.selectEl?.removeEventListener?.(
      'dropdownStateChange',
      this.onDropdownStateChange
    );
  },
  methods: {
    onDropdownStateChange(event) {
      if (event.detail) {
        this.startListening();
        this.$nextTick(() => this.styleOptions());
        return;
      }
      this.stopListening();
      this.$emit('preview', null);
    },
    startListening() {
      document.addEventListener('pointerover', this.onPointerPreview, true);
      document.addEventListener('focusin', this.onPointerPreview, true);
    },
    stopListening() {
      document.removeEventListener('pointerover', this.onPointerPreview, true);
      document.removeEventListener('focusin', this.onPointerPreview, true);
    },
    optionLabel(option) {
      const label =
        option.label || option.getAttribute?.('label') || option.textContent;
      return typeof label === 'string' ? label.trim() : '';
    },
    styleOption(option, label) {
      option.style.fontFamily = cssFontFamily(label);
    },
    styleOptions() {
      const root = this.selectEl || this.$el;
      const options = root?.querySelectorAll?.('xpl-dropdown-option') || [];
      options.forEach((option) => {
        const label = this.optionLabel(option);
        if (!label) {
          return;
        }
        ensureLandingPageFontLoaded(label);
        this.styleOption(option, label);
      });
    },
    onPointerPreview(event) {
      const option = event.target?.closest?.('xpl-dropdown-option');
      if (!option) {
        return;
      }
      const root = this.selectEl || this.$el;
      if (root && !root.contains(option)) {
        return;
      }
      const label = this.optionLabel(option);
      if (!label) {
        return;
      }
      ensureLandingPageFontLoaded(label);
      this.styleOption(option, label);
      this.$emit('preview', label);
    },
  },
};
</script>
