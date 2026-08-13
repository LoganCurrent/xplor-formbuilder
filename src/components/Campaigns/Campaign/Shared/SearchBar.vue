<template>
  <form @submit.prevent>
    <div class="input-group">
      <span class="input-group-addon">
        <ApolloIcon icon="magnifier" :size="16" />
      </span>
      <input
        type="search"
        name="query"
        v-model.trim="searchQuery"
        class="form-control"
        :placeholder="placeholder"
        @input="onSearch"
      />
    </div>
  </form>
</template>

<script>
import _ from 'lodash';

export default {
  name: 'SearchBar',
  props: {
    modelValue: {
      type: String,
      default: '',
    },
    placeholder: {
      type: String,
      default: 'Search',
    },
    debounceMs: {
      type: Number,
      default: 1000,
    },
  },
  emits: ['search', 'input', 'update:modelValue'],
  data() {
    return {
      searchQuery: this.modelValue ?? '',
    };
  },
  watch: {
    modelValue: {
      handler(newVal) {
        this.searchQuery = newVal ?? '';
      },
      immediate: true,
    },
    searchQuery(newVal) {
      this.$emit('input', newVal);
      this.$emit('update:modelValue', newVal);
    },
  },
  methods: {
    onSearch: _.debounce(function debounce() {
      this.$emit('search', this.searchQuery);
    }, 1000),
  },
};
</script>

<style lang="scss" scoped>
.input-group-addon {
  border-radius: 73px 0 0 73px;
}

.input-group {
  ::v-deep .form-control {
    border-radius: 0 73px 73px 0;
  }
}
</style>
