<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Event Qualifier</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="out_of_towners_area"
          label="Address inside of the area below"
          description="Isolates the first time a client purchases this specific type of purchase"
          value="inside"
          :checked="area === 'inside'"
          @change="area = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="out_of_towners_area"
          label="Address outside of the area below"
          description="Isolates the first time a client purchases this specific type of purchase"
          value="outside"
          :checked="area === 'outside'"
          @change="area = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Address Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Zip Code</label>
        <input type="text" v-model="zipcode" class="form-control" />
        <div class="small text-muted">
          Field-specific help message goes here
        </div>
      </div>

      <div class="form-group">
        <label>Radius</label>
        <input type="number" v-model.number="radius" class="form-control" />
        <div class="small text-muted">
          Field-specific help message goes here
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
  props: ['condition', 'editedRule', 'cancelProps'],
  components: { SidebarFooter },
  data() {
    return {
      area: null,
      radius: null,
      zipcode: null,
    };
  },
  computed: {
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        disabled: !this.area || !!this.radius || !!this.zipcode,
        onClick: this.commitCondition,
      };
    },
  },
  created() {},
  methods: {
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        area: this.area,
        zipcode: this.zipcode,
        radius: this.radius,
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
