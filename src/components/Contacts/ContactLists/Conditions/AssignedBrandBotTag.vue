<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Tag Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Tag(s)</label>
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="selected_tags"
            :choices="tagChoices"
            placeholder="Select tags"
            value-key="id"
            mode="multi"
          />
        </div>
      </div>
    </form>

    <div class="condition-banner">Timeframe</div>

    <form @submit.prevent v-if="!enrollment">
      <div class="form-group" v-if="goalList">
        <ApolloRadio
          name="timeframe"
          label="Since entering this campaign"
          description="See if the contact has met this condition since entering this auto-campaign"
          :value="'entering_campaign'"
          :checked="timeframe === 'entering_campaign'"
          @change="setTimeframe"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="timeframe"
          label="Was assigned a tag around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          :value="'absolute'"
          :checked="timeframe === 'absolute'"
          @change="setTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-inline">
          <label>Was assigned a tag</label>&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonDateChoices"
            placeholder="Select a comparison"
            style="max-width: 13rem; min-width: 13rem; width: 13rem"
          />
        </div>

        <div class="dates" v-if="comparison && timeframe === 'absolute'">
          <div class="date">
            <ApolloInputDate v-model="dates.start" placeholder="Pick a date" />
          </div>
          <span v-if="comparison === 'between'">&nbsp;and&nbsp;</span>
          <div class="date" v-if="comparison === 'between'">
            <ApolloInputDate v-model="dates.end" placeholder="Pick a date" />
          </div>
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="timeframe"
          label="Was assigned a tag relative to today"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          :value="'relative'"
          :checked="timeframe === 'relative'"
          @change="setTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-inline">
          Every contact who was assigned a tag&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberChoices"
            placeholder="Select a comparison"
            style="max-width: 13rem; min-width: 13rem; width: 13rem"
          />&nbsp;
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
            :disabled="!comparison"
          />&nbsp; days<span v-if="comparison && comparison !== 'within'"
            >&nbsp;ago</span
          >.
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="timeframe"
          label="All time"
          :value="'all'"
          :checked="timeframe === 'all'"
          @change="setTimeframe"
        />
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && cancelProps
      "
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="isSaveDisabled"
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
  props: ['condition', 'editedRule', 'enrollment', 'goalList', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    tagChoices() {
      return this.tags?.map((t) => ({ label: t.name, value: t })) ?? [];
    },
    comparisonDateChoices() {
      return this.comparisons_date.map((c) => ({
        label: c.label,
        value: c.value,
      }));
    },
    comparisonNumberChoices() {
      return this.comparisons_number.map((c) => ({
        label: c.label,
        value: c.value,
      }));
    },
    isSaveDisabled() {
      if (!this.selected_tags?.length) {
        return true;
      }

      if (this.timeframe === 'absolute') {
        if (!this.comparison || !this.dates.start) {
          return true;
        }

        if (this.comparison === 'between' && !this.dates.end) {
          return true;
        }
      }

      if (this.timeframe === 'relative') {
        if (!this.comparison || this.parsedRelativeDays() == null) {
          return true;
        }
      }

      return false;
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: this.isSaveDisabled,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      selected_tags: [],
      tags: [],
      timeframe: 'all',
      comparison: null,
      relative_days: 0,
      comparisons_date: [
        {
          label: 'After',
          value: 'after',
        },
        {
          label: 'Before',
          value: 'before',
        },
        {
          label: 'Between',
          value: 'between',
        },
      ],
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
      dates: {
        start: '',
        end: '',
      },
    };
  },
  created() {
    this.fetchTags();

    if (this.editedRule) {
      this.selected_tags = this.editedRule.selected_tags;

      this.timeframe = this.editedRule.timeframe;
      this.relative_days =
        this.editedRule.relative_days != null
          ? this.editedRule.relative_days
          : 0;

      this.comparison = this.normalizeComparison(this.editedRule.comparison);
      this.dates.start = this.normalizeDateForInput(this.editedRule.start_date);
      this.dates.end = this.normalizeDateForInput(this.editedRule.end_date);
    }
  },
  methods: {
    normalizeComparison(value) {
      if (!value) {
        return null;
      }

      if (typeof value === 'string') {
        return value;
      }

      if (typeof value === 'object' && value.value) {
        return value.value;
      }

      return null;
    },
    normalizeDateForInput(value) {
      if (!value || typeof value !== 'string') {
        return '';
      }

      const trimmed = value.trim();

      if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
        return trimmed.slice(0, 10);
      }

      const legacyMatch = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
      if (legacyMatch) {
        const [, month, day, year] = legacyMatch;
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }

      return trimmed;
    },
    setTimeframe(value) {
      this.timeframe = value;
      this.comparison = null;

      if (value !== 'absolute') {
        this.dates.start = '';
        this.dates.end = '';
      }

      if (value === 'relative') {
        if (this.parsedRelativeDays() == null) {
          this.relative_days = 0;
        }
      } else {
        this.relative_days = 0;
      }
    },
    parsedRelativeDays(value = this.relative_days) {
      if (value === '' || value == null) {
        return null;
      }

      const days = Number(value);
      return Number.isFinite(days) && days >= 0 ? days : null;
    },
    fetchTags() {
      api
        .getCustomTags()
        .then((response) => {
          this.tags = response.tags;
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
        selected_tags: this.selected_tags,
        timeframe: this.timeframe,
        relative_days:
          this.timeframe === 'relative' ? this.parsedRelativeDays() : null,
        comparison:
          this.timeframe === 'absolute' || this.timeframe === 'relative'
            ? this.comparison
            : null,
        start_date:
          this.timeframe === 'absolute'
            ? this.normalizeDateForInput(this.dates.start) || null
            : null,
        end_date:
          this.timeframe === 'absolute' && this.comparison === 'between'
            ? this.normalizeDateForInput(this.dates.end) || null
            : null,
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

.row {
  margin-right: 0;
  margin-left: 0;
  flex-wrap: nowrap;
}
</style>
