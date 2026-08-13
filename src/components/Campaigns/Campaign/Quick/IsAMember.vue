<template>
  <div class="condition">
    <form @submit.prevent>
      <div class="form-group">
        <label
          >The contact is assigned any of the following membership types:</label
        >
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="selected_membership_types"
            placeholder="Select Membership Type(s)"
            :choices="membershipChoices"
            value-key="id"
            :searchable="true"
            mode="multi"
          />
        </div>
        <button
          class="xpl-button xpl-button--primary"
          @click.stop="commitCondition"
          :disabled="!selected_membership_types.length"
        >
          Save
        </button>
      </div>
    </form>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['uuid', 'rule', 'campaignItem'],
  data() {
    return {
      membership_types: [],
      selected_membership_types: [],
    };
  },
  created() {
    this.fetchMembershipData();

    if (this.rule && this.rule.length && this.rule[0].membership_type) {
      this.selected_membership_types = this.rule[0].membership_type;
    }
  },
  computed: {
    membershipChoices() {
      return this.membership_types.map((membership) => ({
        label: membership.type,
        value: membership,
      }));
    },
  },
  methods: {
    fetchMembershipData() {
      api
        .getMindbodyMemberships()
        .then((response) => {
          this.membership_types = response.membership_types;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    commitCondition(event) {
      const target = event.target || event.srcElement;
      target.disabled = true;
      target.innerHTML = 'Loading...';

      const payload = {
        condition: {
          uuid: this.uuid,
          quick: true,
        },
        membership_status: [{ status: 'active' }],
        timeframe: 'all',
        membership_type: this.selected_membership_types,
        misc: {
          filtering: false,
        },
      };
      EventBus.$emit('condition.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.form-group {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  flex-wrap: wrap;
}

.multiselect-block {
  display: block;
  width: 100%;
}

.condition label {
  color: #1d364b;
  margin-bottom: 0.75rem;
  font-weight: 400;
  font-size: 1rem;
}

.btn-bb-primary {
  margin-top: 1.5rem;
}

.small.text-muted {
  margin-top: 0.5rem;
}
</style>
