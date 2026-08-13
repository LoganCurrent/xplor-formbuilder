<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Event Qualifier</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="in_segment"
          label="Contact is in a Segment"
          :value="true"
          :checked="in_segment"
          @change="in_segment = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="in_segment"
          label="Contact is not in a Segment"
          :value="false"
          :checked="in_segment === false"
          @change="in_segment = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Segment Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Get contacts who are in the following segment(s)</label>
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="selected_segments"
            :choices="segmentChoices"
            placeholder="Select segment(s)"
            value-key="id"
            mode="multi"
          />
        </div>
      </div>
    </form>

    <div class="form-group">
      <SidebarFooter
        :save="saveProps"
        :cancel="cancelProps"
        v-if="
          $store.getters.featureFlags.newCustomAutomationSegment && cancelProps
        "
      />
      <button
        v-else
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="!selected_segments.length"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import { isRealTimeTestSegment } from '@/utils';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  data() {
    return {
      in_segment: true,
      selected_segments: [],
      segments: [],
    };
  },
  created() {
    this.fetchContactLists();

    if (this.editedRule) {
      this.in_segment = this.editedRule.in_segment;
      this.selected_segments = this.editedRule.selected_segments;
    }
  },
  computed: {
    segmentChoices() {
      return this.segments.filter(this.isVisible).map((s) => ({
        label: s.name,
        value: s,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.selected_segments?.length,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },

  methods: {
    isVisible(contactList) {
      if (
        isRealTimeTestSegment(contactList.name) &&
        !this.$store.getters.isStaff
      ) {
        return false;
      }
      return true;
    },
    fetchContactLists() {
      api
        .getContactLists(0, '', '', '', '', true)
        .then((response) => {
          this.segments = response.contact_lists;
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
        in_segment: this.in_segment,
        selected_segments: this.selected_segments,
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
