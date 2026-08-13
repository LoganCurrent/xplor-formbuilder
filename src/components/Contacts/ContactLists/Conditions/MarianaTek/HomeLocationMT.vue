<template>
  <div class="bb-container condition-container">
    <div class="sidebar-inner" style="width: 100%">
      <MultiSelectField
        fieldIndex="0"
        title="Which Home Location"
        fieldStep="1"
        :showAnyOption="false"
        :anyLabel="false"
        :specificLabel="false"
        specificAnyLabel="Any of the following locations"
        specificExclusionLabel="Any Home Locations except the following"
        :selectedOptions="selectedLocations"
        @update:selectedOptions="selectedLocations = $event"
        specificChoice="specific"
        :exclusionChoice="exclusionOption"
        @update:exclusionChoice="exclusionOption = $event"
        :options="locations"
        selectKey="id"
      />
    </div>
    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div
      class="save-condition-container"
      v-if="
        selectedLocations.length &&
        !$store.getters.featureFlags.newCustomAutomationSegment
      "
    >
      <span class="save-condition-btn bb-inline-block">
        <ApolloButton
          variant="primary"
          :fullWidth="true"
          @click="commitCondition"
          >Save</ApolloButton
        ></span
      >
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import { getMTLinkedLocations } from '@/api';
import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/Fields/MultiSelectField.vue';
import SidebarFooter from '../SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'cancelProps'],
  components: {
    MultiSelectField,
    SidebarFooter,
  },
  data() {
    return {
      toggleLocationSelection: true,
      selectedLocations: this.editedRule ? this.editedRule.locations : [],
      locations: [],
      exclusionOption: this.editedRule ? this.editedRule.exclusion : 'any',
    };
  },
  created() {
    this.fetchLocations();
  },
  methods: {
    async fetchLocations() {
      try {
        const response = await getMTLinkedLocations();
        this.locations = response.locations;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        locations: this.selectedLocations,
        exclusion: this.exclusionOption,
      };
      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
  computed: {
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.selectedLocations?.length,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
};
</script>
<style lang="scss" scoped>
.condition-container {
  background-color: #f4f8fa;
  height: 100%;
  width: 100%;
}
.sidebar-inner {
  height: 100%;
  position: relative;
  padding-top: 0;
  background-color: #f4f8fa;
  padding-left: 2.625rem;
  padding-right: 2.25rem;
  padding-bottom: 0;
  width: 100%;
}
.card-condtion {
  width: 100%;
  background-color: #ffffff;
  border: solid 1px var(--xpl-color-gray-400);
  box-shadow: none;
  border-radius: 0;
  cursor: auto;
  :hover {
    background-color: #ffffff;
    cursor: auto;
  }
}
.save-condition-btn {
  width: 729px;
  margin: 16px 12px 16px 12px;
}
.save-condition-container {
  // box-shadow: 0 -6px 7px 0 rgba(0, 0, 0, 0.05);
  padding: 0;
  margin: 0;
  z-index: 1;
}
</style>
