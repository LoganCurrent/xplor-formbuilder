<template>
  <BbCard>
    <template #header>
      <span data-test-main-header>Build your rating question</span>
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
        <label data-test-input-label
          >What is the question you want to ask?</label
        >
        <ApolloInput
          data-test-question-input
          placeholder="Question"
          v-model="label"
        />
      </BBFormItem>

      <BBFormItem>
        <label data-test-low-label>Low Rating</label>
        <ApolloInput
          data-test-low-input
          v-model="low"
          placeholder="Low Rating"
        />
      </BBFormItem>

      <BBFormItem>
        <label data-test-high-label>High Rating</label>
        <ApolloInput
          data-test-high-input
          v-model="high"
          placeholder="High Rating"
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
        :disabled="!label || !low || !high"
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
      low: this.field ? this.field.low : 'Bad',
      high: this.field ? this.field.high : 'Good',
    };
  },
  methods: {
    cancel() {
      EventBus.$emit('field.cancel');
    },
    commit() {
      if (!this.label || !this.low || !this.high) {
        return;
      }

      const payload = {
        type: 'rating',
        label: this.label,
        low: this.low,
        high: this.high,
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
  color: #afbcca;
  float: right;
  padding: 0.25rem 0;
}

.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--xpl-color-gray-400);
  padding-top: 1rem;
  margin-top: 1rem;
}

.option {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.option .button {
  cursor: pointer;
  display: flex;
  align-items: center;
  font-size: 0.875rem;
  color: #617080;
  transition: all 150ms ease-in-out;
}

.option .button:hover,
.option .button:hover :deep(xpl-icon) {
  color: #55bef2;
}

.option :deep(xpl-icon) {
  margin-right: 0.5rem;
  transition: all 150ms ease-in-out;
}
</style>
