<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Has / Has Not</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="has_package"
          label="Has an active package"
          description="Get contacts who have any Active Class Package."
          :value="true"
          :checked="has_package"
          @change="has_package = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="has_package"
          label="Does not have an active package"
          description="Get contacts who do not have any Active Class Package."
          :value="false"
          :checked="has_package === false"
          @change="has_package = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Options</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="any_package"
          label="Any Class Package"
          description="Get contacts who have visits remaining on any Class Package."
          :value="true"
          :checked="any_package"
          @change="any_package = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="any_package"
          label="A specific Class Package"
          description="Get contacts who have visits remaining on specific Class Package(s)."
          :value="false"
          :checked="any_package === false"
          @change="any_package = $event"
        />
      </div>

      <div class="options-inner" v-if="!any_package">
        <div class="form-group">
          <label>Select Pricing Option(s)</label>
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="selected_packages"
              :choices="packageChoices"
              placeholder="Select Pricing Option(s)"
              value-key="name"
              mode="multi"
            />
          </div>
        </div>
      </div>
    </form>

    <div class="condition-banner" v-if="!enrollment">Visits</div>

    <form @submit.prevent v-if="!enrollment">
      <div class="form-group">
        <ApolloRadio
          name="any_amount"
          label="Any amount of visits remaining"
          description="Get contacts who have any amount of visits remaining on the selected Class Package(s)."
          :value="true"
          :checked="any_amount"
          @change="any_amount = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="any_amount"
          label="Specific amount of visits remaining"
          description="Get contacts who have a specific amount of visits remaining on the selected Class Package(s)."
          :value="false"
          :checked="any_amount === false"
          @change="any_amount = $event"
        />
      </div>

      <div class="options-inner" v-if="!any_amount">
        Any contact who still has&nbsp;
        <ApolloSelect
          v-model="comparison_amount"
          :choices="comparisonChoices"
          placeholder="Pick"
          value-key="value"
          style="width: 10rem; min-width: 10rem; max-width: 10rem"
        />
        &nbsp;
        <input
          type="number"
          v-model.number="amount_start"
          class="form-control"
          :min="
            comparison_amount && comparison_amount.value === 'between' ? 1 : 0
          "
          style="display: inline-block; width: 5rem"
          :disabled="!comparison_amount"
        /><span
          v-if="comparison_amount && comparison_amount.value === 'between'"
        >
          and
          <input
            type="number"
            v-model.number="amount_end"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem" /></span
        >&nbsp;visits remaining in the selected package(s).
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'enrollment', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    packageChoices() {
      return this.packages.map((p) => ({ label: p.name, value: p }));
    },
    comparisonChoices() {
      return this.comparisons.map((c) => ({ label: c.label, value: c }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !(this.any_package || this.selected_packages.length),
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },

  data() {
    return {
      has_package: true,
      selected_packages: [],
      packages: [],
      any_package: true,
      any_amount: true,
      comparison_amount: null,
      comparisons: [
        {
          label: 'At least',
          value: 'more',
        },
        {
          label: 'Less than',
          value: 'less',
        },
        {
          label: 'Exactly',
          value: 'exactly',
        },
        {
          label: 'Between',
          value: 'between',
        },
      ],
      amount_start: null,
      amount_end: null,
    };
  },
  created() {
    this.fetchPricingOptionPackages();

    if (this.editedRule) {
      this.has_package = this.editedRule.has_package;
      this.any_package = this.editedRule.any_package;
      this.any_amount = this.editedRule.any_amount;
      this.selected_packages = this.editedRule.selected_packages;
      this.comparison_amount = this.comparisons.filter(
        (c) => c.value === this.editedRule.comparison_amount
      )[0];
      this.amount_start = this.editedRule.amount_start;
      this.amount_end = this.editedRule.amount_end;
    }
  },
  methods: {
    fetchPricingOptionPackages() {
      api
        .getPricingOptionsPackages()
        .then((response) => {
          this.packages = response.pricing_options;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        has_package: this.has_package,
        any_package: this.any_package,
        selected_packages: this.selected_packages,
        any_amount: this.any_amount,
        comparison_amount: this.comparison_amount
          ? this.comparison_amount.value
          : null,
        amount_start: this.amount_start,
        amount_end: this.amount_end,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.form-group {
  margin-top: 1.5rem;
  width: 100%;
}

.dates {
  display: flex;
  align-items: center;
}

.dates span {
  margin-right: 0.5rem;
  margin-left: 0.5rem;
}

button {
  margin-top: 1rem;
}

.row {
  margin-right: 0;
  margin-left: 0;
  flex-wrap: nowrap;
}
</style>
