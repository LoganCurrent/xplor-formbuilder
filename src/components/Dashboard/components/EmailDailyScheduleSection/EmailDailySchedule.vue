<template>
  <div class="xpl-large-card">
    <div class="xpl-large-card__header">
      <header>
        <div class="xpl-large-card__header-title">
          Scheduled emails today
          <span
            class="xpl-large-card__header-arrow"
            @click="$router.push('/calendar')"
          >
            <xpl-icon icon="chevron-right" :size="16" color="" />
          </span>
        </div>
      </header>
      <div class="xpl-large-card__description" v-if="!loading_items">
        <div v-if="emails.length === 0">No scheduled emails today</div>
        <div v-else>{{ sentEmailsCount }} out of {{ emails.length }} sent</div>
      </div>
    </div>
    <div class="xpl-large-card__body">
      <BBLoader
        v-if="loading_items"
        height="0.5rem"
        width="3rem"
        style="margin: auto"
      />
      <template v-else>
        <EmailCard
          v-for="email in emails"
          :key="email.id"
          :title="email.title"
          :description="email.description"
          icon="clock"
          :status="email.status"
          :statusToVariantMapper="statusToVariantMapper"
          :handleClick="() => handleClick(email.uuid)"
        />
      </template>
    </div>
  </div>
</template>

<script>
import EmailCard from './EmailCard.vue';
import * as api from '@/api';

export default {
  components: { EmailCard },
  data() {
    return {
      loading_items: true,
      emails: [],
      statusToVariantMapper: {
        Sent: 'success',
        Draft: 'inactive',
        Scheduled: 'default',
      },
    };
  },
  created() {
    this.fetchScheduledEmails();
  },
  methods: {
    handleClick(uuid) {
      this.$router.push(`/scheduled-emails/${uuid}`);
    },
    getStatus(email) {
      return email.sent ? 'Sent' : email.scheduled ? 'Scheduled' : 'Draft';
    },
    async fetchScheduledEmails() {
      try {
        const response = await api.fetchScheduledEmails();
        this.emails = (response.daily_scheduled_emails || []).map((e) => ({
          title: e.name,
          description: this.$filters
            .humanDateTime(e.scheduled_at.date)
            .split(' ')[4],
          status: this.getStatus(e),
          uuid: e.uuid,
        }));
        this.loading_items = false;
      } catch (err) {
        this.loading_items = false;
        this.$message({ type: 'error', message: err });
      }
    },
  },
  computed: {
    sentEmailsCount() {
      return this.emails.filter((email) => email.status === 'Sent').length;
    },
  },
};
</script>

<style lang="scss" scoped>
.xpl-large-card {
  border-radius: 0.5rem;
  min-width: 550px;
  height: inherit;

  &:hover {
    box-shadow: none;
    border: 1px solid var(--xpl-color-stroke-lm);
  }

  &__header {
    display: flex;
  }

  &__header-arrow {
    margin: auto 0 auto 0.75rem;
    cursor: pointer;
  }

  &__header-title {
    font-weight: 500;
    display: flex;
    justify-content: space-between;
    width: 100%;
    margin-bottom: 1rem;
  }

  &__body {
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    scrollbar-width: none;
    -ms-overflow-style: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
}
</style>
