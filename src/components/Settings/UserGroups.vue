<template>
  <div @click="closeAllOptions">
    <div class="heading">
      <h2>User Groups</h2>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click.stop="new_group = !new_group"
      >
        Create a New User Group
      </button>
      <NewUserGroupModal
        v-if="new_group || editableGroup"
        :editableGroup="editableGroup"
      />
    </div>

    <div class="card" v-for="group in groups" :key="group.id">
      <div class="card-body">
        <div class="team">
          <div>
            {{ group.name }}
            <span class="sync-badge" v-if="$store.getters.isHQ"
              >{{ group.synced_child_accounts }} Accounts Synced</span
            >
            <span
              class="hq-badge"
              v-if="!$store.getters.isHQ && group.is_created_by_hq"
              >HQ</span
            >
          </div>

          <div class="options">
            <div class="dropdown">
              <button
                class="xpl-button xpl-button--secondary"
                @click.stop="toggleOptions(group, $event)"
                v-if="hasDropdownOptions(group)"
              >
                Options
              </button>
              <div
                :class="[
                  'dropdown-menu',
                  group.options ? 'show' : '',
                  !hasDropdownOptions(group) ? 'no-border' : '',
                ]"
              >
                <a
                  href="#"
                  class="dropdown-item"
                  @click.stop="editableGroup = group"
                  v-if="canEditGroup(group)"
                  >Rename</a
                >
                <a
                  href="#"
                  v-if="$store.getters.isHQ"
                  class="dropdown-item"
                  data-test="sync-user-group-to-all-child-accounts"
                  @click.prevent.stop="syncUserGroupToAllChildAccounts(group)"
                >
                  Sync User Group to All Child Accounts
                </a>
                <a
                  href="#"
                  class="dropdown-item text-danger"
                  v-if="canArchiveGroup(group)"
                  @click.prevent.stop="confirmArchive(group)"
                  >Archive</a
                >
              </div>
            </div>
            <button
              class="xpl-button xpl-button--secondary"
              @click.stop="addToGroup = group"
            >
              Add to Group
            </button>
          </div>
        </div>

        <div class="datatable" v-if="group?.users?.length">
          <table class="table bb-datatable">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Permissions</th>
                <th>Groups</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in group.users" :key="user.id">
                <td>{{ user.first_name }} {{ user.last_name }}</td>
                <td>{{ user.email }}</td>
                <td class="text-capitalize">{{ user.permission }}</td>
                <td>
                  <div v-for="(g, index) in user.groups" :key="`${g}-${index}`">
                    {{ g }}
                  </div>
                </td>
                <td>
                  <a
                    href="#"
                    class="text-danger"
                    @click.stop="removeFromGroup(user.id, group.id)"
                    >Remove from Group</a
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <AddUserGroupModal
      v-if="addToGroup"
      :addToGroup="addToGroup"
      :team="team"
    />
    <ArchiveUserGroupModal v-if="groupToArchive" :group="groupToArchive" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import NewUserGroupModal from './NewUserGroupModal.vue';
import AddUserGroupModal from './AddUserGroupModal.vue';
import ArchiveUserGroupModal from './ArchiveUserGroupModal.vue';

