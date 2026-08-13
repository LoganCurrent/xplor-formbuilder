<template>
  <BbCard>
    <template #header>
      <span data-test-main-header
        >Build your multi-selection based question</span
      >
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
          :disabled="false"
        />
      </BBFormItem>

      <div>
        <label data-test-options-label>What options are available?</label>
      </div>

      <BBFormItem v-for="(opt, index) in options" :key="opt.__id">
        <div class="option">
          <ApolloInput
            data-test-option-input
            placeholder="Option"
            v-model="opt.label"
          />
          <div
            class="button"
            data-test-remove-option-button
            @click.stop="removeField(index)"
          >
            <ApolloIcon icon="circle-minus" est-data-remove-icon />Remove
          </div>
        </div>
      </BBFormItem>

      <div>
        <ApolloButton
          variant="secondary"
          data-test-add-option-button
          size="sm"
          @click.stop="addMore"
          >Add another option</ApolloButton
        >
      </div>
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
        :disabled="!label || !options.length"
        >Save</ApolloButton
      >
    </div>
  </BbCard>
</template>
<script>
import EventBus from '@/event-bus';
import { deleteReactive } from '@/utils/vue3-upgrade';

export default {
  props: ['field'],
  data() {
    return {
      required: this.field ? this.field.required : false,
      label: this.field ? this.field.label : '',
      options: this.field
        ? this.field.options
        : [
            {
              label: 'Option 1',
            },
          ],
    };
  },
  methods: {
    cancel() {
      EventBus.$emit('field.cancel');
    },
    commit() {
      if (!this.label || !this.options.length) {
        return;
      }

      const payload = {
        type: 'multi',
        label: this.label,
        options: this.options,
        required: this.required,
      };

      if (this.field) {
        payload.fieldIndex = this.field.fieldIndex;
      }

      EventBus.$emit('field.commit', payload);
    },
    addMore() {
      const option = {
        label: `Option ${this.options.length + 1}`,
      };
      this.options.push(option);
    },
    removeField(idx) {
      deleteReactive(this.options, idx);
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
  transition: all 150ms ease-in-out;
}
</style>
