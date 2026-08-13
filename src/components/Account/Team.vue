<template>
  <div>
    <div class="nav-subheader">
      <div>Account - <small>Settings</small></div>
    </div>
    <div class="container" v-loading="loading">
      <table class="table">
        <thead class="thead-default">
          <tr>
            <th></th>
            <th>First Name</th>
            <th>Last Name</th>
            <th>Email</th>
            <th class="text-right">Status</th>
            <th class="text-right">Account Level</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="member in members" :key="member.id">
            <td>
              <button
                type="button"
                class="btn btn-sm btn-danger"
                @click.stop="removeMember(member.pivot.id)"
                v-if="canEdit(member.id)"
              >
                <ApolloIcon icon="trash" />
              </button>
            </td>
            <td>{{ member.first_name }}</td>
            <td>{{ member.last_name }}</td>
            <td>{{ member.email }}</td>
            <td class="text-right">
              <ApolloIcon
                icon="check-circle"
                class="text-success"
                v-if="member.pivot.confirmed"
              />
              <ApolloIcon
                icon="circle-xmark"
                class="text-danger"
                v-if="!member.pivot.confirmed"
              />
            </td>
            <td class="text-right text-capitalize">
              {{ getPermissionText(member) }}
            </td>
            <td class="text-right">
              <a
                href="#"
                class="btn btn-sm btn-link"
                @click.stop="openMemberModal(member.pivot.id)"
                v-if="canEdit(member.id)"
              >
                Change Permissions
              </a>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td colspan="6">
              <a
                href="#invite-member"
                class="btn btn-primary"
                @click="show_invite = !show_invite"
                v-if="canInvite()"
                >Invite Team Members</a
              >
            </td>
          </tr>
        </tfoot>
      </table>
      <transition name="fade">
        <InviteMember v-if="show_invite" />
      </transition>
    </div>
    <Member v-if="edit_member" :account-user-id="pendingAccountUserId" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import Member from './Member.vue';
import InviteMember from './InviteMember.vue';

export default {
  components: {
    Member,
    InviteMember,
  },
  data() {
    return {
      show_invite: false,
      edit_member: false,
      pendingAccountUserId: null,
      members: [],
      loading: false,
    };
  },
  mounted() {
    this.fetchTeamMembers();
  },
  created() {
    EventBus.$on('team.permissions.modal.close', () => {
      this.edit_member = false;
      this.pendingAccountUserId = null;
    });

    EventBus.$on('team.permissions.change', () => {
      this.fetchTeamMembers();
    });

    EventBus.$on('team.invite', () => {
      this.fetchTeamMembers();
    });
  },
  methods: {
    fetchTeamMembers() {
      this.loading = true;
      api
        .getTeamMembers()
        .then((response) => {
          this.members = response.members;
        })
        .finally(() => {
          this.loading = false;
        });
    },
    canInvite() {
      return (
        this.$store.state.user.current_account.pivot.permission !== 'creator'
      );
    },
    canEdit(accountUserId) {
      return this.$store.state.user.id !== accountUserId;
    },
    openMemberModal(accountUserId) {
      this.pendingAccountUserId = accountUserId;
      this.edit_member = true;
    },
    getPermissionText(row) {
      if (row.is_super_user && row.pivot.permission === 'admin') {
        return 'super admin';
      }

      return row.pivot.permission;
    },
    removeMember(accountUserId) {
      if (
        !confirm('Are you sure you want to remove this member from your team?')
      ) {
        // eslint-disable-line no-alert
        return false;
      }

      api
        .removeAccountUser(accountUserId)
        .then(() => {
          this.$message({ type: 'success', message: 'Team member removed.' });
          this.fetchTeamMembers();
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message:
              'Something wrong happened while trying to remove your team member...',
          });
        });

      return true;
    },
  },
};
</script>
