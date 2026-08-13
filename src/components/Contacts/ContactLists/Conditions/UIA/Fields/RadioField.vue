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
                    v-model="form.valueOne"
                    name="radioField"
                    :choices="
                      field.options.map((option) => ({
                        label: option.display_name,
                        value: option.option_id,
                      }))
                    "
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
export default {
  name: 'RadioField',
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
  },
  emits: ['didValidate'],
  data() {
    let d = this.fieldProp.default;
    if (typeof d !== 'object') {
      d = { option_id: d };
    }
    return {
      form: {
        valueOne: d.option_id,
      },
    };
  },
  created() {
    this.didChange();
  },
  methods: {
    didChange() {
      this.field.default = { option_id: this.form.valueOne };
      this.validate();
    },
    validate() {
      this.field.isValid = true;
      // eslint-disable-next-line no-console
      this.$log('radioField isvalid=', this.field.isValid);
      this.$emit('didValidate');
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'uia_fields';
</style>
