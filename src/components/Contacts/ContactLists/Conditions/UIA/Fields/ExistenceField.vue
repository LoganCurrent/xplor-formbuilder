<template>
  <div
    :class="embedInAccordion ? 'optional-step-field-body' : 'field-container'"
  >
    <div :class="embedInAccordion ? '' : 'card-condition'">
      <div :class="embedInAccordion ? '' : 'bb-row'">
        <div
          v-if="!embedInAccordion"
          style="width: 6.25%"
          class="step-col bb-col"
        >
          <div class="field-step">{{ stepBadge }}</div>
        </div>
        <div
          :class="embedInAccordion ? '' : 'bb-col'"
          :style="embedInAccordion ? null : { width: '91.67%' }"
        >
          <span v-if="!embedInAccordion" class="field-title">{{
            field.name
          }}</span>
          <transition name="fade">
            <BBForm class="bool-form">
              <BBFormItem>
                <div class="option-body">
                  <ApolloChoicelist
                    v-model="form.selectedOption"
                    name="existenceField"
                    :choices="choices"
                    @input="didChange"
                  />
                </div>
              </BBFormItem>
            </BBForm>
          </transition>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { EXISTENCE_OPERATOR_LABELS } from '@/values/conditionOperators';

export default {
  name: 'ExistenceField',
  props: {
    fieldProp: { type: Object, required: true },
    displayStepNumber: { type: Number, default: null },
    embedInAccordion: { type: Boolean, default: false },
  },
  computed: {
    field() {
      return this.fieldProp;
    },
    stepBadge() {
      return this.displayStepNumber != null
        ? this.displayStepNumber
        : this.field.step;
    },
    choices() {
      return this.field.show.map((value) => ({
        label: EXISTENCE_OPERATOR_LABELS[value] || value,
        value,
      }));
    },
  },
  emits: ['didValidate'],
  data() {
    const defaultOption =
      this.fieldProp.default?.option || this.fieldProp.show[0];
    return {
      form: {
        selectedOption: defaultOption,
      },
    };
  },
  created() {
    this.didChange();
  },
  methods: {
    didChange() {
      this.field.default = { option: this.form.selectedOption };
      this.validate();
    },
    validate() {
      this.field.isValid = Boolean(this.form.selectedOption);
      this.$emit('didValidate');
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'uia_fields';
</style>
