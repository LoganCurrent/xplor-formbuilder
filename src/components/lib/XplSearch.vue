<template>
  <div
    class="search-bar"
    :class="width ? 'custom-width' : 'full-width'"
    data-test-xpl-search
  >
    <ApolloSkeletonOverlay
      v-if="showSkeletonLoading"
      style="border-radius: 999px"
    />
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
    >
      <path
        fill-rule="evenodd"
        clip-rule="evenodd"
        d="M7.40009 1.8501C4.33491 1.8501 1.8501 4.33491 1.8501 7.40009C1.8501 10.4653 4.33491 12.9501 7.40009 12.9501C8.66226 12.9501 9.82603 12.5288 10.7584 11.8191L12.8697 13.9304C13.1626 14.2233 13.6375 14.2233 13.9304 13.9304C14.2233 13.6375 14.2233 13.1626 13.9304 12.8697L11.8191 10.7584C12.5288 9.82603 12.9501 8.66226 12.9501 7.40009C12.9501 4.33491 10.4653 1.8501 7.40009 1.8501ZM10.3245 10.2019C11.0217 9.4744 11.4501 8.48727 11.4501 7.40009C11.4501 5.16334 9.63684 3.3501 7.40009 3.3501C5.16334 3.3501 3.3501 5.16334 3.3501 7.40009C3.3501 9.63684 5.16334 11.4501 7.40009 11.4501C8.48727 11.4501 9.4744 11.0217 10.2019 10.3245C10.2197 10.3021 10.239 10.2805 10.2597 10.2597C10.2805 10.239 10.3021 10.2197 10.3245 10.2019Z"
        fill="#272431"
      />
    </svg>
    <input
      :value="modelValue"
      @input="handleQuery"
      type="search"
      name="query"
      :placeholder="placeholder || 'Search'"
      :disabled="disabled"
      autocomplete="off"
    />
  </div>
</template>

<script setup>
import _ from 'lodash';
import ApolloSkeletonOverlay from './ApolloSkeletonOverlay.vue';

defineProps({
  modelValue: String,
  placeholder: String,
  width: String,
  showSkeletonLoading: Boolean,
  disabled: Boolean,
});
const emit = defineEmits(['change', 'input', 'update:modelValue']);

const handleQuery = _.debounce((event) => {
  const searchString = event.target.value;
  if (searchString.length < 1 || searchString.length > 2) {
    emit('update:modelValue', event.target.value);
    emit('input', event.target.value);
  }
}, 300);
</script>

<style scoped>
.search-bar {
  margin: 0;
}
.full-width {
  max-width: 100%;
}
.custom-width {
  max-width: v-bind(width) !important;
}
/* search-bar is also part of _main.scss, this buids on top of that */
.search-bar input {
  border: 1px solid var(--stroke, #e1e2e8);
  height: 2.5rem;
  border-radius: 2rem;
  outline: none;
  padding-left: 2.5rem;
}

.search-bar input:hover,
.search-bar input:focus {
  border-color: var(--xpl-color-secondary-lm);
}

.search-bar input:disabled {
  cursor: not-allowed;
  opacity: 0.6;
  background-color: var(--xpl-color-background-subdued-lm, #f5f5f7);
}

.search-bar svg {
  position: absolute;
  top: 0.8rem;
  left: 1rem;
}
</style>
