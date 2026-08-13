<template>
  <div class="field-container">
    <div class="card-condition">
      <div class="bb-row">
        <div style="width: 6.25%" class="step-col bb-col">
          <div class="field-step">
            {{ fieldStep }}
          </div>
        </div>
        <div style="width: 50%" class="body-col bb-col">
          <span class="field-title">{{ title }}</span>
          <transition name="fade">
            <BBForm class="field-form">
              <BBFormItem>
                <div class="option-body" @click.stop>
                  <ApolloChoicelist
                    v-model="countForm.selectedTimeFrame"
                    name="atleast-option"
                    @change="
                      $emit('update:selection', countForm.selectedTimeFrame)
                    "
                    :choices="[
                      { label: 'At Least', value: 'atLeast' },
                      { label: 'Less Than', value: 'lessThan' },
                      { label: 'Exactly', value: 'exactly' },
                      { label: 'Between', value: 'between' },
                    ]"
                  />
                  <transition name="input">
                    <div
                      v-if="countForm.selectedTimeFrame === 'atLeast'"
                      class="other-form"
                    >
                      <ApolloNumberInput
                        name="atleast-input"
                        size="mini"
                        controls-position="right"
                        v-model="countForm.moreThanCount"
                        @change="
                          $emit('update:countOne', countForm.moreThanCount)
                        "
                        :min="1"
                      />
                      <span class="desc-label">{{ countType }}</span>
                    </div>
                  </transition>
                  <transition name="input">
                    <div
                      v-if="countForm.selectedTimeFrame === 'atLeast'"
                      class="desc-text"
                    >
                      {{ moreThanText }}
                    </div>
                  </transition>
                  <transition name="input">
                    <div
                      v-if="countForm.selectedTimeFrame === 'lessThan'"
                      class="other-form"
                    >
                      <ApolloNumberInput
                        name="lessthan-input"
                        size="mini"
                        controls-position="right"
                        v-model="countForm.lessThanCount"
                        @change="
                          $emit('update:countOne', countForm.lessThanCount)
                        "
                        :min="1"
                      />
                      <span class="desc-label">{{ countType }}</span>
                    </div>
                  </transition>
                  <transition name="input">
                    <div
                      v-if="countForm.selectedTimeFrame === 'lessThan'"
                      class="desc-text"
                    >
                      {{ lessThanText }}
                    </div>
                  </transition>
                  <transition name="input">
                    <div
                      v-if="countForm.selectedTimeFrame === 'exactly'"
                      class="other-form"
                    >
                      <ApolloNumberInput
                        v-if="Number.isInteger(exactlyMinDefaultVal)"
                        name="exactly-input"
                        size="mini"
                        controls-position="right"
                        v-model="countForm.exactlyCountVal"
                        @change="
                          $emit('update:countOne', countForm.exactlyCountVal)
                        "
                        :min="exactlyMinDefaultVal"
                      />

                      <ApolloNumberInput
                        v-if="!Number.isInteger(exactlyMinDefaultVal)"
                        name="exactly-input"
                        size="mini"
                        controls-position="right"
                        v-model="countForm.exactlyCount"
                        @change="
                          $emit('update:countOne', countForm.exactlyCount)
                        "
                        :min="1"
                      />
                      <span class="desc-label">{{ countType }}</span>
                    </div>
                  </transition>
                  <transition name="input">
                    <div
                      v-if="countForm.selectedTimeFrame === 'between'"
                      class="other-form"
                    >
                      <ApolloNumberInput
                        name="between-input-one"
                        size="mini"
                        controls-position="right"
                        v-model="countForm.minVisitsNumber"
                        @change="
                          $emit('update:countOne', countForm.minVisitsNumber)
                        "
                        :min="1"
                      />
                      <div class="and-text">AND</div>
                      <ApolloNumberInput
                        name="between-input-two"
                        size="mini"
                        controls-position="right"
                        v-model="countForm.maxVisitsNumber"
                        @change="
                          $emit('update:countTwo', countForm.maxVisitsNumber)
                        "
                        :min="1"
                      />
                      <span class="desc-label">{{ countType }}</span>
                    </div>
                  </transition>
                  <transition name="input">
                    <div
                      v-if="countForm.selectedTimeFrame === 'between'"
                      class="desc-text"
                    >
                      {{ betweenText }}
                    </div>
                  </transition>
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
  props: [
    'fieldIndex',
    'title',
    'fieldStep',
    'selection',
    'countOne',
    'countTwo',
    'countType',
    'moreThanText',
    'lessThanText',
    'betweenText',
    'id',
    'exactlyMinDefaultVal',
  ],
  emits: ['update:selection', 'update:countOne', 'update:countTwo'],
  data() {
    return {
      countForm: {
        selectedTimeFrame: this.selection,
        minVisitsNumber: null,
        maxVisitsNumber: null,
        moreThanCount: null,
        lessThanCount: null,
        exactlyCount: null,
      },
    };
  },
  created() {
    if (this.selection === 'atLeast') {
      this.countForm.moreThanCount = this.countOne;
    } else if (this.selection === 'lessThan') {
      this.countForm.lessThanCount = this.countOne;
    } else if (this.selection === 'exactly') {
      this.countForm.exactlyCount = this.countOne;
    } else if (this.selection === 'between') {
      this.countForm.minVisitsNumber = this.countOne;
      this.countForm.maxVisitsNumber = this.countTwo;
    }

    if (this.countOne === this.exactlyMinDefaultVal) {
      this.countForm = {
        ...this.countForm,
        exactlyCountVal: this.exactlyMinDefaultVal,
      };
    } else {
      this.countForm = {
        ...this.countForm,
        exactlyCountVal: this.countOne,
      };
    }
  },
  watch: {
    selection(val) {
      if (Number.isInteger(this.exactlyMinDefaultVal) && val === 'exactly') {
        this.$emit('update:countOne', this.exactlyMinDefaultVal);
        this.countForm = {
          ...this.countForm,
          exactlyCountVal: this.exactlyMinDefaultVal,
        };
      } else {
        this.$emit('update:countOne', 1);
      }
      this.countForm.minVisitsNumber = null;
      this.countForm.maxVisitsNumber = null;
      this.countForm.moreThanCount = null;
      this.countForm.lessThanCount = null;
      this.countForm.exactlyCount = null;
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
@import 'src/scss/global/_new_main.scss';
.field-title {
  font-family: $primary-bb-font-family;
  font-weight: 700;
  font-size: $base-font-size;
  color: $base-color-black-v2;
  line-height: $loose-medium-line-height;
}
.field-body-text {
  font-family: $primary-bb-font-family;
  font-weight: 400;
  font-size: $base-loose-font-size;
  color: #00152a;
  line-height: $loose-line-height;
  margin-top: $space-loose;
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
.body-col-2 {
  margin-right: $space-base;
}
.option-body {
  margin-top: 0;
}
.field-form {
  margin-top: $space-loose;
}
.radio-btn {
  margin-top: $space-extra-tight;
  margin-bottom: $space-extra-tight;
}
.desc-label {
  margin-left: 8px;
  font-size: 12px !important;
  color: #161e27;
  font-weight: 400;
  line-height: 20px;
}
.desc-text {
  margin-bottom: 4px;
}
.field-container {
  margin-top: 28px;
}
</style>
