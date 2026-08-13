<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="last_visit_type"
          label="Last Visit"
          description="Get contacts based on their last visit"
          value="visit"
          :checked="last_visit_type === 'visit'"
          @change="setLastVisitType"
        />
      </div>

      <div class="options-inner" v-if="last_visit_type === 'visit'">
        <div class="form-inline">
          Any contact whose last visit was&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="min-width: 13rem; width: 13rem; max-width: 13rem"
          />&nbsp;
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
            :disabled="!comparison"
          />&nbsp;days<span v-if="comparison && comparison.value !== 'within'"
            >&nbsp;ago</span
          >.
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="last_visit_type"
          label="Last Visit and Last Purchase"
          description="Get contacts based on their last visit or last purchase"
          value="both"
          :checked="last_visit_type === 'both'"
          @change="setLastVisitType"
        />
      </div>

      <div class="options-inner" v-if="last_visit_type === 'both'">
        <div class="form-inline">
          Any contact whose last visit and last purchase was&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="min-width: 13rem; width: 13rem; max-width: 13rem"
          />&nbsp;
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
            :disabled="!comparison"
          />&nbsp;days<span v-if="comparison && comparison.value !== 'within'"
            >&nbsp;ago</span
          >.
        </div>
      </div>
    </form>

    <div class="condition-banner">Filters</div>

    <form @submit.prevent>
      <div class="form-group">
        <div class="row">
          <ApolloCheckbox v-model="filter_pricing_options">
            Last Visit with specific Pricing Options
            <small class="form-text text-muted"
              >Isolates the last time a client visited with this specific type
              of purchase.</small
            >
          </ApolloCheckbox>
        </div>
      </div>

      <div class="options-inner" v-if="filter_pricing_options">
        <div class="form-group">
          <label for="pricing_options"
            >Only include last visits with these pricing option(s)</label
          >
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="selected_pricing_options"
              :choices="pricingOptionChoices"
              placeholder="Select Pricing Option(s)"
              value-key="id"
              mode="multi"
            />
          </div>
        </div>
      </div>
    </form>

    <div class="condition-banner">Location and Site ID (Optional)</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="misc_filtering"
          label="Select all locations and Site IDs"
          :value="false"
          :checked="misc_filtering === false"
          @change="misc_filtering = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="misc_filtering"
          label="Select specific locations or Site IDs"
          :value="true"
          :checked="misc_filtering === true"
          @change="misc_filtering = $event"
        />
      </div>

      <div class="options-inner" v-if="misc_filtering">
        <div class="form-group">
          <label class="form-control-label">Location</label>
          <div class="multiselect-block">
            <ApolloSelect
              v-model="location"
              :choices="locationChoices"
              placeholder="All Locations"
              value-key="location_id"
            />
          </div>
        </div>
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && !!cancelProps
      "
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="!last_visit_type"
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
import clearOptionsMixin from '@/components/Contacts/ContactLists/Conditions/mixins/clearOptionsMixin';

export default {
  props: ['locations', 'condition', 'editedRule', 'enrollment', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  mixins: [clearOptionsMixin],
  computed: {
    comparisonNumberChoices() {
      return this.comparisons_number.map((c) => ({ label: c.label, value: c }));
    },
    pricingOptionChoices() {
      return this.pricing_options.map((o) => ({ label: o.name, value: o }));
    },
    locationChoices() {
      return (this.locations || []).map((l) => ({
        label: l.location_name,
        value: l,
      }));
    },
    isSaveButtonDisabled() {
      const hasInvalidVisitTypeOrComparison =
        !this.last_visit_type || !this.comparison || this.relative_days < 0;
      const hasMiscFilterWithoutLocation =
        this.misc_filtering && !this.location;
      const hasPricingFilterWithoutSelection =
        this.filter_pricing_options && !this.selected_pricing_options?.length;

      return (
        hasInvalidVisitTypeOrComparison ||
        hasMiscFilterWithoutLocation ||
        hasPricingFilterWithoutSelection
      );
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: this.$store.getters.featureFlags
          .newCustomAutomationButtonVisibility
          ? this.isSaveButtonDisabled
          : !this.last_visit_type,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      last_visit_type: null,
      misc_filtering: false,
      filter_pricing_options: false,
      selected_pricing_options: [],
      pricing_options: [],
      location: null,
      relative_days: 0,
      comparison: null,
      comparisons_number: [
        {
          label: 'At least',
          value: 'more',
        },
        {
          label: 'Within the last',
          value: 'within',
        },
        {
          label: 'Exactly',
          value: 'exactly',
        },
      ],
    };
  },
  created() {
    this.fetchPricingOptions();
    this.setupFieldTypeWatchers();

    if (this.editedRule) {
      this.comparison = this.comparisons_number.filter(
        (c) => c.value === this.editedRule.comparison
      )[0];
      this.relative_days = this.editedRule.relative_days;
      this.last_visit_type = this.editedRule.last_visit_type;
      if (this.editedRule.filter_pricing_options) {
        this.filter_pricing_options = this.editedRule.filter_pricing_options;
        this.selected_pricing_options = this.editedRule.pricing_options;
      }

      this.misc_filtering = this.editedRule.misc.filtering;
      if (this.misc_filtering) {
        this.location = this.locations.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
    }
  },
  methods: {
    setLastVisitType(value) {
      this.last_visit_type = value;
      this.comparison = null;
    },
    fetchPricingOptions() {
      api
        .getPricingOptions()
        .then((response) => {
          this.pricing_options = response.pricing_options;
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
        filter_pricing_options: this.filter_pricing_options,
        pricing_options: this.selected_pricing_options,
        last_visit_type: this.last_visit_type,
        relative_days: this.relative_days,
        comparison: this.comparison ? this.comparison.value : null,
        misc: {
          filtering: this.misc_filtering,
          location: this.location ? this.location.location_id : null,
          site_id: null,
        },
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
</style>
