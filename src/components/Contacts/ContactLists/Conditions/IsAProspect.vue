<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Has / Has Not</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="is_prospect"
          label="Is a Prospect"
          description="Isolates the first time a client purchases this specific type of purchase"
          :value="true"
          :checked="is_prospect === true"
          @change="is_prospect = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="is_prospect"
          label="Is not a Prospect"
          description="Isolates the first time a client purchases this specific type of purchase"
          :value="false"
          :checked="is_prospect === false"
          @change="is_prospect = $event"
        />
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
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="is_prospect === null"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['locations', 'condition', 'editedRule', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  data() {
    return {
      is_prospect: true,
      misc_filtering: false,
      location: null,
    };
  },
  computed: {
    locationChoices() {
      return (this.locations || []).map((loc) => ({
        label: loc.location_name,
        value: loc,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled:
          this.is_prospect === null || (this.misc_filtering && !this.location),
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  created() {
    if (this.editedRule) {
      this.is_prospect = this.editedRule.is_prospect;
      this.misc_filtering = this.editedRule.misc.filtering;
      if (this.misc_filtering) {
        this.location = this.locations.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
    }
  },
  methods: {
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        is_prospect: this.is_prospect,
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
