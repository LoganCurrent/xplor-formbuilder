<template>
  <div class="card-body">
    <div class="heading">
      {{ title }}
    </div>
    <div class="inner goals">
      <div v-if="noRules" data-test-no-rules>
        {{ noExitRules }}
      </div>
      <div class="conditions" v-else>
        <div class="conditions-goals" v-for="goal in exitRules" :key="goal.id">
          <div data-test-goal>
            <h1>{{ goal.name }}</h1>
            <div class="rule-bg" v-if="goal.drawer">
              <div class="empty" v-if="!goal.rule || !goal.rule.length">
                {{ emptyRuleText }}
              </div>
              <div v-else>
                <EnrollmentEnglish
                  v-if="goal.rule[0].condition.quick"
                  :rule="goal.rule[0]"
                />
                <RuleEnglishHybrid
                  v-else
                  :rule="goal.rule"
                  :enrollment="true"
                />
              </div>
            </div>
          </div>
          <div class="left-side">
            <div class="metrics" v-if="goal.rule && goal.rule.length">
              <div class="contacts">
                <span v-if="goal.count" data-test-contacts-count>{{
                  $filters.prettyNumber(goal.count) + ' Contacts'
                }}</span>
                <span v-if="!goal.count" class="text-muted">&mdash;</span>
              </div>
              <div class="drawer">
                <ApolloIcon
                  :icon="goal.drawer ? 'chevron-up' : 'chevron-down'"
                  data-test-arrow-down
                  @click.prevent="toggleDrawer(goal)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import RuleEnglishHybrid from '../../Contacts/ContactLists/Conditions/RuleEnglishHybrid.vue';
import EnrollmentEnglish from './EnrollmentEnglish.vue';

export default {
  components: {
    RuleEnglishHybrid,
    EnrollmentEnglish,
  },
  emits: ['toggle-drawer'],
  props: ['noExitRules', 'title', 'emptyRuleText', 'noRules', 'exitRules'],
  methods: {
    toggleDrawer(goal) {
      const updated = { ...goal, drawer: !goal.drawer };
      this.$emit('toggle-drawer', updated);
    },
  },
};
</script>
<style lang="css" scoped>
.card-body {
  border-top: none !important;
  font-size: 1rem;
  color: rgb(97, 112, 128);
  background-color: #f3f8fc;
}
.heading {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.5;
  color: rgb(29, 54, 75);
  margin-bottom: 0.5rem;
}

.conditions .conditions-goals {
  display: flex;
  align-items: flex-start;
  border-bottom: solid 1px var(--xpl-color-background-lm);
  padding-top: 0.75rem !important;
  padding-bottom: 0.75rem;
  background-color: white;
  padding-left: 1rem;
  padding-right: 1rem;
  margin-top: 1rem;
}

.conditions .conditions-goals > div:first-child {
  width: 100%;
}

.conditions .conditions-goals h1 {
  font-size: 0.875rem;
  margin-bottom: 0;
  margin-top: 0.5rem;
  font-weight: 500;
  color: rgb(65, 67, 68);
}

.conditions .conditions-goals:first-child {
  padding-top: 0;
}

.conditions .conditions-goals:last-child {
  border-bottom: none;
}

.conditions-goals .rule-bg,
.campaign-item .rule-bg,
.inner .rule-bg {
  border-radius: 6px;
  position: relative;
  background-color: #f2fafe;
  padding: 0.75rem;
  padding-bottom: 0;
  padding-top: 0.5rem;
  border-radius: 6px;
  width: 45rem;
  margin-top: 0.75rem;
}
.inner .rule-bg {
  margin-top: 1rem;
  margin-bottom: 1rem;
}
.inner {
  font-size: 0.75rem;
  line-height: 1.85;
  color: #00152a;
}
.inner.goals .rule-bg {
  padding: 1rem;
  width: 100% !important;
  background-color: rgb(243, 247, 249);
  font-size: 0.825rem;
  line-height: 1.85;
  color: rgb(46, 68, 87);
}
.conditions-goals .empty {
  font-size: 0.875rem;
  padding-bottom: 0.75rem;
}
.conditions-goals .left-side {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-left: auto;
}

.left-side .drawer {
  margin-left: 2rem;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
}

.left-side .drawer :deep(xpl-icon) {
  color: #afbcca;
}
.text-muted {
  color: #868e96;
  font-size: 1rem;
  font-weight: 700;
}
.contacts {
  color: #6923f4;
  font-weight: 500;
  min-width: 100px;
  display: flex;
  justify-content: flex-end;
}
</style>
