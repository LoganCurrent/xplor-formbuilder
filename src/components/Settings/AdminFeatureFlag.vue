<template>
  <div>
    <div class="bb-row">
      <div style="width: 100%" class="text-right bb-col">
        <span class="save outer bb-inline-block">
          <ApolloButton
            variant="primary"
            size="sm"
            @click.stop="updateAccount()"
            >Save</ApolloButton
          ></span
        >
      </div>
    </div>
    <BbCard>
      <div class="bb-row">
        <div class="bb-col" style="width: 50%">
          <div class="card-title-font">UTM Form Fields</div>
          <div class="fields">Enable UTM Form Fields</div>
          <div>
            <ApolloToggle
              v-model="utmFormsEnabled"
              data-test-utm-form-field-switch
              @input="toggleUtmFormFields"
            />
          </div>
          <div v-if="$store.getters.isHQ" class="fields inner" data-test-hq>
            <span :class="{ 'disabled-div': !utmFormsEnabled }"
              >Enable for all Child Accounts</span
            >
            <div>
              <ApolloToggle
                :disabled="!utmFormsEnabled"
                v-model="syncUtmFieldsToChildAccounts"
                data-test-child-sync-switch
                @input="toggleUtmFormFields"
              />
            </div>
          </div>
          <div class="fields"></div>
        </div>
      </div>
    </BbCard>
  </div>
</template>
<script>
import { featuresSettings } from '@/values/featureFlagValues';
import * as api from '@/api';

export default {
  data() {
    return {
      featuresSettings: featuresSettings,
      utmFormsEnabled: false,
      syncUtmFieldsToChildAccounts: false,
      currentAccount: null,
      features: {
        hqMappingStatus: this.$store.getters.featureFlagHQMapping,
        skippedCampaignStatStatus:
          this.$store.getters.featureFlagSkippedCampaignStat,
      },
    };
  },

  created() {
    this.fetchCurrentAccount();
  },

  methods: {
    toggleUtmFormFields() {
      this.syncUtmFieldsToChildAccounts = this.utmFormsEnabled
        ? this.syncUtmFieldsToChildAccounts
        : false;
    },

    setAddOnConfiguration(metadata) {
      this.utmFormsEnabled =
        metadata.add_on_configuration.enable_utm_form_fields;
      this.syncUtmFieldsToChildAccounts =
        metadata.add_on_configuration.enable_utm_for_child_accounts;
    },

    fetchCurrentAccount() {
      this.currentAccount = this.$store.getters.currentAccount;
      const metadata = JSON.parse(this.currentAccount.metadata);

      if (metadata.add_on_configuration) {
        this.setAddOnConfiguration(metadata);
      }
    },

    updateAccount() {
      const payload = {
        add_on_configuration: {
          enable_utm_form_fields: this.utmFormsEnabled,
          enable_utm_for_child_accounts: this.syncUtmFieldsToChildAccounts,
        },
      };

      api
        .addOnConfiguration(payload, this.currentAccount.id)
        .then(async (response) => {
          this.$message({ type: 'success', message: response });
          this.$store.dispatch('refreshUser');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    updatedHQMapping() {
      this.$store.dispatch('featureFlagSettingUpdate', {
        name: 'hqDataMapping',
        setting: this.features.hqMappingStatus,
      });
    },
  },
};
</script>
<style lang="scss" scoped>
.datepicker {
  display: block;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.top-banner {
  margin-top: 2rem;
  margin-bottom: 0.625rem;
}

.save {
  padding-top: 0.625rem;
  padding-right: 1.25rem;
  padding-bottom: 0.625rem;
  padding-left: 1.125rem;
}

.disabled-div {
  pointer-events: none;
  opacity: 0.6;
}

.card-title-font {
  font-weight: 500;
  color: black;
  line-height: 1.5rem;
  font-size: 1rem;
}

.fields {
  margin-top: 0.875rem;
}
.inner {
  margin-left: 1.5rem;
}
.outer {
  margin-bottom: 1rem;
}

.card-body .title {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.43;
  color: rgb(29, 54, 75);
  margin-bottom: 0.25rem;
}
</style>
