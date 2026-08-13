<template>
  <div>
    <NewUserModal v-if="newUserModal" />
    <div class="bb-row">
      <div class="bb-col" style="width: 50%">
        <div class="display-small">Team Members</div>
      </div>
      <div style="width: 50%" class="text-right bb-col">
        <ApolloButton variant="primary" @click="newUserModal = true"
          >Add a new Team Member</ApolloButton
        >
      </div>
    </div>
    <BbCard class="bb-card" v-loading="loading">
      <BrandbotTable :data="members">
        <BrandbotTableColumn label="Name">
          <template #default="scope">
            <div class="name">
              {{ scope.row.first_name }} {{ scope.row.last_name }}
            </div>
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn
          prop="email"
          label="Email"
          class-name="text-bold"
        />
        <BrandbotTableColumn prop="permission" label="Permissions">
          <template #default="scope">
            <span class="text-capitalize" v-if="!scope.row.change">{{
              getPermissionText(scope.row)
            }}</span>
            <span v-if="scope.row.change">
              <ApolloSelect
                v-model="scope.row.pivot.permission"
                placeholder="Permission"
                style="width: 100%"
                @change="($event) => changePermission($event, scope.row)"
                :choices="permissionChoices"
              />
            </span>
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn label="Status">
          <template #default="scope">
            <div :class="['status', scope.row.pivot.confirmed ? 'active' : '']">
              <span v-if="scope.row.pivot.confirmed">Active</span>
              <span v-if="!scope.row.pivot.confirmed">Invitation Sent</span>
            </div>
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn align="right">
          <template #default="scope">
            <ApolloPopover
              position="top-left"
              display="arrow"
              v-if="$store.state.user?.id !== scope.row.id"
            >
              <template #trigger>
                <span>
                  <ApolloButton
                    variant="secondary"
                    size="sm"
                    data-testid="options-button"
                  >
                    Options
                  </ApolloButton>
                </span>
              </template>
              <div class="bb-button-dropdown-content">
                <ApolloDropdownOption
                  :onClick="() => handleCommand('resend', scope.row)"
                  v-if="!scope.row.pivot.confirmed"
                  >Resend Invitation</ApolloDropdownOption
                >
                <ApolloDropdownOption
                  disabled
                  v-if="
                    $store.getters.contextAccount?.pivot?.permission ===
                      'admin' && getPermissionText(scope.row) === 'super admin'
                  "
                  >Change Permissions</ApolloDropdownOption
                >
                <ApolloDropdownOption
                  :onClick="() => handleCommand('change', scope.row)"
                  v-if="
                    $store.getters.contextAccount?.pivot?.permission ===
                      'admin' && getPermissionText(scope.row) !== 'super admin'
                  "
                  >Change Permissions</ApolloDropdownOption
                >
                <ApolloDropdownOption
                  :onClick="() => handleCommand('remove', scope.row)"
                  ><span class="text-danger"
                    >Remove from Team</span
                  ></ApolloDropdownOption
                >
              </div>
            </ApolloPopover>
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>
    </BbCard>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import NewUserModal from './NewUserModal.vue';

export default {
  components: {
    NewUserModal,
  },
  data() {
    return {
      loading: false,
      newUserModal: false,
      members: [],
      email: '',
      first_name: '',
      last_name: '',
      permission: null,
      permissionChoices: [
        { label: 'Creator', value: 'creator' },
        { label: 'Manager', value: 'manager' },
        { label: 'Admin', value: 'admin' },
      ],
    };
  },
  mounted() {
    EventBus.$on('newUserModal.close', () => {
      this.newUserModal = false;
      this.fetchTeamMembers();
    });
  },
  created() {
    this.fetchTeamMembers();
  },
  beforeUnmount() {
    EventBus.$off('newUserModal.close');
  },
  methods: {
    fetchTeamMembers() {
      this.loading = true;
      api
        .getTeamMembers()
        .then((response) => {
          this.members = response?.members ?? [];
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    handleCommand(command, member) {
      if (command === 'remove') {
        this.removeMember(member);
      }

      if (command === 'change') {
        this.members = this.members.map((m) =>
          m.id === member.id ? { ...m, change: true } : m
        );
      }

      if (command === 'resend') {
        this.sendAgain(member);
      }
    },
    changePermission(permission, member) {
      const payload = {
        id: member.pivot.id,
        permission,
      };
      api
        .changeAccountUser(payload)
        .then(() => {
          this.members = this.members.map((m) =>
            m.id === member.id
              ? {
                  ...m,
                  change: false,
                  pivot: { ...m.pivot, permission },
                }
              : m
          );
          this.$message({ type: 'success', message: 'Permission changed.' });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    removeMember(member) {
      this.$confirm('Are you sure you want to remove this user from your team?')
        .then(() => {
          this.loading = true;
          api
            .removeAccountUser(member.pivot.id)
            .then(() => {
              this.loading = false;
              this.$message({
                type: 'success',
                message: 'Team member removed.',
              });
              this.fetchTeamMembers();
            })
            .catch((err) => {
              this.loading = false;
              this.$message({ type: 'error', message: err });
            });
        })
        .catch(() => {});
    },
    sendAgain(member) {
      const payload = {
        account_user_id: member.pivot.id,
      };

      this.$confirm('Are you sure you want to re-send this invitation?')
        .then(() => {
          this.loading = true;
          api
            .reinviteAccountUser(payload)
            .then((response) => {
              this.loading = false;
              this.$message({ type: 'success', message: response });
            })
            .catch((err) => {
              this.loading = false;
              this.$message({ type: 'error', message: err });
            });
        })
        .catch(() => {});
    },
    getPermissionText(row) {
      if (!row?.pivot) return '';
      if (row.is_super_user && row.pivot.permission === 'admin') {
        return 'super admin';
      }
      return row.pivot.permission;
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  margin-top: 1rem;
}

.name {
  font-weight: 700;
  color: rgb(46, 68, 87);
}

.status {
  font-weight: 700;
  color: rgb(118, 130, 141);
}

.status.active {
  font-weight: 700;
  color: rgb(116, 221, 144);
}

.permission {
  font-size: 1rem;
  font-weight: 700;
  color: rgb(46, 68, 87);
  width: 10rem;
  text-align: left;
}

.member .dropdown-menu-right {
  left: auto;
}

.member .right-side .buttons {
  width: 15rem;
  text-align: right;
}

.permission-item--disabled {
  color: var(--xpl-color-text-secondary-lm);
  background-color: var(--xpl-color-action-disabled-lm);

  &:hover {
    color: var(--xpl-color-text-secondary-lm);
    background-color: var(--xpl-color-action-disabled-lm);
    cursor: auto;
  }
}

::v-deep .xpl-popover__content {
  padding: 0.5rem 0;
}

::v-deep .bb-table .cell {
  overflow: visible;
}
</style>
