<template>
  <div>
    <div class="optin-field-container">
      <div class="toggle-label">
        <div class="label">{{ field.label }}</div>
        <ApolloToggle
          data-test-include-switch
          active-text="Include"
          v-model="include"
          :disabled="disabled"
          @input="toggleInclude"
        />
      </div>
      <div class="field">
        <ApolloInput
          :disabled="!include"
          v-model="consentText"
          data-test-field-input
          :placeholder="field.placeholder"
          @change="save()"
          required
        />
      </div>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: ['field', 'disabled'],
  data() {
    return {
      consentText: this.field.options[0].label,
      include: this.field.include,
    };
  },
  methods: {
    toggleInclude(value) {
      EventBus.$emit('forms.update.field', this.field.index, value);
    },
    save() {
      if (!this.consentText || this.consentText === this.field.options[0].label)
        return;
      EventBus.$emit(
        `forms.update.${this.field.id}`,
        this.field.index,
        this.consentText
      );
    },
  },
};
</script>

<style lang="scss" scoped>
.field {
  width: 70%;
}
#waiver-checkbox {
  margin-bottom: 0;
  display: block;
}

.toggle-label {
  width: 100%;
  flex-basis: 100%;
  display: flex;
  flex-wrap: nowrap;
  justify-content: space-between;
  margin-bottom: 0;
}
.optin-field-container {
  display: flex;
  flex-direction: column;
  flex-basis: 100%;
  justify-content: space-between;
}

.label {
  color: rgb(48, 49, 51);
  font-size: 14px;
  font-weight: 700;
  line-height: 16px;
}

xpl-toggle {
  margin-bottom: 12px;
}
</style>
