<template>
  <div class="sidebar-inner" style="width: 100%">
    <BBForm>
      <BBFormItem>
        <label>Contact has the following Preferred Location</label>
        <ApolloSelect
          v-model="location"
          clearable
          placeholder="No Preferred Location"
          style="width: 100%"
          value-key="location_id"
          :choices="locationChoices"
        />
        <div class="small text-muted">
          To get contacts who do not have a Preferred Location, leave this field
          empty.
        </div>
      </BBFormItem>

      <BBFormItem>
        <div class="alert">
          <div><ApolloIcon icon="circle-info" /></div>
          <div>
            <div class="body">
              We give every contact a "Preferred Location" when they visit that
              location more than 50% of their total visits. When we don’t have
              enough data, we default to your first location.
            </div>
          </div>
        </div>
      </BBFormItem>

      <SidebarFooter
        :save="saveProps"
        :cancel="cancelProps"
        v-if="
          $store.getters.featureFlags.newCustomAutomationSegment &&
          !!cancelProps
        "
      />
      <BBFormItem v-else>
        <ApolloButton variant="primary" @click.stop="commitCondition"
          >Save this condition</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'locations', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  data() {
    return {
      location: null,
    };
  },
  created() {
    if (this.editedRule) {
      this.location = this.editedRule.location;
    }
  },
  computed: {
    filteredLocations() {
      return this.locations.filter((l) => l.location_name !== 'Online Store');
    },
    locationChoices() {
      return this.filteredLocations.map((loc) => ({
        label: loc.location_name,
        value: loc,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        location: this.location,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  padding-bottom: 5rem;
  min-height: 70vh;
}

.alert {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  padding: 0.75rem;
  background-color: #f3f7f9;
  border-radius: 6px;
}

.alert :deep(xpl-icon) {
  color: #afbcca;
}

.alert .body {
  font-weight: 700;
  font-size: 0.75rem;
  line-height: 1rem;
  color: #1d364b;
}
</style>
