<template>
  <div class="xpl-pagination__pager" data-test-pagination>
    <div class="pagination-controls">
      <button
        class="icon-btn prev"
        :disabled="activePage === 1"
        @click="setActivePage(activePage - 1)"
        data-test-prev-page-button
      >
        <ApolloIcon icon="chevron-left" :size="16" />
      </button>
      <button @click="setActivePage(1)" :class="activePage === 1 && 'active'">
        1
      </button>
      <button v-if="foldBehind" class="icon-btn">
        <ApolloIcon icon="dots" :size="16" />
      </button>
      <!-- first page can accomodate all the entries if perPage <= size -->
      <template v-if="perPage < size">
        <button
          v-for="page in shownPages"
          :key="page"
          @click="setActivePage(page)"
          :class="{ active: activePage === page }"
        >
          {{ page }}
        </button>
        <button v-if="foldAhead" class="icon-btn">
          <ApolloIcon icon="dots" :size="16" />
        </button>
        <button
          @click="setActivePage(totalPages)"
          :class="activePage === totalPages && 'active'"
          data-test-total-pages-button
        >
          {{ totalPages }}
        </button>
      </template>
      <button
        class="icon-btn next"
        :disabled="activePage === totalPages"
        @click="setActivePage(activePage + 1)"
        data-test-next-page-button
      >
        <ApolloIcon icon="chevron-right" :size="16" />
      </button>
    </div>
    <span class="pagination-detail"
      >Showing
      <span class="bold-text"> {{ perPage * (activePage - 1) + 1 }} </span> to
      <span class="bold-text">{{
        Math.min(size, perPage * (activePage - 1) + perPage)
      }}</span>
      of
      <span class="bold-text"> {{ size }} </span>
      results</span
    >
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  perPage: { type: Number, required: true },
  size: { type: Number, required: true },
  modelValue: { type: Number, default: 1 },
});
const emit = defineEmits(['input', 'update:modelValue']);

const totalPages = computed(() => Math.ceil(props.size / props.perPage));
// totalPages.value - 2 because the first and last pages are fixed
const PAGER_COUNT = Math.min(5, totalPages.value - 2);
// since the variable pager array starts from 2, we need an extra offset
const offset = Math.floor(PAGER_COUNT / 2) + 2;

const activePage = computed(() => props.modelValue);

const foldAhead =
  PAGER_COUNT >= 5 &&
  computed(() => totalPages.value - activePage.value >= offset);
const foldBehind =
  PAGER_COUNT >= 5 && computed(() => activePage.value - offset > 0);
const shownPages = computed(() => {
  const pages = Array(PAGER_COUNT).fill(1);
  if (!foldAhead.value)
    return pages.map((x, idx) => totalPages.value - PAGER_COUNT + idx);

  if (foldBehind.value)
    return pages.map((x, idx) => activePage.value - offset + idx + 2);

  // start from page 2, since we already have page 1
  return pages.map((x, idx) => idx + 2);
});

const setActivePage = (selectedPage) => {
  emit('update:modelValue', selectedPage);
  emit('input', selectedPage);
};
</script>

<style scoped>
.xpl-pagination__pager {
  display: flex;
  gap: 2rem;
  align-items: center;
}

.pagination-detail,
.pagination-controls {
  font-size: 12px;
}
.pagination-controls {
  display: inline-flex;
}
.pagination-controls button {
  width: 2.4rem;
  height: 2rem;
  border: 1px solid var(--xpl-color-gray-400);
  background-color: var(--xpl-color-foreground-lm);
}

.pagination-controls button:hover,
.pagination-controls button:focus {
  border-color: var(--xpl-color-secondary-lm);
  outline-color: var(--xpl-color-secondary-lm);
}

.pagination-controls button.active {
  background-color: var(--xpl-color-purple-50);
}

.pagination-controls .icon-btn {
  display: flex;
  align-items: center;
}
.pagination-controls .icon-btn.prev {
  border-top-left-radius: 2rem;
  border-bottom-left-radius: 2rem;
}
.pagination-controls .icon-btn.next {
  border-top-right-radius: 2rem;
  border-bottom-right-radius: 2rem;
}
.bold-text {
  font-weight: 600;
  font-size: 0.875rem;
}
</style>
