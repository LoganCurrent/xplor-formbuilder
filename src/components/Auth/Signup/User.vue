<template>
  <BbCard class="bb-card">
    <h1>Create your personal account</h1>
    <BBForm @submit.prevent>
      <div class="bb-row">
        <div class="bb-col" style="width: 45.83%">
          <BBFormItem>
            <label for="first_name">First Name</label>
            <ApolloInput
              id="first_name"
              placeholder="First Name"
              v-model="user.first_name"
              @change="($event) => validateField($event, 'first_name')"
              :error="fieldErrors.first_name"
            />
          </BBFormItem>
        </div>
        <div class="bb-col" style="width: 50%; margin-left: 4.17%">
          <BBFormItem>
            <label for="last_name">Last Name</label>
            <ApolloInput
              id="last_name"
              placeholder="Last Name"
              v-model="user.last_name"
              @change="($event) => validateField($event, 'last_name')"
              :error="fieldErrors.last_name"
            />
          </BBFormItem>
        </div>
      </div>
      <BBFormItem>
        <label for="email">Email Address</label>
        <ApolloInput
          id="email"
          placeholder="Email Address"
          v-model.trim="user.email"
          :disabled="pikeToken ? true : false"
          @change="($event) => validateField($event, 'email')"
          :error="fieldErrors.email"
        />
      </BBFormItem>
      <BBFormItem>
        <label for="password">Password</label>
        <ApolloInput
          id="password"
          type="password"
          placeholder="Password"
          v-model="user.password"
          @input="($event) => validateField($event, 'password')"
          :error="fieldErrors.password"
        />

        <div
          v-for="requirement in userRules.password"
          :key="requirement.message"
          class="small muted password-requirements"
        >
          {{ requirement.message }}
          <ApolloIcon
            icon="check-circle"
            v-if="requirement.validator(user.password)"
          />
        </div>
      </BBFormItem>
      <BBFormItem v-if="!pikeToken">
        <label for="password_confirmation">Confirm Password</label>
        <ApolloInput
          id="password_confirmation"
          type="password"
          placeholder="Password Confirmation"
          v-model="user.password_confirmation"
          @input="($event) => validateField($event, 'password_confirmation')"
          :error="fieldErrors.password_confirmation"
        />
      </BBFormItem>
      <p class="small">
        By clicking Continue I agree to the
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
        >.
      </p>
      <BBFormItem style="text-align: center; margin-top: 1.5rem">
        <ApolloButton
          variant="primary"
          @click.stop="signup"
          :loading="loading"
          :disabled="!allFieldsValid"
          >Continue</ApolloButton
        >
      </BBFormItem>
      <div class="link" v-if="!pikeToken">
        Already have an account? <a href="/login">Login</a>.
      </div>
    </BBForm>
  </BbCard>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['pikeToken'],
  data() {
    return {
      loading: false,
      fieldErrors: {
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        password_confirmation: '',
      },
      userRules: {
        first_name: [
          {
            message: 'First name must be at least 2 characters',
            validator: (value) => {
              return value && value.length >= 2;
            },
          },
        ],
        last_name: [
          {
            message: 'Last name must be at least 2 characters',
            validator: (value) => {
              return value && value.length >= 2;
            },
          },
        ],
        email: [
          {
            message: 'A valid email is required',
            validator: (value) => {
              if (this.pikeToken) {
                return true;
              }

              const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
              return value && emailRegex.test(value.trim());
            },
          },
        ],
        password: [
          {
            message: 'Password must be at least 10 characters',
            validator: (value) => {
              return value && value.length >= 10;
            },
          },
          {
            message: 'Password must contain at least one lowercase letter',
            validator: (value) => {
              return value && value.match(/[a-z]/);
            },
          },
          {
            message: 'Password must contain at least one uppercase letter',
            validator: (value) => {
              return value && value.match(/[A-Z]/);
            },
          },
          {
            message: 'Password must contain at least one digit',
            validator: (value) => {
              return value && value.match(/[0-9]/);
            },
          },
          {
            message: 'Password must contain a special character ex. @$!%*#?&',
            validator: (value) => {
              return value && value.match(/[@$!%*#?&]/);
            },
          },
        ],
        password_confirmation: [
          {
            message: 'Passwords do not match',
            validator: (value) => {
              return this.pikeToken || value === this.user.password;
            },
          },
        ],
      },
      user: {
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        password_confirmation: '',
      },
      error_message: '',
    };
  },
  created() {
    const user = this.$store.state.user;
    for (const key in this.user) {
      if (user[key]) {
        this.user = { ...this.user, [key]: user[key] };
      }
    }
  },
  computed: {
    allFieldsValid() {
      for (const key in this.userRules) {
        const rules = this.userRules[key];
        const value = this.user[key];
        const hasError = rules.some((rule) => !rule.validator(value));
        if (hasError) {
          return false;
        }
      }
      return true;
    },
  },
  methods: {
    validateField(value, field) {
      const rules = this.userRules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    signup() {
      this.loading = true;
      if (this.pikeToken) {
        const payload = {
          first_name: this.user.first_name,
          last_name: this.user.last_name,
          new_password: this.user.password,
          new_password_confirmation: this.user.password,
        };
        api
          .updateUser(payload, this.$store.state.user.id)
          .then(() => {
            this.loading = false;
            EventBus.$emit('signup.user.done');
          })
          .catch((err) => {
            this.loading = false;
            this.$message({
              type: 'error',
              message: err,
            });
          });
      } else {
        api
          .signup(this.user)
          .then((response) => {
            this.loading = false;
            EventBus.$emit('signup.user.done', response.user, response.tokens);
          })
          .catch((err) => {
            this.loading = false;
            this.$message({
              type: 'error',
              message: err,
            });
          });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  max-width: 500px;
  width: 500px;
  min-width: 500px;
  border: none;
}

.bb-card h1 {
  font-size: 1.75rem;
  color: #00152a;
  margin-bottom: 2.5rem;
}

.link {
  text-align: center;
  font-size: 0.75rem;
  margin-top: 0.875rem;
}

.link a {
  color: var(--xpl-color-secondary-lm);
}

.password-requirements {
  line-height: 10px;
  padding-top: 10px;
  display: flex;
  align-items: center;
  gap: 0.5rem;

  ::v-deep xpl-icon {
    color: var(--xpl-color-green-600);
  }
}
</style>
