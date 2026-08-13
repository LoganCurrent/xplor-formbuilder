<!-- Account picker (Linear T52): membership failure or T45 no-last-account. -->
<template>
  <div class="bb-container">
    <main class="bb-main">
      <div class="bb-row">
        <div class="bb-col account-picker">
          <div class="display-medium account-picker__title">
            Choose an account to continue
          </div>

          <div v-if="loading" class="account-picker__status text-muted">
            Loading your accounts…
          </div>

          <div v-else-if="loadError" class="account-picker__status text-muted">
            We couldn't load your accounts. Please try again.
          </div>

          <template v-else>
            <div class="form-group" v-if="memberships.length">
              <input
                type="search"
                name="account-search"
                v-model="query"
                placeholder="Search accounts…"
                class="form-control"
                autocomplete="off"
                aria-label="Search accounts"
                :disabled="selecting"
              />
            </div>

            <div
              v-if="!memberships.length"
              class="account-picker__status text-muted"
            >
              You don't have access to any accounts.
            </div>

            <div
              v-else-if="!filteredMemberships.length"
              class="account-picker__status text-muted"
            >
              No accounts match your search.
            </div>

            <div v-else class="list-group account-picker__list">
              <a
                href="#"
                v-for="membership in filteredMemberships"
                :key="membership.id"
                class="list-group-item list-group-item-action"
                :class="{ disabled: selecting }"
                :aria-disabled="selecting ? 'true' : undefined"
                @click.prevent="selectAccount(membership.id)"
              >
                {{ membership.name }}
                <div class="small text-muted" v-if="$store.getters.isStaff">
                  (ID: {{ membership.id }})
                </div>
              </a>
            </div>
          </template>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import { switchMembership } from '@/api';
import {
  accountPickerTarget,
  isAccountAgnosticPath,
  isSafeInternalRedirect,
  routeHasResourceParams,
  stripAccountIdPrefix,
} from '@/router/accountScopedRoutes';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import {
  isSettingsTabDenied,
  settingsTabSlugFromPath,
} from '@/utils/settingsAccess';

export default {
  name: 'AccountPicker',
  data() {
    return {
      query: '',
      loading: true,
      loadError: false,
      selecting: false,
    };
  },
  computed: {
    memberships() {
      return this.$store.getters.memberships;
    },
    filteredMemberships() {
      const term = this.query.trim().toLowerCase();
      if (!term) {
        return this.memberships;
      }
      return this.memberships.filter((membership) => {
        const name = String(membership.name ?? '').toLowerCase();
        const id = String(membership.id ?? '');
        return name.includes(term) || id.includes(term);
      });
    },
  },
  created() {
    this.loadMemberships();
  },
  methods: {
    async loadMemberships() {
      this.loading = true;
      this.loadError = false;
      try {
        await this.$store.dispatch('fetchMemberships');
      } catch {
        this.loadError = true;
      } finally {
        this.loading = false;
      }
    },
    async selectAccount(accountId) {
      if (this.selecting) {
        return;
      }
      this.selecting = true;

      const rawRedirect = this.$route.query?.redirect;
      const redirect = isSafeInternalRedirect(rawRedirect) ? rawRedirect : null;

      const isValidTarget = (path) => {
        const flat = stripAccountIdPrefix(path);
        if (isAccountAgnosticPath(flat)) {
          return false;
        }

        const flatPathOnly = flat.split(/[?#]/)[0];
        const getters = this.$store.getters;
        if (
          isSettingsTabDenied(settingsTabSlugFromPath(flatPathOnly), {
            isUIAVendor: getters.isUIAVendor,
            isHQ: getters.isHQ,
            currentUserActiveVendor: getters.currentUserActiveVendor,
            isBrandBotAdmin: getters.isBrandBotAdmin,
          })
        ) {
          return false;
        }

        const resolvedPrefixed = this.$router.resolve(path);
        if (resolvedPrefixed.name !== 'NotFound') {
          return !routeHasResourceParams(resolvedPrefixed.params);
        }

        if (!flatPathOnly || flatPathOnly === '/') {
          return false;
        }
        const resolvedFlat = this.$router.resolve(flatPathOnly);
        if (resolvedFlat.name === 'NotFound') {
          return false;
        }
        return !routeHasResourceParams(resolvedFlat.params);
      };

      let enrolled = false;
      try {
        enrolled = Boolean(
          await this.$store.dispatch('peekMultiAccountEnabled', { accountId })
        );
      } catch {
        enrolled = false;
      }

      try {
        await switchMembership({ account_id: accountId });
        await this.$store.dispatch('refreshUser');
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.selecting = false;
        return;
      }

      sessionStorage.removeItem('campaignsState');

      if (!enrolled) {
        const prefixed = accountPickerTarget(
          accountId,
          redirect,
          isValidTarget
        );
        const flatNavPath = stripAccountIdPrefix(prefixed) || '/dashboard';
        const href = await buildAccountScopedHrefAfterSwitch(flatNavPath, {
          accountId,
        });
        const safeHref = isSafeInternalRedirect(href)
          ? href
          : await buildAccountScopedHrefAfterSwitch('/dashboard', {
              accountId,
            });
        window.location.assign(safeHref);
        return;
      }

      const target = accountPickerTarget(accountId, redirect, isValidTarget);

      let flagsReadyForTarget = false;
      try {
        await this.$store.dispatch('getConfigCat', { accountId });
        flagsReadyForTarget = true;
      } catch {
        /* hard-nav */
      }

      if (
        flagsReadyForTarget &&
        this.$store.getters.featureFlags?.multiAccountEnabled
      ) {
        this.$store.dispatch('clearAccountScopedCaches');
        this.$router.push(target);
        return;
      }

      if (
        flagsReadyForTarget &&
        !this.$store.getters.featureFlags?.multiAccountEnabled
      ) {
        window.location.assign('/dashboard');
        return;
      }

      window.location.assign(target);
    },
  },
};
</script>

<style lang="scss" scoped>
.account-picker {
  margin: 0 auto;
  max-width: 480px;
  padding-top: 3rem;
}

.account-picker__title {
  margin-bottom: 2rem;
  text-align: center;
}

.account-picker__status {
  text-align: center;
  padding: 1rem 0;
}

.account-picker__list {
  max-height: 50vh;
  overflow-y: auto;

  .list-group-item.disabled {
    pointer-events: none;
  }
}
</style>
