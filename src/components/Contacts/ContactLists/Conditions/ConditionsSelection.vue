<template>
  <transition>
    <div :key="selectedCondition ? 'rule' : 'list'">
      <div
        data-testid="condition-selector"
        :class="
          $store.getters.featureFlags.newCustomAutomationSegment
            ? 'conditions-selection'
            : 'conditions-sidebar old'
        "
        v-if="!selectedCondition"
      >
        <RuleHeader
          title="Add New Condition"
          v-if="$store.getters.featureFlags.newCustomAutomationSegment"
        />
        <div class="conditions-sidebar-header" v-else>
          <div class="back-button" @click="goBack">
            <ApolloIcon icon="arrow-left" />
          </div>
          Select a condition to add
        </div>
        <div
          :class="{
            'conditions-sidebar-body': true,
            old: !$store.getters.featureFlags.newCustomAutomationSegment,
          }"
        >
          <BBForm @submit.prevent>
            <BBFormItem>
              <label
                v-if="!$store.getters.featureFlags.newCustomAutomationSegment"
                >Conditions Filtering</label
              >
              <ApolloSelect
                v-model="condition_category"
                filterable
                placeholder="Select a Condition Type"
                style="width: 100%"
                :choices="conditionCategoryChoices"
              />
              <ApolloInput v-model="query" placeholder="Search..." />
            </BBFormItem>
          </BBForm>
          <div
            :class="{
              'condition-types': true,
              old: !$store.getters.featureFlags.newCustomAutomationSegment,
            }"
          >
            <div
              class="condition-type"
              v-for="condition in conditionTypesFiltered"
              @click="pickCondition(condition)"
              :key="condition.uuid"
            >
              <img
                :src="
                  'https://assets.brandbot.com/public/icons/conditions/' +
                  condition.uuid +
                  '.svg'
                "
              />
              <div>
                <div class="header">
                  {{
                    enrollment &&
                    condition.uuid === 'd323c020-0569-4f1e-ab1d-f56672d66610'
                      ? 'Joins a Membership for the first time'
                      : condition.name
                  }}
                  <span
                    class="pill pill-info"
                    v-if="
                      condition.real_time &&
                      $store.getters.isStaff &&
                      $store.getters.contextAccount.real_time
                    "
                  >
                    Real-time
                  </span>
                </div>
                <div class="description">{{ condition.description }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <BaseCondition
        v-else
        :selectedCondition="selectedCondition"
        :editedRule="editedRule"
        :locations="locations"
        :enrollment="enrollment"
        :goalList="goalList"
      />
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import { accountIds } from '@/values/accountIdValues';
import BaseCondition from './BaseCondition.vue';
import RuleHeader from './SidebarComponents/RuleHeader.vue';
export default {
  props: [
    'selectedCondition',
    'editedRule',
    'enrollment',
    'goalList',
    'campaignItem',
    'locations',
  ],
  data() {
    return {
      condition_category: 'all',
      condition_categories: [],
      conditions: [],
      query: '',
    };
  },
  components: {
    BaseCondition,
    RuleHeader,
  },
  mounted() {
    api
      .getContactListsAvailableConditionTypes()
      .then((response) => {
        // `accountContextId` is the route account id (a string) when
        // multi-account is on; coerce so it matches the numeric
        // `aquaTotsCartAbandonmentBeta` allowlist under strict equality.
        const accountId = Number(this.$store.getters.accountContextId);
        if (accountIds.aquaTotsCartAbandonmentBeta.includes(accountId)) {
          this.conditions = response.conditions;
        } else if (
          !accountIds.aquaTotsCartAbandonmentBeta.includes(accountId)
        ) {
          const filterATConditions = response.conditions.filter(
            (condition) =>
              condition.uuid !== '37a361cc-ded7-48b6-9d70-1c4b7aa08285'
          );
          this.conditions = filterATConditions;
        }
        const categories = response.categories.map((c) => ({
          label: c.charAt(0).toUpperCase() + c.slice(1).replace('_', ' '),
          value: c,
        }));
        this.condition_categories = categories;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });
  },
  computed: {
    conditionCategoryChoices() {
      return this.condition_categories.map((c) => ({
        label: c.label,
        value: c.value,
      }));
    },
    conditionTypesFiltered() {
      let conditions = this.conditions;
      if (this.enrollment) {
        // Joined A Membership
        conditions = conditions.filter(
          (ct) => ct.uuid !== '27fb545f-fc3f-4cd0-9b4c-6de1983a3a8b'
        );
      }

      if (
        this.condition_category !== 'all' &&
        this.condition_category !== 'most_common'
      ) {
        conditions = conditions.filter(
          (ct) => ct.category === this.condition_category
        );
      }

      if (this.query) {
        conditions = conditions.filter(
          (c) => c.name.toLowerCase().indexOf(this.query.toLowerCase()) > -1
        );
      }

      return conditions;
    },
  },
  methods: {
    goBack() {
      EventBus.$emit('selected_condition.close');
    },
    pickCondition(condition) {
      EventBus.$emit('conditions_selection.pick', condition);
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
@import 'src/scss/global/_new_main.scss';

.back-button {
  width: 1.5rem;
  height: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f2f6fa;
  margin-right: 1.25rem;
  cursor: pointer;
}

.back-button :deep(xpl-icon) {
  color: #afbcca;
  transition: color 150ms ease-in-out;
}

.back-button:hover :deep(xpl-icon) {
  color: #1d364b;
}

form {
  width: 100%;
  max-height: 80px;
}

.conditions-sidebar {
  background-color: #fff;
  border-left: 1px solid lightgray;
  border-left: unset;
}

.conditions-selection {
  width: 100%;
  background-color: #ffffff;
  position: relative;
}

.conditions-sidebar-header {
  justify-content: flex-start;
  padding-bottom: 1rem;
  background-color: #fff;
  padding: 2rem 1.5rem;
  display: flex;
}

.conditions-sidebar-body {
  justify-content: flex-start;
  align-items: flex-start;
  width: 100%;
  background-color: #f4f8fa;
  padding: 1rem 2rem 40px 2rem;

  &.old {
    padding: 1rem 1.5rem;
    width: none;
    height: 100vh;
  }
}

.condition-types {
  width: 100%;
  display: block;
  margin: 1rem 0;
  height: calc(100vh - 10% - 80px);
  overflow-y: scroll;
  scrollbar-width: none;
  -ms-overflow-style: none;

  &.old {
    margin: 3.5rem 0;
  }
}

.condition-type {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  width: 100%;
  border-radius: 6px;
  background-color: #ffffff;
  // box-shadow: 0 1px 0 0 rgba(217, 231, 240, 0.5);
  border: solid 1px var(--xpl-color-gray-400);
  margin-bottom: 1rem;
  padding: 0.75rem;
  transition: all 150ms ease-in-out;
}

.condition-type:hover {
  cursor: pointer;
  background-color: var(--xpl-color-gray-400);
  // box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.15);
  border-color: #6923f4;
}

.condition-type .header {
  font-weight: 700;
  line-height: 1;
}

.condition-type img {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  flex-grow: 0;
  margin-right: 1rem;
}

.condition-type .description {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  line-height: 1rem;
  color: #617080;
}
</style>
