<template>
  <div>
    <BbCard class="bb-card" v-if="!locations">
      <h1 class="text-center">Connect to your MarianaTek Account</h1>
      <BBForm @submit.prevent>
        <BBFormItem>
          <label>MarianaTek Site Name</label>
          <ApolloInput
            v-model.trim="site"
            placeholder="MarianaTek Site Name"
            post=".marianatek.com"
          />
        </BBFormItem>
        <BBFormItem>
          <label>MarianaTek Username</label>
          <ApolloInput v-model="username" placeholder="MarianaTek Username" />
        </BBFormItem>
        <BBFormItem>
          <label>MarianaTek Password</label>
          <ApolloInput
            type="password"
            v-model="password"
            placeholder="MarianaTek Password"
          />
        </BBFormItem>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click.stop="loginMarianaTek"
            :loading="loading"
            :disabled="!site || !username || !password"
            >Connect</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
    <MarianaTekLocations :locations="locations" v-if="locations" />
  </div>
</template>
<script>
import axios from 'axios';
import { saveMTToken } from '@/api';
import MarianaTekLocations from './MarianaTekLocations.vue';
import { getAuthHeader } from '@/auth/authHeader';

export default {
  props: ['accountId'],
  components: {
    MarianaTekLocations,
  },
  data() {
    return {
      loading: false,
      site: null,
      username: null,
      password: null,
      access_token: null,
      locations: null,
    };
  },
  methods: {
    loginMarianaTek() {
      this.loading = true;

      const formUrlEncoded = (x) =>
        Object.keys(x).reduce(
          (p, c) => `${p}&${c}=${encodeURIComponent(x[c])}`,
          ''
        );
      const headers = {
        'Content-Type': 'application/x-www-form-urlencoded',
      };
      const url = `https://${this.site.trim().toLowerCase()}.marianatek.com/o/token/`;
      const payload = formUrlEncoded({
        grant_type: 'password',
        username: this.username,
        password: this.password,
      });

      axios
        .post(url, payload, headers)
        .then((response) => {
          this.loading = false;
          this.saveToken(response.data);
        })
        .catch((err) => {
          this.loading = false;
          if (
            err.response &&
            err.response.data &&
            err.response.data.error_description
          ) {
            this.$message({
              type: 'error',
              message: err.response.data.error_description,
            });
          } else {
            this.$message({
              type: 'error',
              message: 'Your MarianaTek credentials are invalid.',
            });
          }
        });
    },
    saveToken(r) {
      this.access_token = r.access_token;
      const payload = {
        site: this.site,
        access_token: r.access_token,
        refresh_token: r.refresh_token,
        scope: r.scope,
      };
      saveMTToken(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.getLocations();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    getLocations() {
      const url = `https://${this.site.trim().toLowerCase()}.marianatek.com/api/locations?page_size=100`;
      const headers = getAuthHeader(this.access_token);

      axios
        .get(url, headers)
        .then((response) => {
          this.locations = response.data;
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message:
              'We had an issue fetching your locations. Please reach out to support to continue your onboarding.',
          });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  min-width: 500px;
  border: none;
}

.bb-card h1 {
  font-size: 1.75rem;
  color: #00152a;
  margin-bottom: 2.5rem;
}
</style>
