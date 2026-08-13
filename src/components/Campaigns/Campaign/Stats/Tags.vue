<template>
  <div>
    <div class="tags-container" v-for="tag in header.tags" :key="tag.label">
      <p
        class="tags-container__tag"
        v-if="tag.condition && tag.condition(row)"
        :data-testid="`table-cell-tag:${tag.label.toLowerCase()}:${row.id}`"
      >
        {{ tag.label }}
      </p>
    </div>
  </div>
</template>

<script>
export default {
  name: 'Tags',
  props: {
    header: {
      type: Object,
      required: true,
    },
    row: {
      type: Object,
      required: true,
    },
  },
};
</script>

<style scoped>
.tags-container {
  margin-left: 10px;
  display: flex;
  gap: 5px;
  align-items: center;
}

.tags-container__tag {
  margin: 0;
  padding: 5px 10px;
  background-color: #e1e2e8;
  border-radius: 20px;
}
</style>
