<template>
  <div>
    <h3>
      All Subscribed Contacts <span>({{ $filters.prettyNumber(count) }})</span>
    </h3>
    <div class="sub-text">All subscribed contacts for emails</div>
    <DataTable :filter="'subscribed'" :count="count" />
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
