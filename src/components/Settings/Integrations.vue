<template>
  <div v-loading="loading">
    <div class="text-right">
      <ApolloPopover position="bottom-middle" display="arrow">
        <template #trigger>
          <span>
            <ApolloButton variant="primary">
              Add a new Integration
              <ApolloIcon icon="chevron-down" />
            </ApolloButton>
          </span>
        </template>
        <div class="bb-button-dropdown-content">
          <ApolloDropdownOption
            v-for="int in availableIntegrations"
            :key="int"
            :onClick="() => newIntegration(int)"
          >
            {{ integration_names[int] }}
          </ApolloDropdownOption>
        </div>
      </ApolloPopover>
    </div>
    <BbCard
      class="bb-card"
      v-for="integration in integrations"
      v-loading="loading"
      :key="integration.identifier"
    >
      <template #header
        ><div class="clearfix">
          <span>{{ integration.displayName }} Integration</span>
          <span
            style="float: right; padding: 3px 0"
            v-if="integration.vendor === 'mindbody'"
          >
            Site ID: {{ integration.identifier }}
          </span>
          <span
            style="float: right; padding: 3px 0"
            v-if="integration.vendor === 'pike13'"
          >
            Subdomain: {{ integration.identifier }}
          </span>
          <span
            style="float: right; padding: 3px 0"
            v-if="integration.vendor === 'marianatek'"
          >
            Site: {{ integration.identifier }}
          </span>
          <span
            style="float: right; padding: 3px 0"
            v-if="integration.vendor === 'membr'"
          >
            Site: {{ integration.identifier }}
          </span>
          <span
            style="float: right; padding: 3px 0"
            v-if="integration.vendor === 'vimeo'"
          >
            API Key: {{ integration.api_key }}
          </span>
          <span
            style="float: right; padding: 3px 0"
            v-if="integration.vendor === 'zingfit'"
          >
            Region ID: {{ integration.identifier }}
          </span>
        </div></template
      >
      <div
        v-if="
          integration.vendor === 'marianatek' ||
          integration.vendor === 'membr' ||
          integration.vendor === 'field_services_sandbox' ||
          integration.vendor === 'fieldedge'
        "
        class="location-spacing"
      >
        <div :class="integration.confirmed ? 'text-success' : 'text-danger'">
          {{ integration.confirmed ? 'Active' : 'Not Active' }}
        </div>
        <div class="location-text" v-if="integration.vendor === 'marianatek'">
          <div>
            Connected locations:
            <div v-if="linked_locations === null && !fetchLocationsFailed">
              loading...
            </div>
            <div v-if="linked_locations && linked_locations.length">
              <div v-for="location in linked_locations" :key="location.id">
                <b>{{ location.name }}</b>
              </div>
            </div>
          </div>
          <div
            v-if="
              linked_locations &&
              linked_locations.length === 0 &&
              !fetchLocationsFailed
            "
          >
            No connected locations
          </div>
          <span class="text-danger" v-if="fetchLocationsFailed"
            >Failed to load locations</span
          >
          <a v-if="fetchLocationsFailed" @click="fetchLinkedLocationsRefresh"
            >Refresh</a
          >
        </div>
      </div>
      <div
        class="pulls text-muted small"
        v-if="integration.vendor === 'mindbody'"
      >
        <div>
          Contacts data and newly created contacts refresh roughly every hour.
        </div>
        <div>Visits and sales data refresh roughly every 30 minutes.</div>
        <div>
          Account data such as new pricing options or new classes refresh
          roughly every hour.
        </div>
      </div>
      <div style="margin-top: 1rem" v-if="integration.vendor === 'mindbody'">
        <ApolloButton
          variant="secondary"
          size="sm"
          @click.stop="checkMBOIntegration"
          :loading="loading"
          >Check MINDBODY Connection</ApolloButton
        >
      </div>
    </BbCard>
    <BbCard class="bb-card" v-if="showUiaIntegrationCard">
      <div class="clearfix">
        <span> UIA Integration </span>
        <span style="float: right; padding: 3px 0" v-if="contextExternalId">
          External ID: {{ contextExternalId }}
        </span>
      </div>
    </BbCard>
    <ConnectMindbody v-if="show_mindbody_modal" />
    <ConnectPerkville v-if="show_perkville_modal" />
    <ConnectVimeo v-if="show_vimeo_modal" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import {
  getActiveIntegrations,
  checkMindbodyConnection,
  getMTLinkedLocations,
} from '@/api';
import ConnectMindbody from './ConnectMindbody.vue';
import ConnectPerkville from './ConnectPerkville.vue';
import ConnectVimeo from './ConnectVimeo.vue';

