<template>
  <div>
    <div class="card">
      <div class="card-header card-header-merged card-header-secondary">
        User Profile
      </div>
      <div class="card-body">
        <div class="title">Change Your Name</div>
        <div class="small">
          This is going to be changed in all of your associated accounts.
        </div>
        <form id="userDetailsForm" @submit.prevent>
          <div class="form-group">
            <label>First Name</label>
            <input
              type="text"
              v-model="first_name"
              placeholder="First Name"
              class="form-control"
            />
          </div>
          <div class="form-group">
            <label>Last Name</label>
            <input
              type="text"
              v-model="last_name"
              placeholder="Last Name"
              class="form-control"
            />
          </div>
          <div class="form-group">
            <button
              id="userDetailsSubmitButton"
              type="button"
              class="xpl-button xpl-button--primary"
              @click="editName"
            >
              Save
            </button>
          </div>
        </form>

        <div class="title">Change Your Password</div>
        <div class="small">
          This is going to be changed in all of your associated accounts.
        </div>
        <form id="changePasswordForm" @submit.prevent>
          <div class="form-group">
            <label>New Password</label>
            <input
              type="password"
              v-model="new_password"
              placeholder="New Password"
              class="form-control"
            />
            <div
              class="small muted password-requirements"
              style="line-height: 10px; padding-top: 10px"
            >
              Your password must be at least 10 characters in length.
            </div>
            <div
              class="small muted password-requirements"
              style="line-height: 10px; padding-top: 10px"
            >
              Your password must contain at least one lowercase letter.
            </div>
            <div
              class="small muted password-requirements"
              style="line-height: 10px; padding-top: 10px"
            >
              Your password must contain at least one uppercase letter.
            </div>
            <div
              class="small muted password-requirements"
              style="line-height: 10px; padding-top: 10px"
            >
              Your password must contain at least one digit.
            </div>
            <div
              class="small muted password-requirements"
              style="line-height: 10px; padding-top: 10px"
            >
              Your password must contain a special character ex. @$!%*#?&.
            </div>
          </div>
          <div class="form-group">
            <label>Confirm New Password</label>
            <input
              type="password"
              v-model="confirm_new_password"
              placeholder="Confirm New Password"
              class="form-control"
            />
          </div>
          <div class="form-group">
            <button
              id="passwordSubmitButton"
              type="button"
              class="xpl-button xpl-button--primary"
              @click="editPassword"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
<script>
import { updateUser } from '@/api';

export default {
  data() {
    return {
      first_name: this.$store.state.user.first_name,
      last_name: this.$store.state.user.last_name,
      current_password: '',
      new_password: '',
      confirm_new_password: '',
    };
  },
  methods: {
    async editName(event) {
      if (!this.first_name || !this.last_name) {
        this.$message({
          type: 'error',
          message: 'A first and last name is required.',
        });
        return;
      }

      const target = event.target || event.srcElement;
      target.disabled = true;

      const payload = {
        first_name: this.first_name,
        last_name: this.last_name,
      };

      try {
        const response = await updateUser(payload, this.$store.state.user.id);
        this.$store.dispatch('refreshUser');
        this.$message({ type: 'success', message: response.message });
        target.disabled = false;
      } catch (err) {
        this.$message({ type: 'error', message: err });
        target.disabled = false;
      }
    },
    editPassword(event) {
      if (!this.new_password || !this.confirm_new_password) {
        this.$message({
          type: 'error',
          message: 'Please make sure all fields are filled out correctly.',
        });
        return;
      }

      if (this.new_password !== this.confirm_new_password) {
        this.$message({
          type: 'error',
          message: 'Please make sure your passwords match.',
        });
        return;
      }

      if (this.new_password.length < 6) {
        this.$message({
          type: 'error',
          message: 'Your new password has to be at least 6 characters long.',
        });
        return;
      }

      const target = event.target || event.srcElement;
      target.disabled = true;

      const payload = {
        new_password: this.new_password,
        new_password_confirmation: this.confirm_new_password,
      };

      updateUser(payload, this.$store.state.user.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          target.disabled = false;
        })
        .catch((err) => {
          target.disabled = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.card + .card {
  margin-top: 2rem;
}

.card-body .title {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.43;
  color: rgb(29, 54, 75);
  margin-bottom: 0.25rem;
}

.card-body .small {
  margin-bottom: 1rem;
}

form {
  max-width: 50%;
}

form.notifications label {
  margin-bottom: 0;
}

form.notifications .form-group {
  display: flex;
  align-items: center;
}

.notifications .form-group .icon {
  margin-right: 0.5rem;
}

.card-body form:last-child {
  margin-top: 1.5rem;
}
</style>
