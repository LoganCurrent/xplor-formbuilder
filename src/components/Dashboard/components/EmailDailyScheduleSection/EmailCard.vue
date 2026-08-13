<template>
  <section class="xpl-data-card" data-testid="email-card">
    <div class="xpl-data-card__header">
      <div class="xpl-data-card__header-content">
        <span>{{ title }}</span>
        <span class="xpl-data-card__description">
          <xpl-icon :icon="icon" :size="16" />
          {{ description }}
        </span>
      </div>
      <xpl-badge class="badge" :variant="statusToVariantMapper[status]">
        {{ status }}
      </xpl-badge>
      <span
        data-testid="email-card-arrow"
        class="xpl-data-card__header-arrow"
        @click="handleClick"
      >
        <xpl-icon icon="chevron-right" :size="16" color="" />
      </span>
    </div>
  </section>
</template>

<script>
export default {
  props: [
    'title',
    'description',
    'icon',
    'status',
    'statusToVariantMapper',
    'handleClick',
  ],
};
</script>

<style lang="scss" scoped>
.xpl-data-card {
  max-height: fit-content;
  border: 1px solid #e1e2e8;
  border-radius: 0.5rem;
  padding: 0.5rem 1rem;
  &__header-arrow {
    margin: auto 0 auto 0.75rem;
    cursor: pointer;
  }

  &__header {
    margin-bottom: 0;
  }

  &__header-content {
    display: flex;
    flex-direction: column;
    flex: 1;
    font-weight: 500;
  }

  &__description {
    font-size: 0.75rem;
    color: #6a6d7d;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-weight: 400;
  }

  & .badge {
    margin: auto 0;
    color: var(--xpl-color-1100);
  }
}
</style>
