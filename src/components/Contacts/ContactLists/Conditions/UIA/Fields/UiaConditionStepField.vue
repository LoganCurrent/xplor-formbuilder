<template>
  <UiaOptionalStepAccordion
    v-if="fieldProp.optional"
    :step-name="fieldProp.name"
    :display-step-number="displayStepNumber"
    :included="fieldProp.included === true"
    @update:included="setOptionalIncluded"
  >
    <component
      :is="fieldComponent"
      embed-in-accordion
      :field-prop="fieldProp"
      :template-uuid="templateUuid"
      @didValidate="$emit('didValidate')"
    />
  </UiaOptionalStepAccordion>
  <component
    v-else
    :is="fieldComponent"
    :field-prop="fieldProp"
    :display-step-number="displayStepNumber"
    :template-uuid="templateUuid"
    @didValidate="$emit('didValidate')"
  />
</template>

<script>
import TimeFrameField from './TimeFrameField.vue';
import MultiSelectField from './MultiSelectField.vue';
import RadioField from './RadioField.vue';
import CountField from './CountField.vue';
import ExistenceField from './ExistenceField.vue';
import UiaOptionalStepAccordion from './UiaOptionalStepAccordion.vue';

const FIELD_COMPONENTS = {
  timeframe: TimeFrameField,
  multiselect: MultiSelectField,
  include_exclude_multiselect: MultiSelectField,
  radio: RadioField,
  count: CountField,
  existence: ExistenceField,
};

export default {
  components: {
    UiaOptionalStepAccordion,
    TimeFrameField,
    MultiSelectField,
    RadioField,
    CountField,
    ExistenceField,
  },
  props: {
    fieldProp: { type: Object, required: true },
    displayStepNumber: { type: Number, required: true },
    templateUuid: { type: String, default: '' },
  },
  emits: ['didValidate', 'update:included'],
  computed: {
    field() {
      return this.fieldProp;
    },
    fieldComponent() {
      return FIELD_COMPONENTS[this.fieldProp.type];
    },
  },
  methods: {
    setOptionalIncluded(included) {
      this.field.included = included;
      if (!included) {
        this.field.isValid = true;
      }
      this.$emit('update:included', included);
      this.$emit('didValidate');
    },
  },
};
</script>
