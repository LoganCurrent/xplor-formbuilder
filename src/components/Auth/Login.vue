<template>
  <div class="login">
    <!--    <img src="/static/xplor-logo.svg"/>-->
    <div class="card">
      <div class="card-body">
        <h1>Sign In</h1>
        <form @submit.prevent="login">
          <div class="alert alert-danger" v-if="error">
            {{ error }}
          </div>
          <div class="form-group xpl-input">
            <input
              type="email"
              id="email"
              name="email"
              placeholder="Email Address"
              v-model.trim="credentials.email"
              class="form-control"
              autocomplete="username"
              required
            />
          </div>
          <div class="form-group xpl-input">
            <input
              type="password"
              id="password"
              name="password"
              placeholder="Password"
              v-model="credentials.password"
              class="form-control"
              autocomplete="current-password"
              required
            />
          </div>
          <div class="form-group">
            <button
              type="submit"
              ref="submit"
              class="xpl-button xpl-button--primary"
              :disabled="
                !credentials.email || !credentials.password || submitting
              "
            >
              <BBLoader v-if="submitting" width="16px" height="16px" />
              <span v-else>Sign In</span>
            </button>
          </div>
          <router-link to="/forgot-password" class="small float-left"
            >Forgot Password</router-link
          >
          <router-link to="/signup" class="small float-right" v-if="false"
            >Create Account</router-link
          >
        </form>
        <BBLoader width="16px" height="16px" class="watermark" />
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import { getErrorMessage } from '@/utils/message-parser';
import { buildAccountScopedHref } from '@/utils/router';

export default {
  data() {
    return {
      credentials: {
        email: '',
        password: '',
      },
      error: '',
      submitting: false,
    };
  },
  methods: {
    async login() {
      this.submitting = true;
      try {
        const response = await api.loginUser(this.credentials);
        localStorage.setItem('access_token', response.access_token);
        localStorage.setItem('refresh_token', response.refresh_token);
        this.$message({ type: 'success', message: 'Welcome back!' });
        await this.$store.dispatch('refreshUser');

        // canonical domain
        if (this.$store.getters.toCanonicalUrl) {
          window.toCanonicalHost(this.$store.getters.brandHost);
          return;
        }

        this.$nextTick(() => {
          window.location.href = buildAccountScopedHref('/dashboard');
        });
      } catch (err) {
        this.submitting = false;
        this.$message({
          type: 'error',
          message: 'We were unable to sign you in. Please try again',
        });
        this.error = getErrorMessage(err);
      }
    },
  },
};
</script>
<style lang="scss" scoped>
form {
  display: block;
}

.login {
  background: var(--xpl-color-background-lm);
  background-size: 100% 80%;
  background-repeat: no-repeat;
  background-position: bottom center;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  padding-bottom: 4rem;
}

.login img {
  width: 8rem;
  margin-bottom: 1rem;
}

.login .card {
  max-width: 21.875rem;
  border: solid 1px rgb(217, 231, 240);
  flex-shrink: 0;
  flex-grow: 0;
}

.login .card .card-body {
  padding: 1.4rem 1.75rem;
}

h1 {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.4;
  color: rgb(46, 68, 87);
  margin-bottom: 1rem;
}

.small {
  color: rgb(46, 68, 87);
}

.watermark {
  color: white;
  font-size: 1px;
}
</style>
