<template>
  <div>
    <div class="display-small">Company Profile</div>
    <BbCard class="bb-card">
      <BBForm @submit.prevent>
        <BBFormItem>
          <label for="name">Account Name</label>
          <ApolloInput
            type="text"
            id="name"
            v-model="account.name"
            placeholder="Account Name"
          />
        </BBFormItem>
        <BBFormItem>
          <label>Account Time Zone</label>
          <ApolloSelect
            v-model="account.timezone"
            filterable
            :choices="timezoneChoices"
            placeholder="Select a Time Zone"
            style="width: 100%"
          />
        </BBFormItem>
        <CustomAlert type="info" show-icon :closable="false">
          All of your scheduled actions and emails will use this time zone for
          scheduling and sending.
        </CustomAlert>
        <BBFormItem>
          <label>Website URL</label>
          <ApolloInput
            type="text"
            v-model="account.website_url"
            placeholder="https://brandbot.com"
          />
        </BBFormItem>
        <BBFormItem>
          <ApolloButton variant="primary" @click="save" :loading="loading"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';
import timezones from '@/data/timezones.json';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

export default {
  props: ['currentAccount'],
  components: {
    ApolloInput,
    ApolloButton,
  },
  data() {
    return {
      timezones,
      loading: false,
    };
  },
  computed: {
    account() {
      return this.currentAccount;
    },
    timezoneChoices() {
      return this.timezones?.map((group) => ({
        groupName: group.group,
        options: group.zones.map((zone) => ({
          label: zone.name,
          value: zone.value,
        })),
      }));
    },
  },
  methods: {
    selectTimezone(selectedOption) {
      this.account.timezone = selectedOption.value;
    },
    save() {
      const payload = {
        name: this.account.name,
        timezone: this.account.timezone,
        website_url: this.account.website_url,
      };

      this.loading = true;

      api
        .updateAccount(this.account.id, payload)
        .then((response) => {
          this.$store.dispatch('refreshUser').then(() => {
            this.$message({ type: 'success', message: response.message });
          });
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  margin-bottom: 2rem;
}
</style>
