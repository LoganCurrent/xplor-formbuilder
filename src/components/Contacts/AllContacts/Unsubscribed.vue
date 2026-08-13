<template>
  <div>
    <h3>
      All Unsubscribed Contacts
      <span>({{ $filters.prettyNumber(count) }})</span>
    </h3>
    <div class="sub-text">Unreachable contacts</div>
    <DataTable :filter="'unsubscribed'" :count="count" />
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
