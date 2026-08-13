<template>
  <div class="condition">
    <form @submit.prevent>
      <div class="form-group">
        <label v-if="campaignItem"
          >The contact has never visited any of the following class/appointment
          types:</label
        >
        <label v-else
          >Any contact if they have not visited any of the following class types
          ever:</label
        >
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="selected_classes"
            placeholder="Choose"
            :choices="classesChoices"
            value-key="name"
            :searchable="true"
            mode="multi"
          />
        </div>
      </div>

      <button
        class="xpl-button xpl-button--primary"
        @click.stop="commitCondition"
        :disabled="!selected_classes.length"
      >
        Save
      </button>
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
      classes: [],
      selected_classes: [],
    };
  },
  computed: {
    classesChoices() {
      return this.classes.map((cls) => ({
        label: cls.name,
        value: cls,
      }));
    },
  },
  created() {
    this.fetchClasses();

    if (this.rule && this.rule.length && this.rule[0].classes) {
      this.selected_classes = this.rule[0].classes;
    }
  },
  methods: {
    fetchClasses() {
      api
        .getClasses()
        .then((response) => {
          this.classes = response.classes;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    commitCondition(event) {
      const target = event.target || event.srcElement;

      target.innerHTML = 'Loading...';
      target.disabled = true;

      const payload = {
        condition: {
          uuid: this.uuid,
          quick: true,
        },
        status: 'Signed-In',
        visited: false,
        timeframe: 'all',
        relative_days: 0,
        comparison: null,
        start_date: null,
        end_date: null,
        filtering: 'specific',
        classes: this.selected_classes,
        staffes: [],
        start_time: null,
        end_time: null,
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
  width: 100%;
  display: block;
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
</style>
