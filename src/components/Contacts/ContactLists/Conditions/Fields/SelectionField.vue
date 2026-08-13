<template>
  <transition name="input">
    <div>
      <BBForm>
        <div class="d-flex mb-10">
          <BBFormItem class="speciic-choice-item">
            <ApolloChoicelist
              v-model="selectedOption"
              name="selection_option"
              @change="$emit('update:filterOption', selectedOption)"
              :choices="selectionChoices"
            />
          </BBFormItem>
        </div>
      </BBForm>
      <ApolloSelect
        @change="(value) => $emit('update:choice', value)"
        v-if="selectedOption !== 'all'"
        v-model="selectedChoice"
        style="width: 100%; margin: 8px 0; display: block"
        mode="multi"
        filterable
        collapse-tags
        clearable
        size="large"
        :value-key="selectKey"
        placeholder="Select"
        :choices="optionChoices"
      />
    </div>
  </transition>
</template>
<script>
export default {
  props: [
    'descLabel',
    'filterOption',
    'choice',
    'options',
    'selectKey',
    'showAny',
    'anyLabel',
  ],
  emits: ['update:choice', 'update:filterOption'],
  data() {
    return {
      selectedOption: this.filterOption,
      selectedChoice: this.choice,
    };
  },
  computed: {
    selectionChoices() {
      const choices = [];
      if (this.showAny) {
        choices.push({ label: `Any ${this.anyLabel}`, value: 'all' });
      }
      choices.push({ label: this.descLabel, value: 'any' });
      choices.push({ label: 'Any except the following', value: 'except' });
      return choices;
    },
    optionChoices() {
      const opts = Array.isArray(this.options)
        ? this.options
        : Object.values(this.options);

      return opts.map((opt) => ({
        label: opt.name,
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
.inner-field-padding {
  padding-left: 24px;
}
.desc-text {
  margin: 4px 0 4px 0;
  margin-left: 0;
  display: block;
}

.max-width {
  margin: 8px 0 8px 0;
  width: 100% !important;
}
</style>
