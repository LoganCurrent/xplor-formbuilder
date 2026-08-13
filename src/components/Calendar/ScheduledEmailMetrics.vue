<template>
  <div class="metrics" v-if="stats">
    <div class="sent">
      <span class="number">{{ $filters.prettyNumber(stats.sent) }}</span>
      Sent
    </div>
    <div class="opens">
      <span class="number">{{
        $filters.prettyNumber(stats.opened_unique)
      }}</span>
      Opens
    </div>
    <div class="clicks">
      <span class="number">{{
        $filters.prettyNumber(stats.clicked_unique)
      }}</span>
      Clicked
    </div>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  props: ['typeUuid'],
  data() {
    return {
      stats: null,
    };
  },
  created() {
    api
      .emailPerformance(this.typeUuid)
      .then((response) => {
        this.stats = response.stats;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });
  },
};
</script>
<style lang="scss" scoped>
.metrics {
  margin-left: auto;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  font-size: 0.75rem;
  line-height: 1.25;
  color: #868e96;
  text-align: right;
  margin-right: 1rem;
}

.metrics .number {
  text-align: right;
  font-size: 1.125rem;
  line-height: 1;
  color: #4c4f52;
  display: block;
  margin-bottom: 0.5rem;
}

.metrics .sent {
  margin-right: 0.75rem;
  min-width: 4rem;
}

.metrics .opens {
  margin-right: 0.75rem;
  min-width: 4rem;
}

.metrics .clicks {
  min-width: 4rem;
}
</style>
