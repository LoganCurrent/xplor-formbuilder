<template>
  <div class="nav-header fixed-top dropdown">
    <div class="page-title" v-if="!useBridgeHub">
      {{ currentRouteMetaTitle }}&nbsp;
    </div>
    <router-link to="/inbox">
      <button class="btn sms-btn" aria-label="SMS">
        <span
          class="counter-sms"
          v-if="$store.getters.contextAccount.sms_unread"
        >
          {{ $store.getters.contextAccount.sms_unread }}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="26"
          height="27"
          viewBox="0 0 16 17"
        >
          <path
            fill-rule="evenodd"
            d="M3.125 4.663a.188.188 0 01.188-.188h6.374a.188.188 0 01.188.188v4.125a.187.187 0 01-.188.187H7.063c-.15 0-.293.06-.398.165l-2.04 2.04V9.539a.563.563 0 00-.563-.563h-.75a.188.188 0 01-.187-.187V4.663zm.188-1.313A1.313 1.313 0 002 4.663v4.125c0 .724.588 1.313 1.313 1.313H3.5v1.157a1.093 1.093 0 001.865.772l1.93-1.93h2.393A1.313 1.313 0 0011 8.789V4.663A1.313 1.313 0 009.687 3.35H3.314zm9.562 2.813a.187.187 0 00-.188-.188h-.374a.562.562 0 110-1.125h.374c.725 0 1.313.588 1.313 1.313v4.125a1.313 1.313 0 01-1.313 1.313H12.5v1.157a1.093 1.093 0 01-1.865.772l-1.72-1.72a.564.564 0 01.612-.925c.07.03.131.075.183.13l1.665 1.665v-1.642a.562.562 0 01.563-.563h.75a.188.188 0 00.187-.187V6.163z"
          />
        </svg>
      </button>
    </router-link>
    <button
      class="btn gear-btn dropdown-toggle"
      :class="{ active: dropdown.account }"
      @click.stop="toggleDropdown('account')"
      v-click-away.stop="away"
    >
      <svg
        data-test="svg"
        xmlns="http://www.w3.org/2000/svg"
        width="18px"
        height="18px"
        viewBox="0 0 16 16"
      >
        <path
          fill="white"
          d="M8 0a8.2 8.2 0 0 1 .701.031C9.444.095 9.99.645 10.16 1.29l.288 1.107c.018.066.079.158.212.224.231.114.454.243.668.386.123.082.233.09.299.071l1.103-.303c.644-.176 1.392.021 1.82.63.27.385.506.792.704 1.218.315.675.111 1.422-.364 1.891l-.814.806c-.049.048-.098.147-.088.294.016.257.016.515 0 .772-.01.147.038.246.088.294l.814.806c.475.469.679 1.216.364 1.891a7.977 7.977 0 0 1-.704 1.217c-.428.61-1.176.807-1.82.63l-1.102-.302c-.067-.019-.177-.011-.3.071a5.909 5.909 0 0 1-.668.386c-.133.066-.194.158-.211.224l-.29 1.106c-.168.646-.715 1.196-1.458 1.26a8.006 8.006 0 0 1-1.402 0c-.743-.064-1.289-.614-1.458-1.26l-.289-1.106c-.018-.066-.079-.158-.212-.224a5.738 5.738 0 0 1-.668-.386c-.123-.082-.233-.09-.299-.071l-1.103.303c-.644.176-1.392-.021-1.82-.63a8.12 8.12 0 0 1-.704-1.218c-.315-.675-.111-1.422.363-1.891l.815-.806c.05-.048.098-.147.088-.294a6.214 6.214 0 0 1 0-.772c.01-.147-.038-.246-.088-.294l-.815-.806C.635 6.045.431 5.298.746 4.623a7.92 7.92 0 0 1 .704-1.217c.428-.61 1.176-.807 1.82-.63l1.102.302c.067.019.177.011.3-.071.214-.143.437-.272.668-.386.133-.066.194-.158.211-.224l.29-1.106C6.009.645 6.556.095 7.299.03 7.53.01 7.764 0 8 0Zm-.571 1.525c-.036.003-.108.036-.137.146l-.289 1.105c-.147.561-.549.967-.998 1.189-.173.086-.34.183-.5.29-.417.278-.97.423-1.529.27l-1.103-.303c-.109-.03-.175.016-.195.045-.22.312-.412.644-.573.99-.014.031-.021.11.059.19l.815.806c.411.406.562.957.53 1.456a4.709 4.709 0 0 0 0 .582c.032.499-.119 1.05-.53 1.456l-.815.806c-.081.08-.073.159-.059.19.162.346.353.677.573.989.02.03.085.076.195.046l1.102-.303c.56-.153 1.113-.008 1.53.27.161.107.328.204.501.29.447.222.85.629.997 1.189l.289 1.105c.029.109.101.143.137.146a6.6 6.6 0 0 0 1.142 0c.036-.003.108-.036.137-.146l.289-1.105c.147-.561.549-.967.998-1.189.173-.086.34-.183.5-.29.417-.278.97-.423 1.529-.27l1.103.303c.109.029.175-.016.195-.045.22-.313.411-.644.573-.99.014-.031.021-.11-.059-.19l-.815-.806c-.411-.406-.562-.957-.53-1.456a4.709 4.709 0 0 0 0-.582c-.032-.499.119-1.05.53-1.456l.815-.806c.081-.08.073-.159.059-.19a6.464 6.464 0 0 0-.573-.989c-.02-.03-.085-.076-.195-.046l-1.102.303c-.56.153-1.113.008-1.53-.27a4.44 4.44 0 0 0-.501-.29c-.447-.222-.85-.629-.997-1.189l-.289-1.105c-.029-.11-.101-.143-.137-.146a6.6 6.6 0 0 0-1.142 0ZM11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9.5 8a1.5 1.5 0 1 0-3.001.001A1.5 1.5 0 0 0 9.5 8Z"
        ></path>
      </svg>
      <div
        :class="{
          'dropdown-menu': true,
          'dropdown-menu-right': true,
          show: dropdown.account,
        }"
      >
        <router-link to="/settings/user_profile" class="dropdown-item"
          >Settings</router-link
        >
        <router-link to="/account/assets" class="dropdown-item"
          >Assets</router-link
        >
      </div>
    </button>
  </div>
