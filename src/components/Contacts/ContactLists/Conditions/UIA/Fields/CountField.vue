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
          :class="embedInAccordion ? '' : 'body-col bb-col'"
          :style="embedInAccordion ? null : { width: '91.67%' }"
        >
          <span v-if="!embedInAccordion" class="field-title">{{
            field.name
          }}</span>
          <transition name="fade">
            <BBForm class="field-form">
              <BBFormItem>
                <div class="option-body" @click.stop>
                  <ApolloChoicelist
                    v-model="form.selectedOption"
                    name="count-options"
                    @change="didChange"
                    :choices="
                      this.field.show.map((v) => ({
                        label: $store.state.featureFlags
                          .newOperatorNameInConditionBuilder
                          ? operatorDisplayMap[v]
                          : EN[v] || operatorDisplayMap[v],
                        value: v,
                      }))
                    "
                  />
                  <!--                  -->
                  <div v-for="v of this.field.show" :key="v.__id">
                    <transition name="input">
                      <div v-if="form.selectedOption === v" class="other-form">
                        <ApolloNumberInput
                          v-model="form.valueOne"
                          size="mini"
                          controls-position="right"
                          :class="errorBetween(v)"
                          @change="didChange()"
                          :max="9999"
                          :min="1"
                        />
                        <div v-if="v === 'between'" class="and-text">AND</div>
                        <ApolloNumberInput
                          v-if="v === 'between'"
                          v-model="form.valueTwo"
                          size="mini"
                          :class="errorBetween(v)"
                          controls-position="right"
                          @change="didChange()"
                          :max="9999"
                          :min="1"
                        />
                      </div>
                    </transition>
                  </div>
                  <!--                  -->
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
import { OPERATOR_DISPLAY_MAP } from '@/values/conditionOperators';

export default {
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
    return {
      isPristine: true,
      EN: {
        at_least: 'At Least',
        exactly: 'Exactly',
        less_than: 'Less Than',
        between: 'Between',
        more_than: 'More Than',
      },
      operatorDisplayMap: OPERATOR_DISPLAY_MAP,
      form: {
        selectedOption: null,
        valueOne: null,
        valueTwo: null,
      },
    };
  },
  created() {
    if (this.field && this.field.default) {
      this.form.selectedOption = this.field.default.option;
      this.form.valueOne = this.field.default.value[0];
      this.form.valueTwo = this.field.default.value[1];
    } else if (this.field && !this.field.default) {
      // Initialize default object if it doesn't exist
      this.field.default = {
        option: null,
        value: [null, null],
      };
    }
    this.didChange();
  },
  methods: {
    errorBetween(type) {
      if (type === 'between') {
        const isValid = this.isValidBetween();
        return isValid ? '' : 'error';
      }
      return '';
    },
    didChange() {
      this.isPristine = false;
      if (this.field && !this.field.default) {
        this.field.default = {
          option: null,
          value: [null, null],
        };
      }
      if (this.field && this.field.default) {
        this.field.default.option = this.form.selectedOption;
        this.field.default.value = [this.form.valueOne, this.form.valueTwo];
      }
      this.validate();
    },
    isValidBetween() {
      const isValid =
        !!this.form.valueOne &&
        !!this.form.valueTwo &&
        this.form.valueOne <= this.form.valueTwo;
      return isValid;
    },
    validate() {
      if (this.form.selectedOption === 'between') {
        this.field.isValid = this.isValidBetween();
      } else {
        this.field.isValid = !!this.form.valueOne;
      }
      this.$log('countField isvalid=', this.field.isValid);
      this.$emit('didValidate');
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'uia_fields';
</style>
