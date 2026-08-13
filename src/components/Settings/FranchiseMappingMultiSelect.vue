<template>
  <div class="field-container">
    <BBForm ref="multiSelectForm">
      <div class="option-body">
        <BBFormItem class="inner-field-padding">
          <ApolloSelect
            v-model="multiForm.selectedOption"
            @change="onSelectionChange"
            placeholder="Select"
            :loading="loading"
            :value-key="selectKey"
            :choices="optionChoices"
            filterable
            clearable
            style="width: 100%; margin: 8px 0; display: block"
          />
        </BBFormItem>
      </div>
    </BBForm>
  </div>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: [
    'selectedOption',
    'options',
    'selectKey',
    'typeToSearch',
    'rowId',
    'locationId',
  ],
  emits: ['update:selectedOption'],
  data() {
    return {
      loading: false,
      MAX_ITEMS: 500,
      hugeList: this.typeToSearch || false,
      multiForm: {
        selectedOption: this.selectedOption,
      },
    };
  },
  watch: {
    selectedOption(newValue) {
      this.multiForm.selectedOption = newValue;
    },
  },
  methods: {
    onSelectionChange(value) {
      this.multiForm.selectedOption = value;
      this.$emit('update:selectedOption', value);

      const payload = {
        values: value ? [value] : [],
        parent_id: this.options[0]?.parent_id,
        child_account_id: this.locationId,
      };
      EventBus.$emit('mapping_association.drop_down.save', payload);
    },
  },
  computed: {
    optionChoices() {
      return this.options.map((option) => ({
        label: option.child_category_name,
        value: option,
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
  margin-top: 0px;
}
.desc-text {
  margin: 4px 0 4px 0;
  margin-left: 0;
}
.max-width {
  margin: 8px 0 8px 0;
  width: 100% !important;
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
.inner-field-padding {
  padding-left: 24px;
}
.mag-glass {
  ::v-deep input {
    padding-left: 26px;
    margin-left: 0;
  }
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
.search-text {
  padding-left: 20px;
  color: #909399;
  font-size: 14px;
}
.inner-field-padding {
  padding-left: 0;
}
</style>
