<template>
  <div>
    <div v-if="!isProd && $store.getters.isUIAVendor" class="corner-mark">
      UIA<span v-if="$store.getters.isDevAccount"><br />DEV</span>
    </div>
    <div class="nav-header fixed-top">
      <div class="xpl-secondary-nav">
        <nav>
          <ul>
            <li class="brand">
              <router-link
                to="/calendar"
                class="navbar-brand"
                :title="$store.getters.brandName"
              >
                <img
                  :src="$store.getters.brandLogo"
                  :alt="$store.getters.brandName"
                  class="d-inline-block align-top logo"
                />
              </router-link>
            </li>
            <li
              class="xpl-nav-item"
              :class="{ 'nav-item': true, active: isActive('calendar') }"
            >
              <router-link
                class="nav-link"
                :class="{ 'nav-item': true, active: isActive('calendar') }"
                to="/calendar"
                >Calendar
              </router-link>
            </li>
            <li
              v-if="!$store.getters.featureFlags.automationsDropdownMenu"
              class="xpl-nav-item"
              :class="{ 'nav-item': true, active: isActive('campaigns') }"
            >
              <router-link
                class="nav-link"
                :class="{ 'nav-item': true, active: isActive('campaigns') }"
                to="/campaigns"
                >Auto-Campaigns
              </router-link>
            </li>
            <li
              v-if="$store.getters.featureFlags.automationsDropdownMenu"
              class="xpl-nav-item dropdown dropdown-toggle dropdown-toggle__hoverable"
              :class="{ active: isActive('campaigns') }"
            >
              <div class="link-item" :class="{ active: isActive('campaigns') }">
                Automations
              </div>
              <div
                class="dropdown-menu nav-center"
                :class="{ show: dropdown.automation }"
              >
                <router-link class="dropdown-item nav-link" to="/campaigns"
                  >Marketing Automation
                </router-link>
                <a
                  href="https://messaging.xplorcs.com/"
                  class="dropdown-item nav-link"
                  target="_blank"
                  >Transactional Messaging
                </a>
              </div>
            </li>
            <li
              class="xpl-nav-item"
              :class="{ 'nav-item': true, active: isActive('plans') }"
            >
              <router-link
                class="nav-link"
                :class="{ 'nav-item': true, active: isActive('plans') }"
                to="/plans"
                >Scheduled Plans
              </router-link>
            </li>
            <li
              class="xpl-nav-item"
              :class="{ 'nav-item': true, active: isActive('contacts') }"
            >
              <router-link
                class="nav-link"
                :class="{ 'nav-item': true, active: isActive('contacts') }"
                to="/contacts"
                >Contacts
              </router-link>
            </li>
            <li
              class="xpl-nav-item"
              :class="{ 'nav-item': true, active: isActive('apps') }"
            >
              <router-link
                class="nav-link"
                :class="{ 'nav-item': true, active: isActive('apps') }"
                to="/apps"
                >Apps
              </router-link>
            </li>
            <li
              class="xpl-nav-item"
              :class="{ 'nav-item': true, active: isActive('inbox') }"
              v-if="
                $store.getters.contextAccount &&
                $store.getters.contextAccount.sms_enabled
              "
            >
              <span style="position: relative">
                <span
                  class="counter-sms"
                  v-if="$store.getters.contextAccount.sms_unread"
                  >{{ $store.getters.contextAccount.sms_unread }}</span
                >
                <router-link
                  class="nav-link"
                  :class="{ 'nav-item': true, active: isActive('inbox') }"
                  to="/inbox"
                  >SMS</router-link
                >
              </span>
            </li>
            <li
              class="xpl-nav-item"
              :class="{ 'nav-item': true, active: isActive('sales') }"
            >
              <router-link
                class="nav-link"
                :class="{ 'nav-item': true, active: isActive('sales') }"
                to="/sales/tasks"
              >
                Sales & Follow-Up Management
              </router-link>
            </li>
          </ul>
        </nav>
      </div>
      <ul class="navbar-nav ml-auto flex-row nav-right">
        <li class="nav-item dropdown mr-8" v-if="$store.getters.contextAccount">
          <a
            class="nav-link dropdown-toggle f-075"
            href="#"
            @click.stop="toggleDropdown('account')"
            v-click-away.stop="away"
          >
            {{
              $store.getters.contextAccount
                ? $store.getters.contextAccount.name
                : ''
            }}
            <span v-if="$store.getters.isBrandBotAdmin"
              >({{ $store.getters.contextAccount.id }})</span
            >
            <div :class="{ 'dropdown-menu': true, show: dropdown.account }">
              <router-link to="/settings/team" class="dropdown-item"
                >Team</router-link
              >
              <router-link to="/account/assets" class="dropdown-item"
                >Assets</router-link
              >
              <a
                target="_blank"
                href="https://docs.brandbot.com/en/"
                class="dropdown-item"
                >Help Suite</a
              >
            </div>
          </a>
        </li>
        <li class="nav-item dropdown li-avatar" data-test-avatar-dropdown>
          <div
            @click.stop="toggleDropdown('user')"
            v-click-away.stop="away"
            data-test-avatar-btn
          >
            <BBAvatar
              :username="
                $store.state.user.first_name
                  ? $store.state.user.first_name +
                    ' ' +
                    $store.state.user.last_name
                  : $store.state.user.email
              "
              :size="32"
              :customStyle="{ cursor: 'pointer' }"
            />
          </div>
          <div
            :class="{
              'dropdown-menu': true,
              'dropdown-menu-right': true,
              show: dropdown.user,
            }"
          >
            <router-link
              class="dropdown-item"
              to="/settings/user_profile"
              @click.stop="toggleDropdown('user')"
            >
              Settings
            </router-link>
            <a
              class="dropdown-item"
              href="#"
              @click.stop="switch_account = !switch_account"
              >Switch Account</a
            >
            <a
              class="dropdown-item"
              href="javascript:;"
              @click.prevent="logout()"
              data-test-signout-btn
              >Sign Out</a
            >
          </div>
        </li>
      </ul>
      <AccountSwitch v-if="switch_account" />
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import moment from 'moment';
import AccountSwitch from './AccountSwitch.vue';
import BBAvatar from '@/components/BBAvatar.vue';

