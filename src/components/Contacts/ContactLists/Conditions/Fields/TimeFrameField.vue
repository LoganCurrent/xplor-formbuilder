<template>
  <div class="field-container">
    <div class="card-condition">
      <div class="bb-row">
        <div style="width: 6.25%" class="step-col bb-col">
          <div class="field-step">
            {{ fieldStep }}
          </div>
        </div>
        <div class="bb-col" style="width: 80.17%">
          <span class="field-title">{{ title }}</span>
          <div class="text-align-left field-body-text"></div>
          <ApolloChoicelist
            v-if="!hideTimeType"
            v-model="showTimeType"
            name="timeframe-option"
            :choices="[
              { label: 'Relative to today', value: 'relative' },
              { label: 'Static time frame', value: 'static' },
            ]"
          />
          <transition name="fade">
            <div class="date-form">
              <BBForm @submit.prevent>
                <BBFormItem>
                  <div
                    v-if="showTimeTypeChecker === 'relative'"
                    class="option-subbody"
                  >
                    <div v-if="!hideFuture" class="subtitle">
                      RELATIVE TO TODAY
                    </div>
                    <ApolloChoicelist
                      v-if="!hideFuture"
                      v-model="dateForm.selectedDateTimeframe"
                      name="relative-future-options"
                      key="relative-future-options"
                      :choices="[
                        { label: 'Within the next', value: 'withinTheNext' },
                        { label: 'At least', value: 'atLeastFuture' },
                        { label: 'Exactly', value: 'exactlyFuture' },
                      ]"
                      @change="
                        $emit(
                          'update:selectedOption',
                          dateForm.selectedDateTimeframe
                        )
                      "
                    />
                    <transition v-if="!hideFuture" name="input">
                      <div
                        v-if="
                          dateForm.selectedDateTimeframe === 'withinTheNext'
                        "
                        class="other-form"
                      >
                        <ApolloNumberInput
                          size="mini"
                          controls-position="right"
                          name="within-next-input"
                          v-model="dateForm.withinTheNextCount"
                          @change="
                            $emit(
                              'update:valueOne',
                              dateForm.withinTheNextCount
                            )
                          "
                          :min="1"
                          :max="1000"
                        />
                        <span class="desc-label">{{ futureLabel }}</span>
                      </div>
                    </transition>
                    <transition v-if="!hideFuture" name="input">
                      <div
                        v-if="
                          dateForm.selectedDateTimeframe === 'withinTheNext'
                        "
                        class="desc-text"
                      >
                        {{
                          'Today would be within the next 0 days. (I.e. “Within the next 1 day” equals today and tomorrow)'
                        }}
                      </div>
                    </transition>
                    <transition v-if="!hideFuture" name="input">
                      <div
                        v-if="
                          dateForm.selectedDateTimeframe === 'atLeastFuture'
                        "
                        class="other-form"
                      >
                        <ApolloNumberInput
                          data-testid="atleast-future-input"
                          size="mini"
                          controls-position="right"
                          name="atleast-future-input"
                          v-model="dateForm.atLeastFutureCount"
                          @change="
                            $emit(
                              'update:valueOne',
                              dateForm.atLeastFutureCount
                            )
                          "
                          :min="1"
                          :max="1000"
                        />
                        <span class="desc-label">{{ futureLabel }}</span>
                      </div>
                    </transition>
                    <transition v-if="!hideFuture" name="input">
                      <div
                        v-if="
                          dateForm.selectedDateTimeframe === 'atLeastFuture'
                        "
                        class="desc-text"
                      >
                        {{
                          'Today would be at least the next 0 days. (I.e. “Within the next 1 day” equals today and tomorrow)'
                        }}
                      </div>
                    </transition>
                    <transition v-if="!hideFuture" name="input">
                      <div
                        v-if="
                          dateForm.selectedDateTimeframe === 'exactlyFuture'
                        "
                        class="other-form"
                      >
                        <ApolloNumberInput
                          size="mini"
                          controls-position="right"
                          name="exactly-future-input"
                          v-model="dateForm.exactlyFutureCount"
                          @change="
                            $emit(
                              'update:valueOne',
                              dateForm.exactlyFutureCount
                            )
                          "
                          :min="1"
                          :max="1000"
                        />
                        <span class="desc-label">{{ futureLabel }}</span>
                      </div>
                    </transition>
                    <transition v-if="!hideFuture" name="input">
                      <div
                        v-if="
                          dateForm.selectedDateTimeframe === 'exactlyFuture'
                        "
                        class="desc-text"
                      >
                        {{ 'Today would be exactly 0 days.' }}
                      </div>
                    </transition>
                    <div v-if="!hidePast" class="subtitle">IN THE PAST</div>
                    <ApolloChoicelist
                      v-if="!hidePast"
                      v-model="dateForm.selectedDateTimeframe"
                      name="relative-past-options"
                      key="relative-past-options"
                      :choices="[
                        ...(goalList
                          ? [
                              {
                                label: 'Since entering the campaign',
                                value: 'sinceEntering',
                              },
                            ]
                          : []),
                        { label: 'Within the last', value: 'withinTheLast' },
                        { label: 'At least', value: 'atLeastPast' },
                        { label: 'Exactly', value: 'exactlyPast' },
                      ]"
                      @change="
                        $emit(
                          'update:selectedOption',
                          dateForm.selectedDateTimeframe
                        )
                      "
                    />

                    <transition v-if="!hidePast" name="input">
                      <div
                        v-if="
                          dateForm.selectedDateTimeframe === 'withinTheLast'
                        "
                        class="other-form"
                      >
                        <ApolloNumberInput
                          size="mini"
                          controls-position="right"
                          v-model="dateForm.withinTheLastCount"
                          name="within-last-input"
                          @change="
                            $emit(
                              'update:valueOne',
                              dateForm.withinTheLastCount
                            )
                          "
                          :min="1"
                          :max="1000"
                        />
                        <span class="desc-label">{{ pastLabel }}</span>
                      </div>
                    </transition>
                    <transition v-if="!hidePast" name="input">
                      <div
                        v-if="
                          dateForm.selectedDateTimeframe === 'withinTheLast'
                        "
                        class="desc-text"
                      >
                        {{
                          'Today is within the last 0 days. (I.e. “Within the last 1 day” equals yesterday and today)'
                        }}
                      </div>
                    </transition>
                    <transition v-if="!hidePast" name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'atLeastPast'"
                        class="other-form"
                      >
                        <ApolloNumberInput
                          size="mini"
                          controls-position="right"
                          v-model="dateForm.atLeastPastCount"
                          name="atleast-past-input"
                          @change="
                            $emit('update:valueOne', dateForm.atLeastPastCount)
                          "
                          :min="1"
                          :max="1000"
                        />
                        <span class="desc-label">{{ pastLabel }}</span>
                      </div>
                    </transition>
                    <transition v-if="!hidePast" name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'atLeastPast'"
                        class="desc-text"
                      >
                        {{
                          'Today is at least 0 days ago. (I.e. “At least 1 day ago” equals today and yesterday)'
                        }}
                      </div>
                    </transition>
                    <transition v-if="!hidePast" name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'exactlyPast'"
                        class="other-form"
                      >
                        <ApolloNumberInput
                          size="mini"
                          name="exactly-past-input"
                          controls-position="right"
                          v-model="dateForm.exactlyPastCount"
                          @change="
                            $emit('update:valueOne', dateForm.exactlyPastCount)
                          "
                          :min="1"
                          :max="1000"
                        />
                        <span class="desc-label">{{ pastLabel }}</span>
                      </div>
                    </transition>
                    <transition v-if="!hidePast" name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'exactlyPast'"
                        class="desc-text"
                      >
                        {{
                          'Today is exactly 0 days. (I.e. “Exactly 1 day ago” equals yesterday)'
                        }}
                      </div>
                    </transition>
                  </div>
                  <div
                    v-if="showTimeTypeChecker === 'static'"
                    class="option-subbody"
                  >
                    <div class="subtitle">STATIC TIME FRAME</div>
                    <ApolloChoicelist
                      v-model="dateForm.selectedDateTimeframe"
                      name="static-options"
                      key="static-options"
                      :choices="[
                        { label: 'Before', value: 'before' },
                        { label: 'After', value: 'after' },
                        { label: 'Between', value: 'between' },
                        { label: 'On a specific date', value: 'specificDate' },
                        { label: 'All time', value: 'allTime' },
                      ]"
                      @change="selectedDateTimeframeChange"
                    />
                    <transition name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'before'"
                        class="other-form"
                      >
                        <ApolloInputDate
                          name="before-input"
                          v-model="dateForm.beforeDate"
                          @change="(value) => $emit('update:valueOne', value)"
                          placeholder="Pick a date"
                        />
                      </div>
                    </transition>
                    <transition name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'before'"
                        class="desc-text"
                      >
                        {{
                          'The date selected is not included (i.e. “Before Oct 10th” equals Oct 9th and before)'
                        }}
                      </div>
                    </transition>
                    <transition name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'after'"
                        class="other-form"
                      >
                        <ApolloInputDate
                          v-model="dateForm.afterDate"
                          name="after-input"
                          @change="(value) => $emit('update:valueOne', value)"
                          placeholder="Pick a date"
                        />
                      </div>
                    </transition>
                    <transition name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'after'"
                        class="desc-text"
                      >
                        {{
                          'This does not include the selection (i.e. “After Oct 10th” equals Oct 11th and after)'
                        }}
                      </div>
                    </transition>
                    <transition name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'between'"
                        class="other-form"
                      >
                        <ApolloInputDate
                          @change="(value) => $emit('update:valueOne', value)"
                          name="between-input"
                          v-model="dateForm.betweenDate"
                          mode="range"
                        />
                      </div>
                    </transition>
                    <transition name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'between'"
                        class="desc-text"
                      >
                        {{
                          'This will include both selections (i.e. “Between Oct 1st and Oct 3rd” equals Oct 1st, 2nd and 3rd)'
                        }}
                      </div>
                    </transition>
                    <transition name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'specificDate'"
                        class="other-form"
                      >
                        <ApolloInputDate
                          name="specific-date-input"
                          @change="(value) => $emit('update:valueOne', value)"
                          v-model="dateForm.specificDate"
                          placeholder="Pick a date"
                        />
                      </div>
                    </transition>
                    <transition name="input">
                      <div
                        v-if="dateForm.selectedDateTimeframe === 'specificDate'"
                        class="desc-text"
                      >
                        {{ '' }}
                      </div>
                    </transition>
                    <div
                      v-if="
                        showLabel &&
                        dateForm.selectedDateTimeframe === 'allTime'
                      "
                      class="desc-text"
                    >
                      {{ descLabel }}
                    </div>
                  </div>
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
  props: [
    'fieldIndex',
    'title',
    'fieldStep',
    'selectedOption',
    'valueOne',
    'futureLabel',
    'pastLabel',
    'hideTimeType',
    'hidePast',
    'hideFuture',
    'goalList',
    'id',
    'descLabel',
    'showLabel',
  ],
  emits: ['update:valueOne', 'update:selectedOption'],
  data() {
    return {
      dateForm: {
        selectedDateTimeframe: this.selectedOption,
        withinTheNextCount: null,
        atLeastFutureCount: null,
        exactlyFutureCount: null,
        withinTheLastCount: null,
        atLeastPastCount: null,
        exactlyPastCount: null,
        betweenDate: null,
        beforeDate: null,
        afterDate: null,
        specificDate: null,
        sinceEnteringCount: null,
        allTime: null,
      },
      showTimeType: 'value',
      showRelative: false,
      showStatic: false,
      rules: {
        selectedDateTimeframe: [
          {
            message: 'This field is required.',
            validator: (value) => !!value,
          },
        ],
      },
      fieldErrors: {
        selectedDateTimeframe: '',
      },
    };
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    selectedDateTimeframeChange(value) {
      this.$emit('update:selectedOption', value);
      this.validateField(value, 'selectedDateTimeframe');
    },
  },
  created() {
    const fieldValue = this.valueOne;
    switch (this.selectedOption) {
      case 'withinTheNext':
        this.dateForm.withinTheNextCount = fieldValue;
        break;
      case 'atLeastFuture':
        this.dateForm.atLeastFutureCount = fieldValue;
        break;
      case 'exactlyFuture':
        this.dateForm.exactlyFutureCount = fieldValue;
        break;
      case 'sinceEntering':
        this.dateForm.sinceEnteringCount = fieldValue;
        break;
      case 'withinTheLast':
        this.dateForm.withinTheLastCount = fieldValue;
        break;
      case 'atLeastPast':
        this.dateForm.atLeastPastCount = fieldValue;
        break;
      case 'exactlyPast':
        this.dateForm.exactlyPastCount = fieldValue;
        break;
      case 'before':
        this.dateForm.beforeDate = fieldValue;
        break;
      case 'after':
        this.dateForm.afterDate = fieldValue;
        break;
      case 'between':
        this.dateForm.betweenDate = fieldValue;
        break;
      case 'specificDate':
        this.dateForm.specificDate = fieldValue;
        break;
      case 'allTime':
        this.dateForm.allTime = fieldValue;
        break;
      default:
    }
    if (this.hideTimeType === 'static') {
      this.showTimeType = 'relative';
    } else if (this.hideTimeType === 'relative') {
      this.showTimeType = 'static';
    }

    const SHOW_RELATIVE_OPTIONS = [
      'withinTheNext',
      'atLeastFuture',
      'exactlyFuture',
      'sinceEntering',
      'withinTheLast',
      'atLeastPast',
      'exactlyPast',
    ];
    const SHOW_STATIC_OPTIONS = [
      'before',
      'after',
      'between',
      'specificDate',
      'allTime',
    ];

    if (SHOW_RELATIVE_OPTIONS.includes(this.selectedOption)) {
      this.showTimeType = 'relative';
    } else if (SHOW_STATIC_OPTIONS.includes(this.selectedOption)) {
      this.showTimeType = 'static';
    }
  },
  watch: {
    selectedOption() {
      this.$emit('update:valueOne', 1);
      this.dateForm.withinTheNextCount = null;
      this.dateForm.atLeastFutureCount = null;
      this.dateForm.exactlyFutureCount = null;
      this.dateForm.withinTheLastCount = null;
      this.dateForm.atLeastPastCount = null;
      this.dateForm.exactlyPastCount = null;
      this.dateForm.betweenDate = null;
      this.dateForm.beforeDate = null;
      this.dateForm.afterDate = null;
      this.dateForm.specificDate = null;
      this.dateForm.sinceEnteringCount = null;
    },
    showTimeType(newValue, oldValue) {
      if (
        this.$store.getters.featureFlags.newCustomAutomationSegment &&
        oldValue !== 'value'
      ) {
        this.$emit('update:selectedOption', null);
      }
    },
  },
  computed: {
    showTimeTypeChecker() {
      if (this.showTimeType === 'relative') {
        return 'relative';
      } else if (this.showTimeType === 'static') {
        return 'static';
      }
      return null;
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
@import 'src/scss/global/_new_main.scss';
.card-condition {
  background-color: #ffffff;
  border: solid 1px var(--xpl-color-gray-400);
  box-shadow: none;
  border-radius: 0;
  cursor: auto;
}
.card-condition:hover {
  background-color: #ffffff;
  cursor: auto;
}
.field-step {
  height: 1.5rem;
  width: 1.5rem;
  background-color: $bb-color-blue-v2;
  font-family: $primary-bb-font-family;
  font-size: $base-font-size;
  color: #ffffff;
  border-radius: 50%;
  text-align: center;
  margin: $space-base-inline;
}
.field-body-text {
  font-family: $primary-bb-font-family;
  font-weight: 400;
  font-size: $base-loose-font-size;
  color: #00152a;
  line-height: $loose-line-height;
}
.field-title {
  font-family: $primary-bb-font-family;
  font-weight: 700;
  font-size: $base-font-size;
  color: $base-color-black-v2;
  line-height: $loose-medium-line-height;
}
.option-body {
  margin-top: 0;
}
.radio-btn {
  margin-top: $space-extra-tight;
  margin-bottom: $space-extra-tight;
}
.static {
  display: block;
}
.relative {
  margin-top: 24px;
}
.checks {
  font-family: $primary-bb-font-family !important;
  font-size: 12px;
  line-height: 16px;
  color: #39414a !important;
  font-weight: 700;
}
.option-subbody {
  padding-left: 26px;
}
.subtitle {
  margin-bottom: 8px;
}
.field-container {
  margin-top: 28px;
}
</style>
