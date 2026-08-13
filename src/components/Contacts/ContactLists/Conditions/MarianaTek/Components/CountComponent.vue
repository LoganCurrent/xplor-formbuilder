<template>
  <div class="card-condition-border" @click="sendCurrentOpen">
    <div :class="['card-condition', open ? 'disable-hover-bg' : '']">
      <div class="bb-row">
        <div class="bb-col" style="width: 50%">
          <div class="flex">
            <span>{{ title }}</span>
          </div>
        </div>
        <div class="bb-col" v-if="!open" style="width: 50%">
          <div class="text-align-left">
            {{ englishSentence }}
          </div>
        </div>
      </div>
      <transition name="fade">
        <div class="option-body" v-if="open" @click.stop>
          <ApolloChoicelist
            v-model="radio"
            name="count-options"
            @change="$emit('update:selection', radio)"
            :choices="[
              { label: 'At Least', value: 'atLeast' },
              { label: 'Less Than', value: 'lessThan' },
              { label: 'Exactly', value: 'exactly' },
              { label: 'Between', value: 'between' },
            ]"
          />
          <transition name="input">
            <div v-if="radio === 'atLeast'" class="other-form">
              <ApolloNumberInput
                size="mini"
                controls-position="right"
                v-model="moreThanCount"
                @change="$emit('update:countOne', moreThanCount)"
                :min="1"
              />
              <span class="desc-label">{{ label }}</span>
            </div>
          </transition>
          <transition name="input">
            <div v-if="radio === 'atLeast'" class="desc-text">
              {{ moreThanCopy }}
            </div>
          </transition>
          <transition name="input">
            <div v-if="radio === 'lessThan'" class="other-form">
              <ApolloNumberInput
                size="mini"
                controls-position="right"
                v-model="lessThanCount"
                @change="$emit('update:countOne', lessThanCount)"
                :min="1"
              />
              <span class="desc-label">{{ label }}</span>
            </div>
          </transition>
          <transition name="input">
            <div v-if="radio === 'lessThan'" class="desc-text">
              {{ lessThanCopy }}
            </div>
          </transition>
          <transition name="input">
            <div v-if="radio === 'exactly'" class="other-form">
              <ApolloNumberInput
                size="mini"
                controls-position="right"
                v-model="exactlyCount"
                @change="$emit('update:countOne', exactlyCount)"
                :min="1"
              />
              <span class="desc-label">{{ label }}</span>
            </div>
          </transition>
          <transition name="input">
            <div v-if="radio === 'between'" class="between-form">
              <ApolloNumberInput
                size="mini"
                controls-position="right"
                v-model="minVisitsNumber"
                @change="$emit('update:countOne', minVisitsNumber)"
                :min="1"
              />
              <div class="and-text">AND</div>
              <ApolloNumberInput
                size="mini"
                controls-position="right"
                v-model="maxVisitsNumber"
                @change="$emit('update:countTwo', maxVisitsNumber)"
                :min="1"
              />
              <span class="desc-label">{{ label }}</span>
            </div>
          </transition>
          <transition name="input">
            <div v-if="radio === 'between'" class="desc-text">
              {{ betweenCopy }}
            </div>
          </transition>
          <ApolloButton
            v-if="notEditState && !inDropDown"
            variant="primary"
            class="continue-btn"
            :disabled="disable"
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
    'label',
    'moreThanCopy',
    'lessThanCopy',
    'betweenCopy',
    'selection',
    'countOne',
    'countTwo',
    'notEditState',
    'currentlyOpen',
    'inDropDown',
  ],
  emits: ['update:countTwo', 'update:selection', 'update:countOne'],
  data() {
    return {
      radio: this.selection,
      minVisitsNumber: null,
      maxVisitsNumber: null,
      moreThanCount: null,
      lessThanCount: null,
      exactlyCount: null,
    };
  },
  created() {
    this.$nextTick(() => {
      if (this.selection === 'atLeast') {
        this.moreThanCount = this.countOne;
      } else if (this.selection === 'lessThan') {
        this.lessThanCount = this.countOne;
      } else if (this.selection === 'exactly') {
        this.exactlyCount = this.countOne;
      } else if (this.selection === 'between') {
        this.minVisitsNumber = this.countOne;
        this.maxVisitsNumber = this.countTwo;
      }
    });
  },
  computed: {
    open() {
      return this.currentlyOpen === this.id;
    },
    disable() {
      if (this.inDropDown) {
        return false;
      }
      if (
        this.moreThanCount ||
        this.lessThanCount ||
        this.exactlyCount ||
        this.minVisitsNumber
      ) {
        return false;
      }

      return true;
    },
    englishSentence() {
      if (this.radio === 'atLeast') {
        return `At least ${this.moreThanCount} ${this.label}`;
      }

      if (this.radio === 'lessThan') {
        return `Less than ${this.lessThanCount} ${this.label}`;
      }

      if (this.radio === 'exactly') {
        return `Exactly ${this.exactlyCount} ${this.label}`;
      }

      if (this.radio === 'between') {
        return `Between ${this.minVisitsNumber} and ${this.maxVisitsNumber} ${this.label}`;
      }

      return '';
    },
  },
  methods: {
    sendCurrentOpen() {
      if (this.disable) {
        return;
      }
      EventBus.$emit('update:currentlyOpen', this.id);
    },
  },
};
</script>
