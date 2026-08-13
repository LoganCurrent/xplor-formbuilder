<template>
  <div class="segment-info" style="padding: 1rem">
    <ApolloAccordion
      header="Segment Conditions"
      :initial-expanded="true"
      :size="3"
    >
      <template #content>
        <xpl-divider :tier.attr="'3'"></xpl-divider>

        <div class="loader-text" v-if="isLoading">
          <xpl-skeleton shape="rectangle"></xpl-skeleton>
        </div>
        <p class="text-muted small" v-else>
          A smart rule will automatically add and update this segment based off
          of conditions.<br />i.e. All active members.
        </p>

        <div class="loader-rule" v-if="isLoading">
          <xpl-skeleton shape="rectangle"></xpl-skeleton>
        </div>

        <div v-if="segment.rule && segment.rule.length && !isLoading">
          <RuleEnglishHybrid :rule="segment.rule" />
        </div>
      </template>
    </ApolloAccordion>
  </div>
</template>

<script setup>
import ApolloAccordion from '../lib/ApolloAccordion.vue';
import RuleEnglishHybrid from '../Contacts/ContactLists/Conditions/RuleEnglishHybrid.vue';
import { useSegmentOverviewLoading } from '@/utils/useSegmentOverviewLoading';

defineProps(['segment']);

const { isLoading } = useSegmentOverviewLoading();
</script>

<style scoped>
.xpl-accordion {
  padding: 0;
}

.xpl-divider {
  padding: 0;
}

:deep .xpl-accordion .xpl-accordion-header {
  margin-bottom: 0;
  font-weight: 600;
}

:deep .xpl-accordion .xpl-accordion-content {
  padding: 1rem 0.5rem;
}

.content p:last-child {
  margin-bottom: 0;
}
.loader-text {
  display: flex;
  height: 1rem;
  width: 15rem;
  line-height: 1rem;
  font-size: 0.75rem;
  margin-top: 1rem;

  xpl-skeleton {
    display: inline-block;
    height: 100%;
    width: 100%;
    border-radius: 0.5rem;
  }
}

.loader-rule {
  display: flex;
  height: 2rem;
  width: 20%;
  line-height: 1rem;
  font-size: 0.75rem;
  margin-top: 1rem;

  xpl-skeleton {
    display: inline-block;
    height: 100%;
    width: 100%;
    border-radius: 0.5rem;
  }
}
</style>
