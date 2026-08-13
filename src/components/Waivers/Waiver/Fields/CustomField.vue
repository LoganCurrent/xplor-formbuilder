<template>
  <BbCard class="drag" title="Drag and drop the card to re order the questions">
    <BBForm @submit.prevent>
      <div class="dragIcon">
        <ApolloIcon icon="grip-dots-vertical" />
        <label>{{ placeholder }}</label>
      </div>
      <BBFormItem v-if="type === 'text'">
        <ApolloInput :placeholder="placeholder" readonly />
      </BBFormItem>
      <BBFormItem v-if="type === 'dropdown'">
        <ApolloSelect
          v-model="model"
          :placeholder="placeholder"
          style="width: 100%"
          :choices="dropdownChoices"
        />
      </BBFormItem>
      <BBFormItem v-if="type === 'multi'">
        <div v-for="opt in options" :key="opt.id">
          <ApolloCheckbox
            v-model="opt.model"
            :label="opt.label"
          ></ApolloCheckbox>
        </div>
      </BBFormItem>
      <BBFormItem v-if="type === 'rating'">
        <div class="bb-row rating">
          <div class="bb-col" style="width: 12.5%">{{ low }}</div>
          <div class="bb-col rating-choices">
            <ApolloChoicelist
              v-model="model"
              name="rating"
              data-test-rating-radio
              :choices="[
                { label: '1', value: '1' },
                { label: '2', value: '2' },
                { label: '3', value: '3' },
                { label: '4', value: '4' },
                { label: '5', value: '5' },
              ]"
            />
          </div>
          <div class="bb-col" style="width: 12.5%; margin-left: 4.17%">
            {{ high }}
          </div>
        </div>
      </BBFormItem>
      <div class="footer">
        <div>
          <span class="text-muted" v-if="required">Required</span>
        </div>
        <div class="bb-form-buttons">
          <ApolloButton variant="secondary" size="sm" @click.stop="editField"
            >Edit</ApolloButton
          >
          <ApolloButton
            variant="secondary"
            sentiment="negative"
            size="sm"
            @click.stop="removeField"
            >Remove</ApolloButton
          >
        </div>
      </div>
    </BBForm>
  </BbCard>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: [
    'fieldIndex',
    'placeholder',
    'options',
    'type',
    'low',
    'high',
    'required',
  ],
  data() {
    return {
      model: null,
      texts: [this.low, '', '', '', this.high],
    };
  },
  computed: {
    dropdownChoices() {
      const opts = Array.isArray(this.options) ? this.options : [];
      return opts.map((item, index) => {
        const label =
          item && typeof item.label === 'string' && item.label.length > 0
            ? item.label
            : item && typeof item.url === 'string' && item.url.length > 0
              ? item.url
              : `Option ${index + 1}`;
        let value = item?.value;
        const valueType = typeof value;
        if (
          value === undefined ||
          value === null ||
          (valueType !== 'string' &&
            valueType !== 'boolean' &&
            valueType !== 'number' &&
            valueType !== 'object')
        ) {
          value = label;
        }
        return { label, value };
      });
    },
  },
  methods: {
    removeField() {
      this.$confirm(
        'Are you sure you want to remove this field? This is not recoverable.',
        'Removing Field',
        {
          confirmButtonText: 'Remove',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }
      )
        .then(() => {
          EventBus.$emit('field.remove', this.fieldIndex);
        })
        .catch(() => {});
    },
    editField() {
      EventBus.$emit('field.edit', this.fieldIndex);
    },
  },
};
</script>
<style lang="scss" scoped>
.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid var(--xpl-color-gray-400);
  padding-top: 1rem;
  margin-top: 1rem;
}

.rating {
  margin-top: 1rem;
  text-align: center;
}
.drag {
  cursor: move;
}
.dragIcon {
  display: flex;
  align-items: center;
  cursor: move;
}
:deep(xpl-icon) {
  margin-bottom: 0.5rem;
  color: #afbcca;
}
:deep([data-test-rating-radio] .xpl-choicelist) {
  display: flex;
  gap: 3rem;
}
:deep([data-test-rating-radio] .xpl-radio) {
  flex-shrink: 0;
}
</style>