export default {
  components: {
    NewUserGroupModal,
    AddUserGroupModal,
    ArchiveUserGroupModal,
  },
  data() {
    return {
      new_group: false,
      groups: [],
      editableGroup: null,
      addToGroup: null,
      groupToArchive: null,
      team: [],
    };
  },
  mounted() {
    EventBus.$on('user_group.close', () => {
      this.new_group = false;
      this.editableGroup = null;
      this.fetchUserGroups();
    });

    EventBus.$on('add_user_group.close', () => {
      this.addToGroup = null;
      this.fetchUserGroups();
    });

    EventBus.$on('archive_user_group.close', () => {
      this.groupToArchive = null;
      this.fetchUserGroups();
    });

    // Add document-level click handler to close dropdowns
    document.addEventListener('click', this.closeAllOptions);
  },
  created() {
    this.fetchUserGroups();
    this.fetchTeamMembers();
  },
  beforeUnmount() {
    EventBus.$off('user_group.close');
    EventBus.$off('add_user_group.close');
    EventBus.$off('archive_user_group.close');

    // Remove document-level event listener
    document.removeEventListener('click', this.closeAllOptions);
  },
  methods: {
    hasDropdownOptions(group) {
      return this.canEditGroup(group) || this.canArchiveGroup(group);
    },
    canEditGroup(group) {
      // Child accounts cannot rename HQ user groups
      if (!this.$store.getters.isHQ && group.is_created_by_hq) {
        return false;
      }

      return true;
    },
    // Child accounts cannot archive HQ user groups
    canArchiveGroup(group) {
      const { isHQ } = this.$store.getters;
      if (isHQ) {
        return true;
      }
      return !group.is_created_by_hq;
    },
    confirmArchive(group) {
      const isHQ = this.$store.getters.isHQ;
      if (isHQ) {
        this.groupToArchive = group;
        this.groups = this.groups.map((g) =>
          g.id === group.id ? { ...g, options: false } : g
        );
      } else {
        // Directly archive without modal for non-HQ accounts
        api
          .archiveUserGroup(group.id)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.fetchUserGroups();
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
        this.groups = this.groups.map((g) =>
          g.id === group.id ? { ...g, options: false } : g
        );
      }
    },

    syncUserGroupToAllChildAccounts(group) {
      api
        .syncUserGroupToChildAccounts(group.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchUserGroups();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.groups = this.groups.map((g) =>
            g.id === group.id ? { ...g, options: false } : g
          );
        });
    },

    removeFromGroup(userId, groupId) {
      // eslint-disable-next-line
      if (
        !confirm('Are you sure you want to remove this user from this group?')
      ) {
        return;
      }

      const payload = {
        user_id: userId,
        user_group_id: groupId,
      };

      api
        .removeFromGroup(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchUserGroups();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchUserGroups() {
      api.getUserGroups().then((response) => {
        this.groups = response.user_groups;
      });
    },
    toggleOptions(group, event) {
      // Close all other dropdowns and toggle current
      this.groups = this.groups.map((g) => {
        if (g.id === group.id) {
          return { ...g, options: !group.options };
        }
        if (g.options) {
          return { ...g, options: false };
        }
        return g;
      });

      // Stop propagation to prevent immediate closing
      if (event) {
        event.stopPropagation();
      }
    },
    closeAllOptions() {
      this.groups = this.groups.map((g) =>
        g.options ? { ...g, options: false } : g
      );
    },
    fetchTeamMembers() {
      api.getTeamMembers().then((response) => {
        for (const key in response.members) {
          this.team.push({
            id: response.members[key].id,
            email: response.members[key].email,
            first_name: response.members[key].first_name,
            last_name: response.members[key].last_name,
          });
        }
      });
    },
  },
};
</script>
<style lang="scss" scoped>
.table thead th {
  border: none;
}

.datatable .bb-datatable tbody tr td:first-child {
  width: auto;
  max-width: none;
}

.sync-badge {
  background-color: #e3e6ea;
  padding: 0.125rem 0.75rem;
  border-radius: 14px;
  font-size: 0.875rem;
  font-weight: 400;
  margin-left: 14px;
}

.xpl-button {
  margin-right: 16px;
}

.xpl-button:last-child {
  margin-right: 0;
}

.hq-badge {
  margin-left: 10px;
  background-color: #e3e6ea;
  padding: 0px 8px;
  border-radius: 10px;
  font-weight: 600;
  margin-right: 10px;
}

.datatable .bb-datatable tbody tr td:last-child {
  width: auto;
  max-width: none;
  text-align: right;
}

.heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.875rem;
}

.card + .card {
  margin-top: 0.75rem;
}

.card .team {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 1rem;
  font-weight: 700;
  color: #00152a;
  margin-bottom: 1.5rem;
}

.card .team .options {
  display: flex;
  justify-content: flex-end;
  align-items: center;
}

.card .team .options .btn:first-child {
  margin-right: 0.5rem;
}

.datatable {
  margin-bottom: 0;
}

.no-border {
  border: none !important;
}
</style>
