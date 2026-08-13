<template>
  <nav class="apollo-breadcrumbs" aria-label="Breadcrumb">
    <ol class="apollo-breadcrumbs-list">
      <slot />
    </ol>
  </nav>
</template>

<script setup></script>

<style scoped>
.apollo-breadcrumbs a {
  color: inherit;
  text-decoration: none;
}

.apollo-breadcrumbs a:hover {
  color: var(--xpl-color-action-primary-lm);
  text-decoration: underline;
}

.apollo-breadcrumbs-list {
  color: var(--xpl-color-text-secondary-lm);
  display: flex;
  list-style: none;
  padding: 0;
  margin: 0;
  align-content: center;
  font-size: 1rem; /* text-base */
}

.apollo-breadcrumbs-list span {
  color: var(--xpl-color-text-secondary-dm);
  display: grid;
  align-content: center;
}

.apollo-breadcrumbs-list span svg {
  height: 9px;
  margin-top: 0.125rem;
}

.apollo-breadcrumbs-list .apollo-breadcrumb-item {
  display: flex;
  align-content: center;
}

.apollo-breadcrumbs-list .apollo-breadcrumb-item:hover {
  color: var(--xpl-color-action-primary-lm);
}

.apollo-breadcrumbs-list .apollo-breadcrumb-item a,
.apollo-breadcrumbs-list .apollo-breadcrumb-item button,
.apollo-breadcrumbs-list .apollo-breadcrumb-item span {
  padding-right: 0.5rem;
}

.apollo-breadcrumbs-list .apollo-breadcrumb-item:nth-last-of-type(3) {
  display: none;
}

@media (min-width: 768px) {
  .apollo-breadcrumbs-list .apollo-breadcrumb-item:nth-last-of-type(3) {
    display: flex;
  }
}

.apollo-breadcrumbs-list .apollo-breadcrumb-item:last-child {
  color: var(--xpl-color-text-primary-lm);
  cursor: default;
  pointer-events: none;
  text-decoration: none;
}

.apollo-breadcrumbs-list .apollo-breadcrumb-item:last-child:hover {
  color: var(--xpl-color-text-primary-lm);
}

.apollo-breadcrumbs-list .apollo-breadcrumb-item:last-child .separator {
  display: none;
}

/* Make sure separators are visible for non-last items */
.apollo-breadcrumbs-list .apollo-breadcrumb-item:not(:last-child) .separator {
  display: inline-flex;
}
</style>
