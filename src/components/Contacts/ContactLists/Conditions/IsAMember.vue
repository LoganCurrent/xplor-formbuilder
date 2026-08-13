<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Is / Is Not</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="is_member"
          label="Is A Member"
          description="Get contacts who are currently a member with the options below"
          :value="true"
          :checked="is_member === true"
          @change="is_member = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="is_member"
          label="Is Not A Member"
          description="Get contacts who are not currently a member with the options below"
          :value="false"
          :checked="is_member === false"
          @change="is_member = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Tag Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Membership Type</label>
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="membership_type"
            :choices="membershipTypeChoices"
            placeholder="Select a type"
            value-key="id"
            mode="multi"
          />
        </div>
      </div>

      <div class="form-group">
        <label>Membership Status</label>
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="membership_status"
            :choices="membershipStatusChoices"
            placeholder="Select a status"
            value-key="status"
            mode="multi"
          />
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
  props: ['locations', 'condition', 'editedRule', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    membershipTypeChoices() {
      return this.membership_types.map((t) => ({ label: t.type, value: t }));
    },
    membershipStatusChoices() {
      return this.membership_statuses.map((s) => ({
        label: s.status,
        value: s,
      }));
    },
    locationChoices() {
      return (this.locations || []).map((l) => ({
        label: l.location_name,
        value: l,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        disabled: this.$store.getters.featureFlags
          .newCustomAutomationButtonVisibility
          ? this.misc_filtering && !this.location
          : true,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      is_member: true,
      membership_type: null,
      membership_types: [],
      membership_statuses: [],
      membership_status: null,
      misc_filtering: false,
      location: null,
    };
  },
  created() {
    this.fetchMembershipData();

    if (this.editedRule) {
      this.is_member = this.editedRule.is_member;
      this.membership_type = this.editedRule.membership_type;
      this.membership_status = this.editedRule.membership_status;
      if (this.editedRule.misc) {
        this.misc_filtering = this.editedRule.misc.filtering;
        if (this.editedRule.misc.filtering) {
          this.location = this.locations.filter(
            (l) => l.location_id === this.editedRule.misc.location
          )[0];
        }
      }
    }
  },
  methods: {
    fetchMembershipData() {
      api
        .getMindbodyMemberships()
        .then((response) => {
          this.membership_types = response.membership_types;
          this.membership_statuses = response.membership_statuses;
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
        is_member: this.is_member,
        membership_status: this.membership_status,
        membership_type: this.membership_type,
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
