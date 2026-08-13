<template>
  <div>
    <BbCard class="connect bb-card" v-if="!show_locations">
      <h1 class="text-center">Connect to your Zingfit Account</h1>
      <BBForm @submit.prevent>
        <BBFormItem>
          <label>Client ID</label>
          <ApolloInput v-model="client_id" placeholder="Client ID" />
        </BBFormItem>
        <BBFormItem>
          <label>Client Secret</label>
          <ApolloInput
            v-model.trim="client_secret"
            placeholder="Client Secret"
          />
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            data-testid="connect-zingfit-button"
            variant="primary"
            @click.stop="loginZingfit"
            :loading="loading"
            :disabled="!client_id || !client_secret"
            >Connect</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
    <BbCard class="bb-card" v-if="show_locations">
      <h1 class="text-center">Available Locations</h1>
      <BBForm @submit.prevent>
        <BBFormItem>
          <BrandbotTable :data="locations">
            <BrandbotTableColumn prop="id" label="ID" />
            <BrandbotTableColumn prop="name" label="Name" />
            <BrandbotTableColumn align="right" label="Link to Account">
              <template #default="scope">
                <ApolloToggle
                  v-model="scope.row.connect"
                  active-text="Link to Account"
                />
              </template>
            </BrandbotTableColumn>
          </BrandbotTable>
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            data-testid="link-locations-button"
            variant="primary"
            @click.stop="saveLocations"
            :loading="loading"
            :disabled="!selectedLocations.length"
            >Link Locations</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import { saveZFCredentials, linkZFLocations } from '@/api';

export default {
  data() {
    return {
      loading: false,
      client_id: '',
      client_secret: '',
      region_id: null,
      access_token: null,
      locations: [],
      show_locations: false,
    };
  },
  computed: {
    selectedLocations() {
      return this.locations.filter((l) => l.connect);
    },
  },
  methods: {
    saveLocations() {
      this.loading = true;
      const payload = {
        sites: this.selectedLocations.map((l) => l.id),
      };

      linkZFLocations(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          EventBus.$emit('signup.vendor.done', 'zingfit');
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    loginZingfit() {
      this.loading = true;
      const payload = {
        client_id: this.client_id,
        client_secret: this.client_secret,
      };
      saveZFCredentials(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          this.show_locations = true;
          this.locations = response.sites;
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
.bb-card.connect {
  max-width: 500px;
  width: 500px;
  min-width: 500px;
}

.bb-card {
  max-width: 750px;
  width: 750px;
  min-width: 750px;
  border: none;
}

.bb-table-container {
  max-height: 500px;
  overflow-y: scroll;
}

.bb-card h1 {
  font-size: 1.75rem;
  color: #00152a;
  margin-bottom: 2.5rem;
}
</style>