export default {
  components: {
    ConnectMindbody,
    ConnectPerkville,
    ConnectVimeo,
  },
  data() {
    return {
      loading: true,
      show_mindbody_modal: false,
      show_perkville_modal: false,
      show_pike_modal: false,
      show_marianatek_modal: false,
      show_vimeo_modal: false,
      integrations: [],
      integration_names: {
        mindbody: 'MINDBODY',
        perkville: 'Perkville',
        vimeo: 'Vimeo OTT',
        marianatek: 'MarianaTek',
        pike13: 'Pike13',
      },
      linked_locations: null,
      fetchLocationsFailed: false,
    };
  },
  mounted() {
    EventBus.$on('connect_mindbody.close', () => {
      this.show_mindbody_modal = false;
      this.refreshIntegrations();
    });

    EventBus.$on('connect_perkville.close', () => {
      this.show_perkville_modal = false;
      this.refreshIntegrations();
    });

    EventBus.$on('connect_pike.close', () => {
      this.show_pike_modal = false;
      this.refreshIntegrations();
    });

    EventBus.$on('connect_vimeo.close', () => {
      this.show_vimeo_modal = false;
      this.refreshIntegrations();
    });
  },
  created() {
    if (this.$store.getters.activeVendor === 'marianatek') {
      this.fetchLinkedLocations();
    }
    this.refreshIntegrations();
  },
  beforeUnmount() {
    EventBus.$off('connect_mindbody.close');
    EventBus.$off('connect_perkville.close');
    EventBus.$off('connect_pike.close');
    EventBus.$off('connect_vimeo.close');
  },
  computed: {
    availableIntegrations() {
      // const allowedIntegrations = ['mindbody', 'pike13', 'perkville', 'MarianaTek', 'vimeo OTT'];
      const allowedIntegrations = ['mindbody', 'pike13', 'marianatek', 'vimeo'];

      const currentIntegrations = this.integrations.map((i) => i.vendor);

      const difference = allowedIntegrations
        .filter((x) => !currentIntegrations.includes(x))
        .concat(
          currentIntegrations.filter((x) => !allowedIntegrations.includes(x))
        );

      return difference;
    },
    // URL-aware account external_id (BTQ2-147): follow contextAccount so the
    // UIA Integration card gates/renders for the tab's URL account when
    // multiAccountEnabled is on, matching activeVendor / showBilling.
    contextExternalId() {
      return this.$store.getters.contextAccount?.external_id ?? null;
    },
    showUiaIntegrationCard() {
      return (
        ['marianatek', 'membr', 'field_services_sandbox', 'fieldedge'].includes(
          this.$store.getters.activeVendor
        ) && !!this.contextExternalId
      );
    },
  },
  methods: {
    checkMBOIntegration() {
      this.loading = true;
      checkMindbodyConnection()
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    refreshIntegrations() {
      getActiveIntegrations()
        .then((response) => {
          this.integrations = response.integrations;
          this.loading = false;
          const existingVendors = {
            mindbody: {
              displayName: 'MINDBODY',
            },
            pike13: {
              displayName: 'Pike13',
            },
            marianatek: {
              displayName: 'MarianaTek',
            },
            vimeo: {
              displayName: 'Vimeo',
            },
          };

          this.integrations.forEach((integration) => {
            // check for existing non uia vendors & inject display name
            if (existingVendors[integration.vendor]) {
              integration.displayName =
                existingVendors[integration.vendor].displayName;
            }
            // check uia vendors & inject display name
            if (!existingVendors[integration.vendor]) {
              integration.confirmed = false;
              integration.displayName = integration.vendor;
              integration.identifier = integration.vendor;
              if (
                this.$store.getters.isUIAVendor &&
                this.$store.getters.activeVendor === integration.vendor
              ) {
                integration.confirmed = true;
                integration.displayName =
                  this.$store.getters.activeVendorDisplayName;
              }
            }
          });
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    newIntegration(command) {
      command = command.toLowerCase();
      const currentIntegrations = this.integrations.map((i) => i.vendor);
      if (command === 'mindbody') {
        if (
          currentIntegrations.some((r) => ['pike13', 'marianatek'].includes(r))
        ) {
          this.$message({
            type: 'warning',
            message:
              'Please reach out to your Account Manager if you wish to switch booking platforms.',
          });
          return;
        }
        this.show_mindbody_modal = true;
      }

      if (command === 'perkville') {
        this.show_perkville_modal = true;
      }

      if (command === 'pike13') {
        if (
          currentIntegrations.some((r) =>
            ['mindbody', 'marianatek'].includes(r)
          )
        ) {
          this.$message({
            type: 'warning',
            message:
              'Please reach out to your Account Manager if you wish to switch booking platforms.',
          });
          return;
        }
        this.show_pike_modal = true;
      }

      if (command === 'marianatek') {
        if (
          currentIntegrations.some((r) => ['mindbody', 'pike13'].includes(r))
        ) {
          this.$message({
            type: 'warning',
            message:
              'Please reach out to your Account Manager if you wish to switch booking platforms.',
          });
          return;
        }
        this.show_marianatek_modal = true;
      }

      if (command === 'vimeo') {
        this.show_vimeo_modal = true;
      }
    },
    async fetchLinkedLocations() {
      try {
        const response = await getMTLinkedLocations();
        this.linked_locations = response.locations;
        if (this.fetchLocationsFailed) {
          this.fetchLocationsFailed = false;
        }
      } catch {
        this.fetchLocationsFailed = true;
        this.$message({ type: 'error', message: 'Failed to load locations.' });
      }
    },
    fetchLinkedLocationsRefresh() {
      this.linked_locations = null;
      this.fetchLinkedLocations();
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card,
.pulls {
  margin-top: 1rem;
}

.display-small {
  margin-bottom: 0.5rem;
}
.location-spacing {
  display: flex;
  justify-content: space-between;
}
.location-text {
  font-size: 14px;
  text-align: right;
  display: flex;
  flex-direction: column;
  a {
    text-decoration: underline;
    color: var(--xpl-color-secondary-lm);
  }
}

::v-deep .xpl-popover__content {
  padding: 0.5rem 0;
}
</style>
