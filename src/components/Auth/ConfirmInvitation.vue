<template>
  <div class="bb-container">
    <main class="bb-main" width="100%">
      <BbCard class="bb-card">
        <div class="display-small">
          Continue setting up your Team Member account
        </div>
        <BBForm @submit.prevent>
          <BBFormItem>
            <label>Password</label>
            <ApolloInput
              type="password"
              v-model="password"
              placeholder="Password"
            />
            <div class="small muted password-requirements">
              Your password must be at least 10 characters in length.
            </div>
            <div class="small muted password-requirements">
              Your password must contain at least one lowercase letter.
            </div>
            <div class="small muted password-requirements">
              Your password must contain at least one uppercase letter.
            </div>
            <div class="small muted password-requirements">
              Your password must contain at least one digit.
            </div>
            <div class="small muted password-requirements">
              Your password must contain a special character ex. @$!%*#?&.
            </div>
          </BBFormItem>
          <BBFormItem>
            <label>Confirm Password</label>
            <ApolloInput
              type="password"
              v-model="confirm_password"
              placeholder="Confirm Password"
            />
          </BBFormItem>
          <BBFormItem>
            <ApolloCheckbox v-model="agree_terms">
              I agree to the
              <a
                href="https://www.brandbot.com/legal/terms-of-service"
                target="_blank"
                >Terms of Services</a
              >
              and
              <a
                href="https://www.brandbot.com/legal/acceptable-use-policy"
                target="_blank"
                >Acceptable Use Policy</a
              >
            </ApolloCheckbox>
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              :disabled="!password || !agree_terms || !confirm_password"
              @click.stop="confirmAccount"
              :loading="loading"
              >Confirm</ApolloButton
            >
          </BBFormItem>
        </BBForm>
      </BbCard>
    </main>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  props: ['uuid'],
  data() {
    return {
      loading: false,
      password: '',
      confirm_password: '',
      agree_terms: false,
    };
  },
  methods: {
    confirmAccount() {
      const payload = {
        uuid: this.uuid,
        password: this.password,
      };

      if (this.password !== this.confirm_password || !this.password.length) {
        this.$message({
          type: 'error',
          message: 'Your passwords do not match.',
        });
        return;
      }

      if (this.agree_terms === false) {
        this.$message({
          type: 'error',
          message: 'You have to agree to the Terms of Services',
        });
        return;
      }

      this.loading = true;

      api
        .confirmInvitation(payload)
        .then(() => {
          this.loading = false;
          this.$message({ type: 'success', message: 'You are now confirmed!' });
          this.$router.push('/login');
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
.bb-main {
  padding-top: 5rem;
}

.bb-card {
  max-width: 60%;
  margin-left: auto;
  margin-right: auto;
}

.password-requirements {
  line-height: 2;
  margin-left: 1rem;
}
</style>
