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
          <div
            class="text-align-left field-body-text"
            v-if="showTimeTypeOptions"
          ></div>
          <!--          -->
          <div v-if="showTimeTypeOptions">
            <ApolloChoicelist
              v-model="showTimeType"
              name="relative-options"
              key="relative-options"
              :choices="[
                { label: 'Relative to today', value: 'relative' },
                { label: 'Static time frame', value: 'static' },
              ]"
              @change="didSelect()"
            />
          </div>
          <!--          -->
          <transition name="fade">
            <div class="date-form">
              <BBForm>
                <BBFormItem>
                  <div
                    v-if="showTimeTypeChecker === 'relative'"
                    class="option-subbody"
                  >
                    <!--                    -->
                    <!--                    -->
                    <div v-if="this.showRelativeToday" class="subtitle">
                      RELATIVE TO TODAY
                    </div>
                    <ApolloChoicelist
                      v-model="form.selectedOption"
                      name="relative-today-options"
                      key="relative-today-options"
                      :choices="
                        relativeTodayOptions.map((option) => ({
                          label: option.label,
                          value: option.field,
                        }))
                      "
                      @change="($event) => didChange($event)"
                    />
                    <div
                      v-for="option in relativeTodayOptions"
                      :key="option.id"
                    >
                      <transition name="input">
                        <div v-if="form.selectedOption === option.field">
                          <div class="other-form">
                            <ApolloNumberInput
                              v-model="form.valueOne"
                              size="mini"
                              controls-position="right"
                              @change="didChange()"
                              :min="0"
                              :max="999"
                            />
                            <span class="desc-label">days</span>
                          </div>
                          <div
                            v-if="option.description"
                            class="desc-text"
                            v-html="option.description"
                          ></div>
                        </div>
                      </transition>
                    </div>
                    <!--                    -->
                    <!--                    -->
                    <div v-if="this.showRelativePast" class="subtitle">
                      IN THE PAST
                    </div>
                    <ApolloChoicelist
                      v-model="form.selectedOption"
                      name="relative-past-options"
                      key="relative-past-options"
                      :choices="
                        relativePastOptions.map((option) => ({
                          label: option.label,
                          value: option.field,
                        }))
                      "
                      @change="($event) => didChange($event)"
                    />
                    <div v-for="option in relativePastOptions" :key="option.id">
                      <transition name="input">
                        <div v-if="form.selectedOption === option.field">
                          <div class="other-form">
                            <ApolloNumberInput
                              v-model="form.valueOne"
                              size="mini"
                              controls-position="right"
                              @change="didChange()"
                              :min="0"
                              :max="1000"
                            />
                            <span class="desc-label">days</span>
                          </div>
                          <div
                            v-if="option.description"
                            class="desc-text"
                            v-html="option.description"
                          ></div>
                        </div>
                      </transition>
                    </div>
                  </div>
                  <!--                    -->
                  <!--                    -->
                  <div
                    v-if="showTimeTypeChecker === 'static'"
                    class="option-subbody"
                  >
                    <div class="subtitle">STATIC TIME FRAME</div>
                    <ApolloChoicelist
                      v-model="form.selectedOption"
                      name="static-options"
                      key="static-options"
                      :choices="
                        staticOptions.map((option) => ({
                          label: option.label,
                          value: option.field,
                        }))
                      "
                      @change="($event) => didChange($event)"
                    />
                    <div v-for="option in staticOptions" :key="option.id">
                      <transition name="input">
                        <div v-if="form.selectedOption === option.field">
                          <div class="other-form" v-if="option.showDatePicker">
                            <ApolloInputDate
                              v-if="option.field !== 'between'"
                              v-model="form.valueDate"
                              @change="didChange()"
                              format="MMM dd, yyyy"
                              placeholder="Pick a date"
                              required="true"
                            />
                            <ApolloInputDate
                              v-else
                              v-model="form.valueRange"
                              @change="didChange()"
                              format="MMM dd, yyyy"
                              mode="range"
                              required="true"
                            />
                          </div>
                          <div
                            v-if="option.description"
                            class="desc-text"
                            v-html="option.description"
                          ></div>
                        </div>
                      </transition>
                    </div>
                  </div>
                  <!--                    -->
                  <!--                    -->
                </BBFormItem>
              </BBForm>
            </div>
          </transition>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
