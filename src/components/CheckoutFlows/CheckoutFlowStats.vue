<template>
  <div>
    <div class="stats-detail">
      <a href="#" class="go-back" @click.prevent="closeStat"
        ><ApolloIcon icon="xmark" /> Close</a
      >
    </div>
    <div style="display: flex; width: 100%">
      <form @submit.prevent v-if="contacts">
        <div class="input-group">
          <span class="input-group-addon">
            <ApolloIcon icon="magnifier" :size="16" />
          </span>
          <input
            type="search"
            name="query"
            v-model.trim="query"
            class="form-control"
            placeholder="Search"
          />
        </div>
      </form>
    </div>
    <div class="datatable" v-if="contacts">
      <table class="table bb-datatable">
        <thead>
          <tr>
            <td>Name</td>
            <td class="text-right">Purchase Date</td>
          </tr>
        </thead>
        <tbody>
          <tr v-for="contact in filteredContacts" :key="contact.id">
            <td>
              <router-link :to="'/contacts/' + contact.uuid" target="_blank">
                <span v-if="contact.first_name"
                  >{{ contact.first_name }} {{ contact.last_name }}</span
                >
                <span v-if="!contact.first_name">{{ contact.email }}</span>
              </router-link>
            </td>
            <td class="text-right">
              {{ $filters.humanDateTime(contact.created_at) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['checkoutFlowId'],
  data() {
    return {
      query: '',
      contacts: null,
    };
  },
  created() {
    this.fetchAllTimeContacts();
  },
  computed: {
    filteredContacts() {
      if (this.query.length) {
        return this.contacts.data.filter((c) => {
          c.first_name = !c.first_name ? '' : c.first_name;
          c.last_name = !c.last_name ? '' : c.last_name;

          return (
            c.first_name.toLowerCase().indexOf(this.query.toLowerCase()) > -1 ||
            c.last_name.toLowerCase().indexOf(this.query.toLowerCase()) > -1 ||
            c.email.toLowerCase().indexOf(this.query.toLowerCase()) > -1
          );
        });
      }

      return this.contacts.data;
    },
  },
  methods: {
    closeStat() {
      EventBus.$emit('close_stat');
    },
    fetchAllTimeContacts() {
      api
        .checkoutFlowPurchasesAllTimeContacts(this.checkoutFlowId)
        .then((response) => {
          this.contacts = response.contacts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.stats-detail {
  margin-top: 1.5rem;
  margin-bottom: 3rem;
}
</style>
