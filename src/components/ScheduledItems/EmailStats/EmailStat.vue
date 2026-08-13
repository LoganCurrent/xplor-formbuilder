<template>
  <div>
    <a href="#" class="go-back" @click.prevent="closeEmailStat"
      ><ApolloIcon icon="chevron-left" /> Back to email preview</a
    >
    <Scheduled :campaignItemId="campaignItemId" v-if="event === 'scheduled'" />
    <Sent :typeUuid="typeUuid" v-if="event === 'sent'" />
    <Delivered :typeUuid="typeUuid" v-if="event === 'delivered'" />
    <Opened :typeUuid="typeUuid" v-if="event === 'opened'" />
    <Clicked :typeUuid="typeUuid" v-if="event === 'clicked'" />
    <Bounced :typeUuid="typeUuid" v-if="event === 'bounced'" />
    <Unsubscribed :typeUuid="typeUuid" v-if="event === 'unsubscribed'" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import Scheduled from './Scheduled.vue';
import Sent from './Sent.vue';
import Delivered from './Delivered.vue';
import Opened from './Opened.vue';
import Clicked from './Clicked.vue';
import Bounced from './Bounced.vue';
import Unsubscribed from './Unsubscribed.vue';

export default {
  props: ['event', 'typeUuid', 'campaignItemId'],
  components: {
    Scheduled,
    Sent,
    Delivered,
    Opened,
    Clicked,
    Bounced,
    Unsubscribed,
  },
  data() {
    return {};
  },
  methods: {
    closeEmailStat() {
      EventBus.$emit('scheduled_email.stats.close');
    },
  },
};
</script>
