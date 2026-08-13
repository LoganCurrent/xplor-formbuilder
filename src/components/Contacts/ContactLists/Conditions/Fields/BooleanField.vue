<template>
  <div class="field-container">
    <div class="card-condition">
      <div class="bb-row">
        <div style="width: 6.25%" class="step-col bb-col">
          <div class="field-step">
            {{ fieldStep }}
          </div>
        </div>
        <div class="bb-col" style="width: 62.5%">
          <span class="field-title">{{ title }}</span>
          <transition name="fade">
            <BBForm class="bool-form">
              <BBFormItem>
                <div class="option-body">
                  <ApolloChoicelist
                    v-model="radioForm.radio"
                    name="boolean_field"
                    @change="$emit('update:selection', radioForm.radio)"
                    :choices="[
                      { label: yesText, value: true },
                      { label: noText, value: false },
                    ]"
                  />
                  <div v-if="showLabel" class="desc-text">
                    {{ descLabel }}
                  </div>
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
    'yesText',
    'noText',
    'descLabel',
    'showLabel',
    'selection',
    'id',
  ],
  emits: ['update:selection'],
  data() {
    return {
      radioForm: {
        radio: this.selection,
      },
    };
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
.field-body-text {
  font-family: $primary-bb-font-family;
  font-weight: 400;
  font-size: $base-loose-font-size;
  color: #00152a;
  line-height: $loose-line-height;
  margin-top: $space-loose;
}
.option-body {
  margin-top: 0;
}
.field-label-text {
  display: flex;
}
.radio-btn {
  margin-top: $space-extra-tight;
  margin-bottom: $space-extra-tight;
}
.bool-form {
  margin-top: $space-loose;
}
.option-body {
  margin-top: 0;
}
.field-container {
  margin-top: 28px;
}
</style>