export default {
  props: {
    fieldProp: { type: Object, required: true },
    /** When set (e.g. only non-hidden steps), overrides template `step` in the badge */
    displayStepNumber: { type: Number, default: null },
    embedInAccordion: { type: Boolean, default: false },
  },
  emits: ['didValidate'],
  data() {
    return {
      isPristine: true,
      form: {
        selectedOption: null,
        valueOne: null,
        valueTwo: null,
        valueDate: null,
        valueRange: null,
      },
      showTimeType: null,
      //
      showRelativeToday: false,
      showRelativePast: false,
      showStatic: false,
      lastRelativeOption: null,
      lastStaticOption: null,
      options: {
        //
        within_the_next: {
          relative: true,
          future: true,
          label: 'Within the next',
          description:
            'Today would be within the next 0 days. (I.e. “Within the next 1 day” equals today and tomorrow)',
        }, // REL.TODAY, F
        at_least_in_future: {
          relative: true,
          future: true,
          label: 'At Least',
          description:
            'Today would be at least the next 0 days. (I.e. “Within the next 1 day” equals today and tomorrow)',
        }, // REL.TODAY, F
        exactly_in_future: {
          relative: true,
          future: true,
          label: 'Exactly',
          description: 'Today would be exactly 0 days.',
        }, // REL.TODAY, F
        less_than_in_future: {
          relative: true,
          future: true,
          label: 'Less than',
        },
        greater_than_in_future: {
          relative: true,
          future: true,
          label: 'Greater than',
        },
        //
        within_the_last: {
          relative: true,
          future: false,
          label: 'Within the last',
          description:
            'Today is within the last 0 days. (I.e. “Within the last 1 day” equals yesterday and today)',
        }, // PAST, F
        at_least_in_past: {
          relative: true,
          future: false,
          label: 'At least',
          description:
            'Today is at least 0 days ago. (I.e. “At least 1 day ago” equals today and yesterday)',
        }, // PAST, F
        exactly_in_past: {
          relative: true,
          future: false,
          label: 'Exactly',
          description:
            'Today is exactly 0 days. (I.e. “Exactly 1 day ago” equals yesterday)',
        }, // PAST, F
        less_than_in_past: {
          relative: true,
          future: false,
          label: 'Less than',
        },
        greater_than_in_past: {
          relative: true,
          future: false,
          label: 'Greater than',
        },
        //
        //
        none: {
          relative: false,
          label: 'None',
          description: null,
          showDatePicker: false,
        }, // STATIC
        before: {
          relative: false,
          label: 'Before',
          description:
            'The date selected is not included (i.e. “Before Oct 10th” equals Oct 9th and before)',
          showDatePicker: true,
        }, // STATIC
        after: {
          relative: false,
          label: 'After',
          description:
            'This does not include the selection (i.e. “After Oct 10th” equals Oct 11th and after',
          showDatePicker: true,
        }, // STATIC
        between: {
          relative: false,
          label: 'Between',
          description:
            'This will include both selections (i.e. “Between Oct 1st and Oct 3rd” equals Oct 1st, 2nd and 3rd)',
          showDatePicker: true,
        }, // STATIC
        specific: {
          relative: false,
          label: 'On a specific date',
          description: null,
          showDatePicker: true,
        }, // STATIC
        all_time: {
          relative: false,
          label: 'All time',
          description: null,
          showDatePicker: false,
        }, // STATIC
      },
      relativeTodayOptions: [],
      relativePastOptions: [],
      staticOptions: [],
    };
  },
  created() {
    // what to show
    this.showRelativeToday = false;
    this.showRelativePast = false;
    this.showStatic = false;
    (this.field.show || []).forEach((field) => {
      const o = this.options[field];
      if (!o) {
        return;
      }
      o.field = field;
      if (o.relative) {
        if (o.future) {
          this.showRelativeToday = true;
          this.relativeTodayOptions.push(o);
        } else {
          this.showRelativePast = true;
          this.relativePastOptions.push(o);
        }
      } else {
        this.showStatic = true;
        this.staticOptions.push(o);
      }
    });
    //
    this.relativeTodayOptions.forEach((o) => {
      if (!this.lastRelativeOption) {
        this.lastRelativeOption = o.field;
      }
    });
    this.relativePastOptions.forEach((o) => {
      if (!this.lastRelativeOption) {
        this.lastRelativeOption = o.field;
      }
    });
    this.staticOptions.forEach((o) => {
      if (!this.lastStaticOption) {
        this.lastStaticOption = o.field;
      }
    });
    //
    if (this.showStatic && !(this.showRelativeToday || this.showRelativePast)) {
      this.showTimeType = 'static';
      if (this.staticOptions.length === 1) {
        this.form.selectedOption = this.staticOptions[0].field;
      }
    }
    if (!this.showStatic && (this.showRelativeToday || this.showRelativePast)) {
      this.showTimeType = 'relative';
    }
    if (this.field && !this.field.default) {
      this.field.default = { option: null, value: [] };
    }
    if (this.field?.default && typeof this.field.default === 'string') {
      this.field.default = { option: this.field.default, value: [] };
    }
    if (this.field?.default?.option) {
      let values;
      if (Array.isArray(this.field.default.value)) {
        values = this.field.default.value;
      } else {
        values = [this.field.default.value, null];
      }
      const o = this.options[this.field.default.option];
      if (o) {
        if (o.field === 'between') {
          this.form.valueRange = values;
        } else if (!o.relative && o.showDatePicker !== false) {
          this.form.valueDate = values[0];
        } else if (o.relative) {
          this.form.valueOne = values[0];
          this.form.valueTwo = values[1];
        }
        this.form.selectedOption = o.field;
        this.lastOption(o.field);
      }
    }
    if (this.form.selectedOption) {
      const o = this.options[this.form.selectedOption];
      if (o) {
        this.showTimeType = o.relative ? 'relative' : 'static';
        this.form.selectedOption = o.field;
        this.lastOption(o.field);
      }
    } else {
      const firstRelativeOption =
        this.relativeTodayOptions[0] || this.relativePastOptions[0];
      const firstOption =
        firstRelativeOption ||
        (this.staticOptions.length === 1 ? this.staticOptions[0] : null);
      if (firstOption) {
        this.form.selectedOption = firstOption.field;
        this.showTimeType = firstOption.relative ? 'relative' : 'static';
        if (firstOption.relative) {
          this.form.valueOne = this.form.valueOne ?? 1;
        }
        this.lastOption(firstOption.field);
      }
    }
    if (this.form.selectedOption) {
      this.didChange();
    }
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
    showTimeTypeChecker() {
      if (this.showTimeType === 'relative') {
        return 'relative';
      } else if (this.showTimeType === 'static') {
        return 'static';
      }
      return null;
    },
    showTimeTypeOptions() {
      return (
        this.showStatic && (this.showRelativePast || this.showRelativeToday)
      );
    },
  },
  methods: {
    lastOption(field) {
      const o = this.options[field];
      if (o) {
        if (o.relative) {
          this.lastRelativeOption = o.field;
        } else {
          this.lastStaticOption = o.field;
        }
      }
    },
    didSelect() {
      const o = this.options[this.form.selectedOption];
      if (this.showTimeType === 'relative' && (!o || (o && !o.relative))) {
        this.form.selectedOption = this.lastRelativeOption;
      }
      if (this.showTimeType === 'static' && (!o || (o && o.relative))) {
        this.form.selectedOption = this.lastStaticOption;
      }
      this.didChange(this.form.selectedOption);
    },
    didChange(newOption) {
      this.isPristine = false;
      if (newOption) {
        this.field.default.option = newOption;
      }
      const o = this.options[this.form.selectedOption];
      if (!o) {
        return;
      }
      if (!this.field.default.option) {
        this.field.default.option = this.form.selectedOption;
      }
      if (o.field === 'all_time' || o.field === 'none') {
        this.field.default.value = [];
      } else if (o.relative) {
        this.field.default.value = [this.form.valueOne || 0];
      } else if (o.field === 'between') {
        this.field.default.value = this.form.valueRange;
      } else {
        this.field.default.value = [this.form.valueDate];
      }
      this.$log(JSON.stringify(this.field.default));
      this.lastOption(this.form.selectedOption);
      this.validate();
    },
    validate() {
      const o = this.options[this.form.selectedOption];
      if (!o) {
        return;
      }
      if (this.showTimeTypeOptions && !this.showTimeTypeChecker) {
        this.field.isValid = false;
        this.$emit('didValidate');
        return;
      }
      let isValid = true;
      if (o.relative) {
        isValid = this.form.valueOne >= 0;
      } else if (o.field === 'between') {
        const range = this.form.valueRange;
        isValid = !!range && !!range[0] && !!range[1];
      } else {
        isValid = !!this.form.valueDate || !o.showDatePicker;
      }
      this.field.isValid = isValid;
      this.$log('timeframeField isvalid=', this.field.isValid);
      this.$emit('didValidate');
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'uia_fields';
</style>
