<template>
  <transition name="fade">
    <div class="modal show" style="display: block" @click="closeModal">
      <div class="modal-dialog" @click.stop>
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Switch Account
            <ApolloIcon icon="xmark" @click.stop="closeModal" />
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <input
                  v-if="!query_id"
                  type="search"
                  name="query"
                  v-model="query"
                  placeholder="Search..."
                  class="form-control"
                  autocomplete="off"
                  ref="accountInput"
                />
              </div>
              <div class="form-group">
                <input
                  v-if="$store.getters.isStaff"
                  type="search"
                  name="query-id"
                  v-model="query_id"
                  placeholder="Search by id"
                  class="form-control"
                  autocomplete="off"
                />
              </div>
            </form>
            <div class="list-group">
              <template v-if="!query_id">
                <a
                  href="#"
                  @click.stop="switchMembership(membership.id)"
                  :class="[
                    isActive(membership.id)
                      ? 'list-group-item list-group-item-action active'
                      : 'list-group-item list-group-item-action',
                  ]"
                  v-for="membership in filteredMemberships"
                  :key="membership.id"
                >
                  {{ membership.name }}
                  <div class="small text-muted" v-if="$store.getters.isStaff">
                    (ID: {{ membership.id }})
                  </div>
                </a>
              </template>
              <template v-if="query_id">
                <a
                  href="#"
                  @click.stop="switchMembership(membership.id)"
                  :class="[
                    isActive(membership.id)
                      ? 'list-group-item list-group-item-action active'
                      : 'list-group-item list-group-item-action',
                  ]"
                  v-for="membership in filteredMembershipsbyID"
                  :key="membership.id"
                >
                  {{ membership.name }}
                  <div
                    class="small text-muted"
                    v-if="query_id && $store.getters.isStaff"
                  >
                    (ID: {{ membership.id }})
                  </div>
                </a>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import store from '@/store';
import {
  buildAccountSwitchTarget,
  routeHasResourceParams,
} from '@/utils/accountSwitchNavigation';

export default {
  data() {
    return {
      query: '',
      query_id: '',
      memberships: [],
    };
  },
  mounted() {
    this.focusAccountInput();
  },
  created() {
    api
      .getMemberships()
      .then((response) => {
        this.memberships = response.memberships;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });
  },
  computed: {
    filteredMemberships() {
      if (this.query) {
        return this.memberships.filter(
          (m) => m.name.toLowerCase().indexOf(this.query.toLowerCase()) > -1
        );
      }

      return this.memberships;
    },
    filteredMembershipsbyID() {
      return this.memberships.filter((m) => m.id.toString() === this.query_id);
    },
  },
  methods: {
    focusAccountInput() {
      this.$refs.accountInput?.focus();
    },
    isActive(accountId) {
      return this.$store.state.user.current_account.id === accountId;
    },
    closeModal() {
      EventBus.$emit('account_switch.close');
    },
    switchMembership(accountId) {
      if (this.isActive(accountId)) {
        this.closeModal();
        return;
      }

      const payload = {
        account_id: accountId,
      };
      const multiAccountEnabledBefore = Boolean(
        this.$store.getters.featureFlags?.multiAccountEnabled
      );

      api
        .switchMembership(payload)
        .then(async (response) => {
          await store.dispatch('refreshUser');
          let flagsReadyForTarget = !multiAccountEnabledBefore;
          if (multiAccountEnabledBefore) {
            try {
              await store.dispatch('getConfigCat', { accountId });
              flagsReadyForTarget = true;
            } catch {
              // hard reload
            }
          }
          sessionStorage.removeItem('campaignsState');
          this.$message({ type: 'success', message: response.message });
          EventBus.$emit('account_switch.close');
          this.navigateAfterSwitch(accountId, { flagsReadyForTarget });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    navigateAfterSwitch(accountId, { flagsReadyForTarget = true } = {}) {
      if (
        !flagsReadyForTarget ||
        !this.$store.getters.featureFlags?.multiAccountEnabled
      ) {
        window.location.href = '/dashboard';
        return;
      }

      const route = this.$route ?? {};
      const currentPath = route.path ?? '';
      const getters = this.$store.getters ?? {};
      const target = buildAccountSwitchTarget(accountId, currentPath, {
        hasResourceParams: routeHasResourceParams(route.params),
        isAccountScopedTarget: (path) =>
          this.$router.resolve(path)?.name !== 'NotFound',
        settingsAccess: {
          isUIAVendor: getters.isUIAVendor,
          isHQ: getters.isHQ,
          currentUserActiveVendor: getters.currentUserActiveVendor,
          isBrandBotAdmin: getters.isBrandBotAdmin,
        },
      });

      if (target === currentPath) {
        return;
      }

      store.dispatch('clearAccountScopedCaches');
      this.$router.push(target);
    },
  },
};
</script>
<style lang="scss" scoped>
.modal-body {
  height: 50vh;
  overflow-y: scroll;
  overflow-x: hidden;
}
</style>
