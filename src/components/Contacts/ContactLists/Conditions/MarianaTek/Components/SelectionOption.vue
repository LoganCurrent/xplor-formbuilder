<template>
  <transition name="input">
    <div>
      <div class="d-flex mb-10">
        <ApolloChoicelist
          class="desc-text margin-none"
          v-model="selectedOption"
          name="selection_option"
          @input="$emit('update:filterOption', $event)"
          :choices="selectionChoices"
        />
      </div>
      <ApolloSelect
        @change="$emit('update:choice', selectedChoice)"
        v-model="selectedChoice"
        style="width: 100%; min-width: 190px"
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
      const choices = [
        { label: this.descLabel, value: 'any' },
        { label: 'Any except the following', value: 'except' },
      ];
      if (this.showAny) {
        choices.push({ label: 'Any', value: 'all' });
      }
      return choices;
    },
    optionChoices() {
      return this.options.map((item) => ({
        label: item.name,
        value: item,
      }));
    },
  },
};
</script>
<style lang="scss" scoped>
.mb-10 {
  margin-bottom: 10px;
}
</style>
