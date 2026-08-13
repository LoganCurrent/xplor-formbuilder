<template>
  <div
    class="field-container optional-step-accordion"
    :class="{ 'optional-step-accordion--inactive': !included }"
  >
    <div
      class="card-condition"
      :class="{ 'optional-step-accordion__card--clickable': !included }"
      @click="onCardClick"
    >
      <div class="bb-row">
        <div style="width: 6.25%" class="step-col bb-col">
          <div class="field-step">{{ displayStepNumber }}</div>
        </div>
        <div class="bb-col optional-step-accordion__body" style="width: 91.67%">
          <div class="optional-step-accordion__header">
            <span class="optional-step-accordion__title">{{ stepName }}</span>
            <ApolloCheckbox
              class="optional-step-accordion__checkbox"
              :model-value="included"
              @update:model-value="onIncludedChange"
              @click.stop
            />
          </div>
          <div v-if="included" class="optional-step-accordion__content">
            <slot />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';

export default {
  components: { ApolloCheckbox },
  props: {
    stepName: { type: String, required: true },
    displayStepNumber: { type: Number, required: true },
    included: { type: Boolean, default: false },
  },
  emits: ['update:included'],
  methods: {
    onIncludedChange(checked) {
      this.$emit('update:included', checked);
    },
    onCardClick() {
      if (!this.included) {
        this.onIncludedChange(true);
      }
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'uia_fields';

.optional-step-accordion {
  .card-condition .bb-row {
    display: flex;
    align-items: flex-start;
  }

  .step-col,
  .optional-step-accordion__body {
    float: none;
  }

  .optional-step-accordion__body {
    flex: 1;
    min-width: 0;
  }

  &--inactive {
    .optional-step-accordion__title {
      color: #617080;
    }
  }

  &__card--clickable {
    cursor: pointer;
  }
}

.optional-step-accordion__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 0.75rem;
}

.optional-step-accordion__title {
  font-family: $primary-bb-font-family;
  font-weight: 700;
  font-size: $base-font-size;
  color: $base-color-black-v2;
  line-height: $loose-medium-line-height;
  flex: 1;
  min-width: 0;
}

.optional-step-accordion__checkbox {
  flex-shrink: 0;
  margin-bottom: 0;

  &:hover ::v-deep input.xpl-checkbox:not(:checked) {
    border-color: $bb-color-blue-v2;
    outline: 1px solid $bb-color-blue-v2;
  }
}

.optional-step-accordion__content {
  margin-top: $space-loose;

  ::v-deep .xpl-checkbox-radio-container .xpl-label {
    padding-left: 1rem;
    padding-right: 1rem;
  }
}
</style>