</template>
<style lang="scss" scoped>
.page-title {
  flex-grow: 1;
  color: white;
  font-size: 1.25rem;
  font-weight: bold;
}
.nav-header {
  display: flex;
  justify-content: flex-end;
  padding: 0.5rem 1rem;
  background-color: #2a2632;
  margin-top: 3.75rem;
  border-bottom: 1px solid rgb(229, 231, 235);
  z-index: 98;
}

.btn {
  color: #fff;
  cursor: pointer;
  display: flex;
  justify-content: center;
  padding: 0;
  align-items: center;
  width: 2.5rem; // 40px
  height: 2.5rem; // 40px
  background-color: transparent;
  border: 1px solid transparent;
  border-radius: 50%;
  -moz-border-radius: 50%;
  -webkit-border-radius: 50%;

  &:hover,
  &.active {
    border: 1px solid #6923f4;
    border-radius: 50%;
    -moz-border-radius: 50%;
    -webkit-border-radius: 50%;
  }

  > svg {
    fill: #fff;
  }
}

.sms-btn {
  position: relative;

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
    top: 0;
    right: 0;
    padding: 1px 4px;
    width: 1rem;
    height: 1rem;
  }
}

.dropdown-toggle {
  position: relative;

  &::after {
    content: initial;
  }

  .dropdown-menu.show {
    position: absolute;
    top: calc(100% + 0.375rem);
    z-index: 2000;
  }
}

.dropdown-menu-right {
  left: auto;
  right: 0;
}
</style>
<script>
import EventBus from '@/event-bus';
export default {
  data() {
    return {
      dropdown: {
        account: false,
      },
    };
  },
  created() {
    EventBus.$on('account_switch.close', () => {
      this.switch_account = false;
    });
  },
  computed: {
    useBridgeHub() {
      return this.$store.getters.featureFlags.useBridgeHub;
    },
    currentRouteMetaTitle() {
      return this.$route.meta.title ?? '';
    },
  },
  methods: {
    away() {
      for (const d in this.dropdown) {
        this.dropdown[d] = false;
      }
    },
    toggleDropdown(type) {
      const types = Object.keys(this.dropdown);
      types
        .filter((thisType) => type !== thisType)
        .forEach((thisType) => (this.dropdown[thisType] = false));

      this.dropdown[type] = !this.dropdown[type];
    },
  },
};
</script>
