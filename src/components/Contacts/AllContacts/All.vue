<template>
  <div>
    <h3>
      All Contacts <span>({{ $filters.prettyNumber(count) }})</span>
    </h3>
    <div class="sub-text">All contacts</div>
    <DataTable :filter="'all'" :count="count" />
  </div>
</template>
<script>
import DataTable from './DataTable.vue';

export default {
  props: ['count'],
  components: {
    DataTable,
  },
  data() {
    return {};
  },
};
</script>
