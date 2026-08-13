<template>
  <span class="loading-container text-muted small" v-if="isLoading">
    Loading condition summaries <BBLoader width="1.5rem" />
  </span>

  <div
    v-else-if="ruleList && ruleList.length"
    :class="[
      'conditions-container',
      expanded || ruleList.length === 1 ? 'expanded' : '',
    ]"
  >
    <div class="conditions" v-for="rule in ruleList" :key="rule.__id">
      <div class="name">
        <img
          v-if="rule.condition.icon_url"
          alt="icon"
          :src="rule.condition.icon_url"
        />
        {{ rule.condition.name }}
      </div>
      <div class="details uia">
        <template v-if="isUIACondition(rule.condition)">
          <template v-for="step in rule.condition.steps" :key="step.__id">
            <div v-if="isUIAStepVisibleInSummary(step)">
              <RuleSummaryRow :step="step" />
            </div>
          </template>
        </template>

        <BrandBotSummary v-else :condition="rule" />
      </div>
      <div class="and-link" v-if="ruleList.length > 1">AND</div>
    </div>
    <div
      class="see-more"
      v-if="ruleList.length > 1"
      @click="expanded = !expanded"
    >
      <div class="gradient" v-if="!expanded"></div>
      <div class="see-more-inner">
        <span v-if="!expanded">Show more (total: {{ ruleList.length }})</span>
        <span v-else>Hide</span>
        <ApolloIcon :icon="expanded ? 'chevron-up' : 'chevron-down'" />
      </div>
    </div>
  </div>
</template>
<script>
import RuleSummaryRow from './RuleSummaryRow.vue';
import BrandBotSummary from './BrandBotSummary.vue';
import { applyTemplateProperties, isUIAStepVisibleInSummary } from '@/api/uia';
import { cloneDeep } from 'lodash';

export default {
  components: { BrandBotSummary, RuleSummaryRow },
  props: ['rule', 'enrollment'],
  data() {
    return {
      expanded: false,
      ruleList: [],
      isLoading: false,
    };
  },
  methods: {
    isUIAStepVisibleInSummary,
    // A rule can have a UIA as well as legacy conditions at same time
    // but only a UIA condition will these properties
    isUIACondition: (condition) =>
      Boolean(condition.template_uuid && condition.template_version_uuid),
  },
  watch: {
    rule: {
      handler(newRule) {
        if (!Array.isArray(newRule)) return;
        const rules = cloneDeep(newRule);
        this.isLoading = true;
        applyTemplateProperties(rules)
          .then((updatedRules) => (this.ruleList = updatedRules))
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          })
          .finally(() => (this.isLoading = false));
      },
      immediate: true,
    },
  },
};
</script>
<style lang="scss" scoped>
.conditions-container {
  height: 8rem;
  overflow: hidden;

  &.expanded {
    height: auto;
    overflow: auto;
  }

  .conditions {
    .name {
      img {
        filter: grayscale(100%);
        opacity: 0.6;
        width: 1rem;
        height: 1rem;
        flex-grow: 0;
        flex-shrink: 0;
        margin-right: 0.5rem;
        overflow: hidden;
      }

      display: flex;
      justify-content: flex-start;
      align-items: center;
      font-size: 0.875rem;
      color: #1d364b;
      line-height: 1rem;
      margin-bottom: 0.5rem;
    }

    .details {
      padding-left: 1.5rem;
      text-transform: capitalize;
      color: #8b9bac;
      font-size: 0.75rem;
      line-height: 1rem;

      .title {
        font-weight: 600;
        color: #617080;
        min-width: 6rem;
        width: 18rem;
        margin-right: 0.5rem;
      }

      .disable-caps {
        text-transform: none;
      }

      .row {
        display: flex;
        justify-content: flex-start;
        align-items: flex-start;
        line-height: 1.25rem;
        margin: 0 0 0.25rem;

        &:last-child {
          margin-bottom: 0;
        }
      }
    }
  }

  .conditions {
    .and-link {
      margin-top: 1rem;
      margin-bottom: 1rem;
      text-transform: uppercase;
      font-weight: 600;
      font-size: 0.625rem;
      color: #8b9bac;
    }

    &:nth-last-child(2) .and-link {
      display: none;
    }
  }

  .see-more {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    font-size: 0.75rem;
    font-weight: 500;
    color: #3597de;
    cursor: pointer;
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
  }

  &.expanded .see-more {
    padding-left: 0;
    position: relative;
  }

  .see-more-inner {
    display: flex;
    align-items: center;
    padding-left: 0.5rem;
    padding-top: 2px;
    position: absolute;
    background: white;
    bottom: 0;
  }

  &.expanded {
    padding-bottom: 1rem;
  }

  &.expanded .see-more-inner {
    padding-left: 0;
    padding-bottom: 0;
    bottom: -1rem;
  }

  .gradient {
    height: 1rem;
    width: 100%;
    background: linear-gradient(rgba(255, 255, 255, 0), rgba(255, 255, 255, 1));
    position: absolute;
    bottom: 0;
  }
}

.loading-container {
  display: flex;
  align-items: center;
  color: #617080;
  margin-bottom: 1rem;
  gap: 0.75rem;
}
</style>
