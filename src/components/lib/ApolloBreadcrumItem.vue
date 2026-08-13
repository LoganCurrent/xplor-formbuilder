<template>
  <li class="apollo-breadcrumb-item">
    <!-- Content: router-link if 'to' prop exists, otherwise just text -->
    <router-link v-if="to" :to="to" class="breadcrumb-link">
      <slot />
    </router-link>
    <span v-else class="breadcrumb-text">
      <slot />
    </span>

    <!-- Separator (shows after each item except the last one) -->
    <span v-if="!isLast" class="separator" :aria-hidden="true">
      <slot name="separator">
        <svg
          class="separator-icon"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 320 512"
          fill="currentColor"
        >
          <path
            d="M285.476 272.971L91.132 467.314c-9.373 9.373-24.569 9.373-33.941 0l-22.667-22.667c-9.357-9.357-9.375-24.522-.04-33.901L188.505 256 34.484 101.255c-9.335-9.379-9.317-24.544.04-33.901l22.667-22.667c9.373-9.373 24.569-9.373 33.941 0L285.475 239.030c9.373 9.372 9.373 24.568.001 33.941z"
          />
        </svg>
      </slot>
    </span>
  </li>
</template>

<script setup>
defineProps({
  to: {
    type: [String, Object],
    default: null,
  },

  isLast: {
    type: Boolean,
    default: false,
  },
});
</script>

<style scoped>
.apollo-breadcrumb-item {
  display: flex;
  align-items: center;
}

.breadcrumb-link {
  color: inherit;
  text-decoration: none;
  transition: color 0.2s ease;
}

.breadcrumb-link:hover {
  color: var(--xpl-color-action-primary-lm);
}

.breadcrumb-text {
  display: flex;
  color: var(--xpl-color-text-primary-lm);
}

.separator {
  display: inline-flex;
  align-items: center;
  margin: 0 0.5rem;
  color: var(--xpl-color-text-secondary-lm);
}

.separator-icon {
  width: 0.75rem;
  height: 0.75rem;
}
</style>
