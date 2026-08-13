<template>
  <div class="condition-builder-card">
    <div class="condition-card-header">
      <span class="rule-title">
        <div class="category-name" style="display: flex; gap: 0.75rem">
          <xpl-skeleton shape="rectangle"></xpl-skeleton>
          <xpl-skeleton shape="rectangle"></xpl-skeleton>
        </div>
      </span>

      <div class="condition-card-actions" style="display: flex">
        <xpl-skeleton shape="rectangle"></xpl-skeleton>
        <xpl-skeleton shape="rectangle"></xpl-skeleton>
      </div>
    </div>
    <xpl-divider></xpl-divider>
    <div class="uia-condition-steps">
      <div class="uia-condition-row">
        <div class="uia-field-label" style="display: flex">
          <xpl-skeleton shape="rectangle"></xpl-skeleton>
        </div>
        <div class="uia-field-input" style="display: flex">
          <xpl-skeleton shape="rectangle"></xpl-skeleton>
          <xpl-skeleton shape="rectangle"></xpl-skeleton>
        </div>
        <div class="uia-field-controls" style="display: flex">
          <xpl-skeleton shape="rectangle"></xpl-skeleton>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import './ConditionCard.css';

.condition-builder-card {
  .condition-card-header {
    .rule-title .category-name .xpl-skeleton {
      width: 6rem;
      height: 0.875rem;
      border-radius: 0.25rem;
    }

    .condition-card-actions .xpl-skeleton {
      width: 4rem;
      height: 1.75rem;
      border-radius: 0.375rem;
    }
  }

  .uia-condition-steps {
    .uia-field-label .xpl-skeleton {
      width: 5rem;
      height: 0.875rem;
      border-radius: 0.375rem;
    }

    .uia-field-controls .xpl-skeleton {
      width: 5rem;
      height: 0.875rem;
      border-radius: 0.375rem;
    }

    .uia-field-input .xpl-skeleton {
      width: 30%;
      height: 2rem;
      border-radius: 0.375rem;
    }
  }
}
</style>