export default {
  components: {
    BBAvatar,
    AccountSwitch,
  },
  data() {
    return {
      dropdown: {
        account: false,
        automation: false,
        user: false,
      },
      gitBranch: process.env.VUE_GIT_BRANCH || '?',
      isProd: process.env.NODE_ENV === 'production',
      navbar_open: false,
      switch_account: false,
      authClientId: process.env.VUE_APP_AUTH_CLIENT_ID,
      authAuthorizeUrl: process.env.VUE_APP_AUTH_AUTHORIZE_URL,
      auth0ClientId: process.env.VUE_APP_AUTH0_CLIENT_ID,
      auth0AuthorizeUrl: process.env.VUE_APP_AUTH0_AUTHORIZE_URL,
    };
  },
  created() {
    EventBus.$on('account_switch.close', () => {
      this.switch_account = false;
    });
  },
  methods: {
    away() {
      for (const d in this.dropdown) {
        this.dropdown[d] = false;
      }
    },
    async logout() {
      const isCognitoUser = window.localStorage.getItem('is_cognito_user');
      const isAuth0User = window.localStorage.getItem('is_auth0_user');

      try {
        await api.logoutUser();

        window.localStorage.removeItem('access_token');
        window.localStorage.removeItem('refresh_token');
        window.localStorage.removeItem('user');
        this.$store.dispatch('logout');

        if (isCognitoUser) {
          window.localStorage.removeItem('is_cognito_user');

          const queryParams = new URLSearchParams({
            client_id: this.authClientId,
            logout_uri: `${window.location.origin}/logout`,
          });

          window.location.assign(
            `${this.authAuthorizeUrl}/logout?${queryParams.toString()}`
          );
        } else if (isAuth0User) {
          window.localStorage.removeItem('is_auth0_user');

          const queryParams = new URLSearchParams({
            client_id: this.auth0ClientId,
            logout_uri: `${window.location.origin}/logout`,
          });

          window.location.assign(
            `${this.auth0AuthorizeUrl}/logout?${queryParams.toString()}`
          );
        } else {
          window.location.assign('/login');
        }
      } catch {
        this.$message({
          type: 'error',
          message: 'We were unable to sign you out. Please try again',
        });
      }
    },
    toggleMenu() {
      this.navbar_open = !this.navbar_open;
    },
    toggleDropdown(type) {
      const types = Object.keys(this.dropdown);
      types
        .filter((thisType) => type !== thisType)
        .forEach((thisType) => (this.dropdown[thisType] = false));

      this.dropdown[type] = !this.dropdown[type];
    },
    closeDropdown(type) {
      this.dropdown[type] = false;
    },
    isActive(tab) {
      if (this.$route.path.indexOf(tab) > -1) {
        return true;
      }
      return false;
    },
  },
  computed: {
    daysLeft() {
      const a = moment(this.$store.getters.contextAccount.trial_ends_at);
      const b = moment().utc();
      return Math.abs(a.diff(b, 'days')) + 1;
    },
  },
};
</script>
<style lang="scss" scoped>
.navbar {
  height: 3rem;
  padding: 0.5rem 1rem;
  font-size: 0.85rem;
  font-weight: 400;
  background-color: #ffffff;
}

