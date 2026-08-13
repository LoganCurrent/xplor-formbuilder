<template>
  <transition name="fade">
    <div
      :class="{ modal: true, show: show }"
      :style="show ? 'display: block;' : ''"
    >
      <div class="modal-dialog" role="document">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Change permissions</h5>
            <button
              type="button"
              class="close"
              aria-label="Close"
              @click="closeModal"
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <div
            class="modal-body"
            v-if="account_user.hasOwnProperty('permission')"
          >
            <p>Choose a permission for this member of your team</p>
            <ul class="list-group">
              <li
                :class="{
                  'list-group-item': true,
                  active: account_user.permission === 'creator',
                }"
                @click="account_user.permission = 'creator'"
              >
                Creator
              </li>
              <li
                :class="{
                  'list-group-item': true,
                  active: account_user.permission === 'manager',
                }"
                @click="account_user.permission = 'manager'"
              >
                Manager
              </li>
              <li
                :class="{
                  'list-group-item': true,
                  active: account_user.permission === 'admin',
                }"
                @click="account_user.permission = 'admin'"
              >
                Admin
              </li>
            </ul>
          </div>
          <div
            class="modal-body"
            v-if="!account_user.hasOwnProperty('permission')"
          >
            <p class="text-center">
              <BBLoader width="16px" height="16px" />
            </p>
          </div>
          <div class="modal-footer">
            <button
              type="button"
              class="btn btn-primary"
              @click="changePermissions"
            >
              Save changes
            </button>
            <button type="button" class="btn btn-secondary" @click="closeModal">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: {
    accountUserId: {
      type: [String, Number],
      default: null,
    },
  },
  data() {
    return {
      show: true,
      account_user: {},
    };
  },
  watch: {
    accountUserId: {
      immediate: true,
      handler(id) {
        if (id) {
          this.fetchMember(id);
        }
      },
    },
  },
  methods: {
    closeModal() {
      EventBus.$emit('team.permissions.modal.close');
      this.account_user = {};
    },
    fetchMember(accountUserId) {
      api
        .getAccountUser(accountUserId)
        .then((response) => {
          this.account_user = response.account_user;
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message:
              'Something wrong happened while fetching the details of this membership...',
          });
        });
    },
    changePermissions() {
      api
        .changeAccountUser(this.account_user)
        .then(() => {
          this.$message({ type: 'success', message: 'Permission changed.' });
          EventBus.$emit('team.permissions.modal.close');
          EventBus.$emit('team.permissions.change');
        })
        .catch((err) => {
          this.$message({
            type: 'error',
            message:
              "Something wrong happened while trying to change this member's permissions.",
            err,
          });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.list-group-item {
  cursor: pointer;
}
</style>
