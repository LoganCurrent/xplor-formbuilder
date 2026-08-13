<template>
  <div
    :class="['thread', { active: isActive }]"
    @click="selectThread(thread)"
    v-if="thread?.contact_id !== 'new-message' && !thread?.isNewMessage"
  >
    <div class="unread">
      <span v-if="thread.unread" class="unread-bullet"></span>
      <span
        v-if="thread.failed_at"
        style="color: red"
        :title="`Failed at ${$filters.humanDateTime(thread.failed_at)}`"
      >
        <ApolloIcon icon="triangle-warning" :size="16" />
      </span>
    </div>
    <div class="thread-inner">
      <div class="header">
        <div class="contact">{{ contactLabel }}</div>
        <div class="text-muted">
          {{ threadDate(thread.created_at) }}
        </div>
      </div>
      <div class="body text-muted">{{ thread.body }}</div>
      <div v-if="matchedContactCount > 1" class="matched-contact-count">
        {{ matchedContactLabel }}
      </div>
    </div>
  </div>
</template>

<script>
import moment from 'moment';
import 'moment-timezone';
import { getThreadKey as resolveThreadKey } from '@/utils/inboxThread';

export default {
  props: {
    thread: {
      type: Object,
      required: true,
    },
    selectedThread: {
      type: Object,
      default: null,
    },
  },
  computed: {
    isActive() {
      return (
        this.threadKey(this.thread) === this.threadKey(this.selectedThread) &&
        !this.selectedThread?.isNewMessage
      );
    },
    contactLabel() {
      if (
        this.$store.getters?.featureFlags?.inboxUnknownContactThreadsEnabled ===
          true &&
        this.thread?.is_unknown_contact
      ) {
        return `${this.thread.first_name}: ${this.thread.last_name}`;
      }

      const name = [this.thread?.first_name, this.thread?.last_name]
        .filter(Boolean)
        .join(' ')
        .trim();

      if (name) {
        return name;
      }

      if (this.isInboundSmsEmail(this.thread?.email)) {
        return (
          this.thread?.match_phone ||
          this.thread?.brandbot_phone ||
          this.thread?.from ||
          this.thread?.to ||
          this.thread.email.split('@')[0] ||
          ''
        );
      }

      return (
        this.thread?.email ||
        this.thread?.match_phone ||
        this.thread?.brandbot_phone ||
        this.thread?.from ||
        this.thread?.to ||
        ''
      );
    },
    matchedContactCount() {
      return Number(this.thread?.matched_contact_count ?? 0);
    },
    matchedContactLabel() {
      return `${this.matchedContactCount} ${
        this.matchedContactCount === 1 ? 'match' : 'matches'
      }`;
    },
  },
  emits: ['select-thread'],
  methods: {
    threadKey(thread) {
      return resolveThreadKey(thread);
    },
    selectThread(thread) {
      this.$emit('select-thread', thread);
    },
    isInboundSmsEmail(email) {
      return typeof email === 'string' && email.endsWith('@inbound-sms');
    },
    threadDate(date) {
      if (!date) return '';
      if (
        moment
          .utc(date)
          .tz(this.$store.getters.currentTimezone)
          .isSame(moment(), 'day')
      ) {
        return moment
          .utc(date)
          .tz(this.$store.getters.currentTimezone)
          .format('h:mm A');
      }
      return moment
        .utc(date)
        .tz(this.$store.getters.currentTimezone)
        .format('MM/DD/YY');
    },
  },
};
</script>
<style lang="scss" scoped>
.threads {
  background-color: white;
  height: calc(100vh - 9.5rem);
  overflow-y: scroll;
}
.threads .thread {
  width: 100%;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  padding: 1rem;
  font-size: 0.75rem;
  border-bottom: 1px solid rgb(217, 231, 240);
  cursor: pointer;
  transition: all 150ms ease-in-out;
}
.threads .thread:hover,
.threads .thread.active {
  background-color: rgba(180, 224, 250, 0.36);
}
.threads .thread .thread-inner {
  width: 100%;
  overflow: hidden;
  padding-left: 10px;
}
.threads .thread .thread-inner > .header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}
.threads .thread .contact {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: bold;
  color: rgb(0, 21, 42);
}
.threads .thread .thread-inner > .header > .text-muted {
  flex-shrink: 0;
}
.threads .thread:hover .contact,
.threads .thread.active .contact {
  color: var(--xpl-color-secondary-lm);
}
.threads .thread .thread-inner .body {
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
}
.matched-contact-count {
  display: inline-flex;
  width: fit-content;
  margin-top: 0.375rem;
  padding: 0.125rem 0.5rem;
  border-radius: 999px;
  background: var(--xpl-color-purple-50);
  color: var(--xpl-color-secondary-lm);
  font-size: 0.6875rem;
  font-weight: 700;
  line-height: 1.4;
  transition: background-color 150ms ease-in-out;
}
.thread:hover .matched-contact-count,
.thread.active .matched-contact-count {
  background: var(--xpl-color-purple-100);
}
.unread {
  flex-shrink: 0;
  display: flex;
  gap: 10px;
  align-items: center;
  align-self: center;
}
.thread .unread .unread-bullet {
  display: block;
  width: 8px;
  height: 8px;
  background-color: var(--xpl-color-secondary-lm);
  border-radius: 50%;
}
</style>
