<template>
  <div class="card-condition-border" @click="sendCurrentOpen">
    <div :class="['card-condition', open ? 'disable-hover-bg' : null]">
      <div class="bb-row">
        <div class="bb-col" style="width: 50%">
          <div class="flex">
            <span>{{ title }}</span>
          </div>
        </div>
        <div class="bb-col" v-if="!open" style="width: 50%">
          <div class="text-align-left">
            {{ radio ? yesSummary : noSummary }}
          </div>
        </div>
      </div>
      <transition name="fade">
        <div class="option-body" v-if="open" @click.stop>
          <ApolloChoicelist
            v-model="radio"
            name="yes_no"
            @change="$emit('update:selection', radio)"
            :choices="[
              { label: yesCopy, value: true },
              { label: noCopy, value: false },
            ]"
          />
          <div v-if="showLabel" class="desc-text">
            {{ descLabel }}
          </div>
          <ApolloButton
            v-if="!initiatesDropDown && notEditState"
            variant="primary"
            class="continue-btn"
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
    'descLabel',
    'yesCopy',
    'noCopy',
    'showLabel',
    'yesSummary',
    'noSummary',
    'initiatesDropDown',
    'selection',
    'notEditState',
    'currentlyOpen',
  ],
  emits: ['update:selection'],
  data() {
    return {
      radio: this.selection,
    };
  },
  computed: {
    open() {
      return this.currentlyOpen === this.id;
    },
  },
  methods: {
    sendCurrentOpen() {
      EventBus.$emit('update:currentlyOpen', this.id);
    },
  },
};
</script>
