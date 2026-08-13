<template>
  <transition name="fade">
    <div class="modal show" style="display: block" @click="closeModal">
      <div class="modal-dialog" @click.stop>
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Add New Team Member
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <BBForm>
              <BBFormItem>
                <label>Email</label>
                <ApolloInput type="email" v-model="email" placeholder="Email" />
              </BBFormItem>
              <BBFormItem>
                <label>First Name</label>
                <ApolloInput v-model="first_name" placeholder="First" />
              </BBFormItem>
              <BBFormItem>
                <label>Last Name</label>
                <ApolloInput v-model="last_name" placeholder="Last" />
              </BBFormItem>
              <BBFormItem>
                <label>Permissions</label>
                <ApolloSelect
                  v-model="permission"
                  placeholder="Permission"
                  style="width: 100%"
                  :choices="permissionChoices"
                />
              </BBFormItem>
              <BBFormItem v-if="permission === 'super_admin'">
                <label class="super-admin-note">
                  Are you sure you want to give this user Super Admin access?
                  This will give the user access to all of our customers.
                </label>
                <ApolloCheckbox
                  v-model="check_super_admin_agreement"
                  label="Yes, make the user a Super Admin"
                ></ApolloCheckbox>
              </BBFormItem>
              <BBFormItem>
                <ApolloButton
                  variant="primary"
                  v-loading="loading"
                  @click="inviteMember"
                  :disabled="
                    !email ||
                    !first_name ||
                    !last_name ||
                    !permission ||
                    (permission === 'super_admin' &&
                      !check_super_admin_agreement)
                  "
                  >Invite</ApolloButton
                >
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import { addAccountUser } from '@/api';

export default {
  data() {
    return {
      loading: false,
      email: null,
      first_name: null,
      last_name: null,
      permission: null,
      check_super_admin_agreement: false,
    };
  },
  computed: {
    permissionChoices() {
      const choices = [
        { label: 'Creator', value: 'creator' },
        { label: 'Manager', value: 'manager' },
        { label: 'Admin', value: 'admin' },
      ];
      if (this.$store.state.user.is_super) {
        choices.push({ label: 'Super Admin', value: 'super_admin' });
      }
      return choices;
    },
  },
  methods: {
    closeModal() {
      EventBus.$emit('newUserModal.close');
    },
    inviteMember() {
      const OPTION_TO_PERMISSION_MAP = {
        admin: 'admin',
        manager: 'manager',
        creator: 'creator',
        super_admin: 'admin',
      };
      const payload = {
        first_name: this.first_name,
        last_name: this.last_name,
        email: this.email,
        permission: OPTION_TO_PERMISSION_MAP[this.permission.toLowerCase()],
      };

      payload.is_super_user = this.permission.toLowerCase() === 'super_admin';

      this.loading = true;

      addAccountUser(payload)
        .then(() => {
          this.loading = false;
          this.$message({ type: 'success', message: 'Team member invited!' });
          this.closeModal();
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
.modal .modal-content .modal-body {
  max-height: none;
}

.super-admin-note {
  font-weight: 300;
  color: var(--xpl-color-gray-600);
}
</style>
