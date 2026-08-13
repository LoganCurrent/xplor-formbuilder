<template>
  <BbCard>
    <template #header>
      <span data-test-main-header>Build your text based question</span>
      <span class="trash bb-inline-block">
        <ApolloButton
          data-test-cancel-button
          variant="subtle"
          @click.stop="cancel"
        >
          Cancel
        </ApolloButton></span
      >
    </template>
    <BBForm @submit.prevent>
      <BBFormItem>
        <label data-test-question-label
          >What is the question you want to ask?</label
        >
        <ApolloInput
          data-test-question-input
          placeholder="Question"
          v-model="label"
        />
      </BBFormItem>
    </BBForm>
    <div class="footer">
      <ApolloToggle
        data-test-required-switch
        v-model="required"
        active-text="Required"
      />
      <ApolloButton
        data-test-save-button
        variant="primary"
        size="sm"
        @click.stop="commit"
        :disabled="!label"
        >Save</ApolloButton
      >
    </div>
  </BbCard>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: ['field'],
  data() {
    return {
      required: this.field ? this.field.required : false,
      label: this.field ? this.field.label : '',
    };
  },
  methods: {
    cancel() {
      EventBus.$emit('field.cancel');
    },
    commit() {
      if (!this.label) {
        return;
      }

      const payload = {
        type: 'text',
        label: this.label,
        required: this.required,
      };

      if (this.field) {
        payload.fieldIndex = this.field.fieldIndex;
      }

      EventBus.$emit('field.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.header {
  font-weight: 700;
  color: #00152a;
}

.trash {
  float: right;
  color: #afbcca;
  padding: 0.25rem 0;
}

.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--xpl-color-gray-400);
  padding-top: 1rem;
}
</style>
