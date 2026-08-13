<template>
  <BbCard v-loading="loading">
    <div class="v2__heading">Notifications Settings</div>
    <div class="display-caption" style="margin-bottom: 1.5rem">
      These settings will apply to your account in
      {{ $store.getters.contextAccount.name }}.
    </div>

    <BBForm>
      <BBFormItem>
        <ApolloCheckbox
          v-model="subscribe_activity"
          label="Be notified when an item is assigned to me"
        ></ApolloCheckbox>
        <div class="small">
          This controls the emails you receive when a Task, Phone Call Reminder
          or Scheduled Email is assigned to you.
        </div>
      </BBFormItem>
      <BBFormItem>
        <ApolloCheckbox
          v-model="subscribe_alert"
          label="Be notified when I have an unread SMS in my Inbox"
        ></ApolloCheckbox>
        <div class="small">
          This controls the emails you receive when an SMS is left unread in
          your Inbox.
        </div>
      </BBFormItem>
      <BBFormItem>
        <ApolloButton
          variant="primary"
          :loading="loading"
          @click.stop="saveNotifications"
          >Save</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>
<script>
import { getAccountUser, changeAccountUser } from '@/api';

export default {
  data() {
    return {
      loading: false,
      accountUserId: this.$store.getters.contextAccount.pivot.id,
      subscribe_activity: false,
      subscribe_alert: false,
    };
  },
  created() {
    this.getCurrentMembership();
  },
  methods: {
    getCurrentMembership() {
      this.loading = true;
      getAccountUser(this.accountUserId)
        .then((response) => {
          this.loading = false;
          this.subscribe_activity = response.account_user.subscribe_activity;
          this.subscribe_alert = response.account_user.subscribe_alert;
        })
        .catch(() => {
          this.loading = false;
          this.$message({
            type: 'error',
            message:
              'Something wrong happened while fetching the details of this membership...',
          });
        });
    },
    saveNotifications() {
      const accountUser = {
        id: this.accountUserId,
        subscribe_alert: this.subscribe_alert,
        subscribe_activity: this.subscribe_activity,
      };

      this.loading = true;

      changeAccountUser(accountUser)
        .then(() => {
          this.loading = false;
          this.$message({ type: 'success', message: 'Preferences updated!' });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
