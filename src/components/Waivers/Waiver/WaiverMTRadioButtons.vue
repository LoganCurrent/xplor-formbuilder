<template>
  <BBFormItem v-if="showRadioButtons">
    <label data-test-integration-label-hq>
      Do you want to update contact fields when they fill out this waiver?
    </label>
    <div>
      <ApolloChoicelist
        data-test-vendor-sync-toggle-radio-hq
        v-model="mtIntegration"
        name="mtIntegration"
        :disabled="isLocked"
        :choices="[
          { label: 'Yes, update them in Mariana Tek', value: true },
          { label: 'No, keep all information in Xplor Growth', value: false },
        ]"
        @input="onMTIntegrationChange"
      />
    </div>
  </BBFormItem>
</template>

<script>
export default {
  emits: ['mt-integration-change'],
  props: {
    form: {
      type: Object,
      required: true,
      validator(value) {
        return value && typeof value === 'object';
      },
    },
    isLocked: { type: Boolean, default: false },
    showRadioButtons: { type: Boolean, default: false },
  },
  data() {
    return {
      mtIntegration: false,
    };
  },
  created() {
    this.initializeSettings();
  },
  watch: {
    'form.settings.sync.update_mt_user': {
      handler(newVal) {
        this.mtIntegration = newVal || false;
      },
      immediate: false,
    },
  },
  methods: {
    initializeSettings() {
      // Initialize HQ-specific MT integration setting
      const { sync } = this.form.settings || {};
      this.mtIntegration = sync?.update_mt_user || false;
    },
    onMTIntegrationChange(value) {
      this.mtIntegration = value;
      // Emit to parent to handle complex integration logic
      this.$emit('mt-integration-change', value);
    },
  },
};
</script>
