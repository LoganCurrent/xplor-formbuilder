<template>
  <div class="card-condition-border" @click="sendCurrentOpen">
    <div :class="['card-condition', open ? 'disable-hover-bg' : '']">
      <div class="bb-row">
        <div class="bb-col" style="width: 50%">
          <div class="flex">
            <span>{{ title }}</span>
          </div>
        </div>
        <div class="bb-col" v-if="currentlyOpen !== id" style="width: 50%">
          <div>{{ englishSentence }}</div>
          <div v-for="loc in filteredResults" :key="loc.__id" class="result">
            {{ loc }}
          </div>
          <a
            class="view-more-summary"
            v-if="locations.length > 2 && !expandResults"
            href="#"
            @click.stop="expandResults = true"
            >{{ `and ${locations.length - 2} more` }}</a
          >
          <a
            class="view-more-summary"
            v-if="expandResults"
            href="#"
            @click.stop="expandResults = false"
            >Collapse</a
          >
        </div>
      </div>
      <transition name="fade">
        <div class="option-body" v-if="open" @click.stop>
          <ApolloChoicelist
            v-model="radio"
            name="location-options"
            @change="changeToLocation"
            :choices="[
              ...(this.showAny
                ? [{ label: 'Any location in my account', value: 'any' }]
                : []),
              {
                label: 'Specific location(s) in my account',
                value: 'specific',
              },
              ...(this.goals
                ? [
                    {
                      label: 'Any location in the brand network',
                      value: 'brand',
                    },
                  ]
                : []),
            ]"
          />
          <transition name="input">
            <div v-if="radio === 'specific'" class="desc-container">
              <div class="d-flex mb-10">
                <ApolloChoicelist
                  v-model="option"
                  name="location-exclusion-options"
                  @change="$emit('update:selectedExclusion', option)"
                  :choices="[
                    { label: this.descLabel, value: 'any' },
                    { label: 'Any except the following', value: 'except' },
                  ]"
                />
              </div>
              <ApolloSelect
                @change="$emit('update:selectedLocations', locations)"
                v-model="locations"
                mode="multi"
                filterable
                collapse-tags
                clearable
                placeholder="Select"
                value-key="id"
                :choices="locationChoices"
                style="min-width: 190px"
              />
            </div>
          </transition>
          <ApolloButton
            v-if="notEditState && !inDropDown"
            :disabled="disable"
            class="continue-btn"
            variant="primary"
            @click="sendCurrentOpen"
            >Continue</ApolloButton
          >
        </div>
      </transition>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: [
    'id',
    'title',
    'goals',
    'showAny',
    'options',
    'selectedLocations',
    'selectedExclusion',
    'descLabel',
    'selectedOption',
    'notEditState',
    'currentlyOpen',
    'inDropDown',
  ],
  emits: [
    'update:selectedLocations',
    'update:selectedOption',
    'update:selectedExclusion',
  ],
  data() {
    return {
      radio: this.selectedOption,
      locations: this.selectedLocations,
      results: [],
      expandResults: false,
      option: this.selectedExclusion,
      showSummary: false,
    };
  },
  computed: {
    locationChoices() {
      return this.options.map((opt) => ({
        label: opt.name,
        value: opt,
      }));
    },
    disable() {
      if (
        this.locations.length &&
        this.radio !== 'brand' &&
        this.radio !== 'any'
      ) {
        return false;
      } else if (this.radio === 'brand' || this.radio === 'any') {
        return false;
      }

      return true;
    },
    open() {
      return this.currentlyOpen === this.id;
    },
    englishSentence() {
      if (this.option === 'except' && this.locations.length) {
        return 'Any except the following';
      }

      if (this.option === 'any' && this.locations.length) {
        return this.descLabel;
      }

      if (this.radio === 'brand') {
        return 'Any location in the brand network';
      }

      if (this.radio === 'any') {
        return 'Any location in my account';
      }

      return '';
    },
    filteredResults() {
      if (!this.expandResults) {
        return this.locations.slice(0, 2).map((l) => l.name);
      }

      return this.locations.map((l) => l.name);
    },
  },
  methods: {
    changeToLocation() {
      this.$emit('update:selectedOption', this.radio);
      if (this.radio === 'any') {
        this.locations = [];
      } else if (this.radio === 'brand') {
        this.locations = [];
        this.$emit('update:selectedLocations', []);
      }
    },
    sendCurrentOpen() {
      if (this.disable) {
        return;
      }
      EventBus.$emit('update:currentlyOpen', this.id);
    },
  },
};
</script>
<style lang="scss" scoped>
.mb-10 {
  margin-bottom: 10px;
}
</style>