li.brand {
  display: flex;
  align-items: center;
  justify-content: center;

  .navbar-brand {
    margin: 0 4px !important;
    text-align: center;

    img.logo {
      max-width: 30px;
    }
  }
}

.banner + .navbar {
  top: 2.5rem;
}

.banner {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.875rem;
  color: #ffffff;
  background-color: var(--xpl-color-action-warning-dm);
  padding: 0;
}

.banner.start {
  background-color: #7dadc8;
}

.banner.middle {
  background-color: #ffa75f;
}

.banner.final {
  background-color: #ec6b6b;
}

.banner a {
  margin-left: 1rem;
  max-height: 38px;
}

.navbar-collapse.show {
  background: #fff;
}

.navbar-collapse.show {
  padding-left: 1rem;
}

.navbar img {
  height: 1.5625rem;
}

.nav-item.icon {
  margin-right: 0.5rem;
}

.nav-item.icon :deep(xpl-icon) {
  color: rgb(205, 215, 226);
  transition: all 300ms ease-in-out;
}

.nav-item.icon:hover :deep(xpl-icon),
.nav-item.icon.active :deep(xpl-icon) {
  color: #2e4457;
}

.nav-link {
  color: #8b9bac;
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.25rem;
  transition: all 300ms ease-in-out;
}

.nav-link:hover,
.nav-item.active .nav-link {
  color: #2e4457;
}

.nav-item:last-child {
  margin-right: 0;
}

.dropdown-toggle {
  position: relative;

  .dropdown-menu.show {
    position: absolute;
    top: calc(100% + 0.3rem);
  }
}

.dropdown-toggle__hoverable {
  height: 52px;

  .dropdown-menu {
    pointer-events: none;
    margin-top: 0;
  }

  &:hover .dropdown-menu {
    pointer-events: all;
    display: block;
  }
}

.xpl-secondary-nav nav ul .xpl-nav-item.dropdown-toggle__hoverable .link-item {
  cursor: pointer;
  padding-bottom: 0.75rem;
}

.dropdown-avatar {
  padding: 0 !important;
  color: #fff !important;
  text-align: center;
  width: 2rem;
  height: 2rem;
  border-radius: 6px;
  background-color: rgb(56, 186, 231);
  line-height: 2rem;
  margin-left: 1rem;
  margin-right: 0.5rem;
}

.navbar-collapse.show .dropdown-avatar {
  margin: 0;
}

.counter-sms {
  font-style: normal;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 0.75rem;
  font-size: 0.5rem;
  font-weight: 700;
  border-radius: 100%;
  background-color: var(--xpl-color-secondary-lm);
  color: #fff;
  position: absolute;
  top: 7px;
  right: 15px;
  padding: 1px 4px;
}

.flex-row {
  display: flex;
  flex-direction: row;
}

.nav-right {
  margin-right: 8px;
  margin-top: 4px;
  font-size: 0.875rem;
}

.nav-center {
  margin-right: auto;
  margin-left: auto;
  left: 50%;
  transform: translate(-50%, 0);
}

//navbar
.nav-header {
  display: flex;
  flex-direction: row;
  padding-top: 0 !important;
  padding-left: 0 !important;
  background: white;

  border-bottom: 1px solid rgb(229, 231, 235);
}

// logo
.navbar-brand {
  width: 42px;
  margin-right: 4px;
  margin-left: 2px;
}

// border(liner)
.xpl-secondary-nav nav {
  border: none !important;
}

.navbar-nav .dropdown-menu {
  position: absolute;
}

.dropdown-menu-right {
  left: auto;
  right: 0;
}

.li-avatar {
  margin-top: 4px;
}

.f-075 {
  font-size: 0.75rem;
}

.corner-mark {
  position: fixed;
  z-index: 5000;
  background: red;
  color: white;
  font-size: 11px;
  line-height: 12px;
  transform: rotate(-45deg);
  width: 68px;
  top: 4px;
  left: -18px;
  text-align: center;
}
</style>
