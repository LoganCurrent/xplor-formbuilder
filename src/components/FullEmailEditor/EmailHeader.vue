<template>
  <header class="nav-header fixed-top">
    <div>
      <span class="page-title">
        {{ isEditingFooter ? 'Email Footer Editor' : title }}
      </span>
      <small class="updated" v-if="lastUpdated && !isEditingFooter">
        <span v-if="!saving">
          Last updated {{ $filters.dateTime(lastUpdated) }}
        </span>
        <BBLoader width="16px" height="16px" v-if="saving" />
      </small>
    </div>
    <div class="header-right">
      <span
        @click.stop="openCompanyBrand"
        class="xpl-button xpl-button--default xpl-button--subtle xpl-button--neutral company-brand"
        v-if="!isEditingFooter && showCompanyBrand"
      >
        Company Brand
      </span>
      <div class="dropdown">
        <button
          type="button"
          class="xpl-button xpl-button--primary"
          @click.prevent="
            () => {
              if (scheduledEmail && !isEditingFooter) {
                toggleExitMenu();
              } else {
                isEditingFooter ? closeFooterEdit() : closeEdit();
              }
            }
          "
        >
          {{ isEditingFooter ? 'Save and Return to Email' : 'Save and Exit' }}
        </button>
        <div
          class="dropdown-menu dropdown-menu-right"
          :class="{ show: exitMenu }"
        >
          <button class="dropdown-item" @click.prevent="closeEdit">
            Save in progress
          </button>
          <ApolloTooltip
            :disabled="saveValidator"
            effect="light"
            content="Please add a subject line &amp; recipients"
            placement="bottom-start"
          >
            <button
              :class="{
                'is-disabled': !saveValidator,
                'dropdown-item': true,
              }"
              @click.prevent="closeEditAndQueue"
            >
              Save as ready to be sent
            </button>
          </ApolloTooltip>
        </div>
      </div>
    </div>
  </header>
</template>

<script>
export default {
  name: 'EmailHeader',
  emits: ['close', 'close-and-queue', 'close-footer', 'open-brand'],
  props: {
    title: {
      type: String,
      required: true,
    },
    lastUpdated: {
      type: String,
      default: null,
    },
    saving: {
      type: Boolean,
      default: false,
    },
    isEditingFooter: {
      type: Boolean,
      default: false,
    },
    scheduledEmail: {
      type: Object,
      default: null,
    },
    campaignItem: {
      type: Object,
      default: null,
    },
    saveValidator: {
      type: Boolean,
      default: true,
    },
    showCompanyBrand: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      exitMenu: false,
    };
  },
  methods: {
    toggleExitMenu() {
      this.exitMenu = !this.exitMenu;
    },
    closeEdit() {
      this.$emit('close');
    },
    closeEditAndQueue() {
      this.$emit('close-and-queue');
    },
    closeFooterEdit() {
      this.$emit('close-footer');
    },
    openCompanyBrand() {
      this.$emit('open-brand');
    },
  },
};
</script>

<style lang="scss" scoped>
.nav-header {
  display: flex;
  padding: var(--xpl-size-spacing-12) var(--xpl-size-spacing-16);
  justify-content: space-between;
  align-items: center;
  background-color: var(--xpl-color-gray-1000);
}

.page-title {
  flex-grow: 1;
  color: var(--xpl-color-text-primary-dm);
  font-size: var(--xpl-size-font-title-3);
  font-weight: bold;
}

.header-right {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-end;

  .company-brand {
    color: var(--xpl-color-text-primary-dm);
    font-size: var(--xpl-size-font-caption);
    margin-right: var(--xpl-size-spacing-24);
    cursor: pointer;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
      text-decoration-color: var(--xpl-color-gray-0);
    }
  }
}

small.updated {
  color: var(--xpl-color-text-secondary-dm);
  margin-left: var(--xpl-size-spacing-16);
}
</style>
