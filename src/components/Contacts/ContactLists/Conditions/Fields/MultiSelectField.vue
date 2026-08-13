<template>
  <div class="field-container">
    <div class="card-condition">
      <div class="bb-row">
        <div style="width: 6.25%" class="step-col bb-col">
          <div class="field-step">
            {{ fieldStep }}
          </div>
        </div>
        <div class="bb-col" style="width: 50%">
          <span class="field-title">{{ title }}</span>
          <BBForm>
            <div class="option-body">
              <!-- First Selection -->
              <BBFormItem>
                <ApolloChoicelist
                  v-model="multiForm.specificChoice"
                  name="specific_choice"
                  @change="
                    $emit('update:specificChoice', multiForm.specificChoice)
                  "
                  :choices="firstSelectionChoices"
                />
              </BBFormItem>
              <div
                class="d-flex mb-10 inner-field-padding"
                v-if="multiForm.specificChoice === 'specific'"
              >
                <!-- Second Selection -->
                <BBFormItem class="speciic-choice-item">
                  <ApolloChoicelist
                    v-model="multiForm.exclusionChoice"
                    name="exclusion_choice"
                    @change="
                      $emit('update:exclusionChoice', multiForm.exclusionChoice)
                    "
                    :choices="[
                      { label: specificAnyLabel, value: 'any' },
                      { label: specificExclusionLabel, value: 'except' },
                    ]"
                  />
                </BBFormItem>
              </div>
              <BBFormItem
                class="inner-field-padding"
                v-if="multiForm.specificChoice === 'specific'"
              >
                <ApolloSelect
                  @change="(value) => $emit('update:selectedOptions', value)"
                  v-model="multiForm.selectedOptions"
                  style="width: 100%; margin: 8px 0; display: block"
                  mode="multi"
                  filterable
                  clearable
                  size="large"
                  :value-key="selectKey"
                  placeholder="Select"
                  :choices="optionChoices"
                />
              </BBFormItem>
            </div>
          </BBForm>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
export default {
  props: [
    'fieldIndex',
    'anyLabel',
    'specificLabel',
    'specificAnyLabel',
    'specificExclusionLabel',
    'title',
    'fieldStep',
    'selectedOptions',
    'specificChoice',
    'exclusionChoice',
    'options',
    'selectKey',
    'id',
    'typeToSearch',
    'labelFormat',
  ],
  emits: [
    'update:selectedOptions',
    'update:specificChoice',
    'update:exclusionChoice',
  ],
  data() {
    return {
      MAX_ITEMS: 500,
      multiForm: {
        selectedOptions: this.selectedOptions,
        specificChoice: this.specificChoice,
        exclusionChoice: this.exclusionChoice,
      },
    };
  },
  computed: {
    firstSelectionChoices() {
      const choices = [];
      if (this.anyLabel) {
        choices.push({ label: this.anyLabel, value: 'any' });
      }
      if (this.specificLabel) {
        choices.push({ label: this.specificLabel, value: 'specific' });
      }
      return choices;
    },
    optionChoices() {
      const opts = Array.isArray(this.options)
        ? this.options
        : Object.values(this.options);

      return opts.map((opt) => ({
        label: this.labelFormat ? this.labelFormat(opt.name) : opt.name,
        value: opt,
      }));
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
@import 'src/scss/global/_new_main.scss';

.mb-10 {
  margin-bottom: 10px;
}

.card-condition {
  border: solid 1px var(--xpl-color-gray-400);
  box-shadow: none;
  border-radius: 0;
  background-color: #ffffff;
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

.field-title {
  font-family: $primary-bb-font-family;
  font-weight: 700;
  font-size: $base-font-size;
  color: $base-color-black-v2;
  line-height: $loose-medium-line-height;
}

.field-label-text {
  display: block;
}

.radio-btn {
  margin-top: $space-extra-tight;
  margin-bottom: $space-extra-tight;
}

.option-body {
  margin-top: 20px;
}

.desc-text {
  margin: 4px 0 4px 0;
  margin-left: 0;
}

.field-body-text {
  font-family: $primary-bb-font-family;
  font-weight: 400;
  font-size: $base-loose-font-size;
  color: #00152a;
  line-height: $loose-line-height;
  margin-top: $space-loose;
}

.more-summary {
  font-size: 14px;
  color: #617080;
}

.result {
  margin-right: 8px;
}

.field-container {
  margin-top: 28px;
}

.inner-field-padding {
  padding-left: 24px;
}

.position-relative {
  position: relative;
}

.position-absolute {
  position: absolute;
  display: block;
  top: 22px;
  left: 8px;
}
</style>
