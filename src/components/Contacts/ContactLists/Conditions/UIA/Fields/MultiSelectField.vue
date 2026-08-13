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
          <div class="text-align-left field-body-text"></div>
          <ApolloChoicelist
            v-model="form.selectedOption"
            name="option_check"
            @change="didChange()"
            :choices="operatorChoices"
          />
          <transition name="fade">
            <BBForm v-if="form.selectedOption !== OPERATOR_KEYS.ANY">
              <div class="option-subbody">
                <BBFormItem>
                  <div class="multi-select-field__select">
                    <ApolloSelect
                      @change="didChange()"
                      v-model="form.selectedOptions"
                      :class="form.errorSelect"
                      mode="multi"
                      filterable
                      clearable
                      size="large"
                      value-key="id"
                      placeholder="Select"
                      :choices="optionChoices"
                      style="width: 100%; min-width: 190px"
                    />
                  </div>
                  <LoadingBox v-if="isLoading" />
                </BBFormItem>
              </div>
            </BBForm>
          </transition>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import LoadingBox from '../../../../../Global/LoadingBox.vue';
import * as api from '@/api';
import {
  OPERATOR_KEYS,
  OPERATOR_LABELS,
  DEFAULT_AVAILABLE_OPERATORS,
} from '@/values/multiselect-operators';

export default {
  components: { LoadingBox },
  props: {
    fieldProp: { type: Object, required: true },
    templateUuid: { type: String, default: '' },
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
    availableOptions() {
      // If show array is present and not empty, use it; otherwise show all options (backward compatibility)
      if (
        this.field.show &&
        Array.isArray(this.field.show) &&
        this.field.show.length > 0
      ) {
        return this.field.show;
      }
      return DEFAULT_AVAILABLE_OPERATORS;
    },
    operatorChoices() {
      const choices = [];
      if (this.availableOptions.includes(OPERATOR_KEYS.ANY)) {
        choices.push({
          label: OPERATOR_LABELS[OPERATOR_KEYS.ANY],
          value: OPERATOR_KEYS.ANY,
        });
      }
      if (this.availableOptions.includes(OPERATOR_KEYS.INCLUDE)) {
        choices.push({
          label: OPERATOR_LABELS[OPERATOR_KEYS.INCLUDE],
          value: OPERATOR_KEYS.INCLUDE,
        });
      }
      if (this.availableOptions.includes(OPERATOR_KEYS.EXCLUDE_EXCEPT)) {
        choices.push({
          label: OPERATOR_LABELS[OPERATOR_KEYS.EXCLUDE_EXCEPT],
          value: OPERATOR_KEYS.EXCLUDE_EXCEPT,
        });
      }
      if (this.availableOptions.includes(OPERATOR_KEYS.EXCLUDE)) {
        choices.push({
          label: OPERATOR_LABELS[OPERATOR_KEYS.EXCLUDE],
          value: OPERATOR_KEYS.EXCLUDE,
        });
      }
      if (this.availableOptions.includes(OPERATOR_KEYS.INCLUDE_ONLY)) {
        choices.push({
          label: OPERATOR_LABELS[OPERATOR_KEYS.INCLUDE_ONLY],
          value: OPERATOR_KEYS.INCLUDE_ONLY,
        });
      }
      return choices;
    },
    optionChoices() {
      return this.options.map((opt) => ({
        label: opt.name,
        value: opt,
      }));
    },
  },
  emits: ['didValidate'],
  data() {
    return {
      OPERATOR_KEYS,
      OPERATOR_LABELS,
      isLoading: true,
      options: [],
      form: {
        selectedOptions: [],
        selectedOption: OPERATOR_KEYS.ANY,
        errorSelect: 'error',
      },
    };
  },
  created() {
    this.fetchRemoteData();
  },
  methods: {
    async fetchRemoteData() {
      this.isLoading = true;
      try {
        this.options = await api.getMultiselectItems(
          this.field,
          this.templateUuid
        );
        let d = this.field.default;
        if (Array.isArray(d)) {
          d = { option: OPERATOR_KEYS.ANY, value: d };
        }

        // Determine the default option, respecting the show array
        let defaultOption = d?.option || OPERATOR_KEYS.ANY;

        // If the default option is not in availableOptions, use fallback logic
        if (!this.availableOptions.includes(defaultOption)) {
          // When show is present, prefer 'exclude' as default if available, otherwise use first available
          if (
            this.field.show &&
            Array.isArray(this.field.show) &&
            this.field.show.length > 0
          ) {
            defaultOption = this.availableOptions.includes(
              OPERATOR_KEYS.EXCLUDE
            )
              ? OPERATOR_KEYS.EXCLUDE
              : this.availableOptions[0];
          } else {
            defaultOption = OPERATOR_KEYS.ANY;
          }
        }

        // Set the selected option
        this.form.selectedOption = defaultOption;

        // Set selected values if option is not 'any'
        if (this.form.selectedOption !== OPERATOR_KEYS.ANY) {
          this.form.selectedOptions = d?.value || [];
        }
        this.didChange();
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.isLoading = false;
    },
    didChange() {
      if (this.form.selectedOption === OPERATOR_KEYS.ANY) {
        this.form.selectedOptions = [];
      }
      this.field.default = {
        option: this.form.selectedOption,
        value: this.form.selectedOptions || [],
      };
      this.validate();
    },
    validate() {
      let isValid = true;
      if (
        this.form.selectedOption !== OPERATOR_KEYS.ANY &&
        this.form.selectedOptions.length === 0
      ) {
        isValid = false;
      }
      this.field.isValid = isValid;
      this.form.errorSelect = isValid ? '' : 'error';
      this.$log('multiSelectField isvalid=', this.field.isValid);
      this.$emit('didValidate');
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'uia_fields';

.mt-10 {
  margin-top: 16px;
}

.multi-select-field__select {
  // xpl-input renders .xpl-input-wrapper inside shadow DOM; override its tokens here.
  :deep(xpl-input) {
    --xpl-color-gray-400: #{$bb-color-blue-v2};
    --xpl-color-secondary-lm: #{$bb-color-blue-v2};
  }

  :deep(.apollo-filterable-select .select-input-wrapper .xpl-input-wrapper) {
    border-color: $bb-color-blue-v2 !important;
  }

  :deep(.apollo-filterable-select .select-input-wrapper) {
    &:hover:not(.is-disabled) .xpl-input-wrapper,
    &.is-open .xpl-input-wrapper,
    &:focus-within .xpl-input-wrapper {
      outline: 1px solid $bb-color-blue-v2;
    }
  }
}
</style>
