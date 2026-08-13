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
              <BBFormItem>
                <ApolloButton
                  variant="primary"
                  v-loading="loading"
                  @click="inviteMember"
                  :disabled="!email || !first_name || !last_name || !permission"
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
      permissionChoices: [
        { label: 'Creator', value: 'creator' },
        { label: 'Manager', value: 'manager' },
        { label: 'Admin', value: 'admin' },
      ],
    };
  },
  methods: {
    closeModal() {
      EventBus.$emit('newUserModal.close');
    },
    async inviteMember() {
      const payload = {
        first_name: this.first_name,
        last_name: this.last_name,
        email: this.email,
        permission: this.permission.toLowerCase(),
      };

      this.loading = true;

      try {
        await addAccountUser(payload);
        this.loading = false;
        this.$message({ type: 'success', message: 'Team member invited!' });
        this.closeModal();
      } catch (err) {
        this.loading = false;
        this.$message({ type: 'error', message: err });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.modal .modal-content .modal-body {
  max-height: none;
}
</style>
