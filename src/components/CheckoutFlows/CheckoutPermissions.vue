<template>
  <div>
    <BbCard class="bb-card" v-loading="settings.permissionsLoading">
      <div class="display-small" style="margin-bottom: 2rem">Permissions</div>

      <div class="section">
        <div class="v2__heading">
          Do you only want specific contacts to be able to purchase through this
          Landing Page
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.isPermissioned"
            name="is_permissioned"
            :disabled="isViewOnly"
            data-test-chk-permision-rdo
            :choices="[
              { label: 'Yes, check permissions before buying', value: true },
              {
                label: 'No, allow all customers to use this Landing Page',
                value: false,
              },
            ]"
          />
        </div>
        <div class="options" v-if="settings.isPermissioned">
          <BBForm>
            <label>Select the permissions you want to allow</label>
            <BBFormItem>
              <ApolloSelect
                v-model="selectedPermissionsModel"
                mode="multi"
                placeholder="Permissions"
                value-key="id"
                style="width: 100%"
                :disabled="isViewOnly"
                :choices="permissionChoices"
              />
              <div class="display-caption subdued">
                The permissions are tags attached to contacts.
              </div>
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <ApolloButton
        native-type="submit"
        variant="primary"
        @click="savePermissions"
        :disabled="isDisabled"
        data-test-chk-permision-save
        >Save</ApolloButton
      >
    </BbCard>
    <BbCard class="bb-card" v-loading="settings.limitLoading">
      <div class="display-small" style="margin-bottom: 2rem">
        Number of Purchases
      </div>

      <div class="section">
        <div class="v2__heading">
          Do you want to limit how many times can this Landing Page be used
          globally?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.globalLimit"
            name="global_limit"
            :disabled="isViewOnly"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
          />
        </div>
        <div class="options" v-if="settings.globalLimit">
          <BBForm>
            <label>How many times?</label>
            <BBFormItem>
              <ApolloNumberInput
                v-model.number="settings.globalLimitNumber"
                placeholder="10"
                :min="1"
                :disabled="isViewOnly"
                :showControls="true"
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <div
        v-if="
          !$store.state.user.current_account.active_vendors.includes(
            'marianatek'
          )
        "
        class="section"
      >
        <div class="v2__heading">
          Do you want to limit how many times can this Landing Page be used per
          customer?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.customerLimit"
            name="customer_limit"
            :choices="[
              { label: 'Yes', value: true },
              { label: 'No', value: false },
            ]"
          />
        </div>
        <div class="options" v-if="settings.customerLimit">
          <BBForm>
            <label>How many times?</label>
            <BBFormItem>
              <ApolloNumberInput
                v-model.number="settings.customerLimitNumber"
                placeholder="10"
                :min="1"
                :disabled="isViewOnly"
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <ApolloButton
        native-type="submit"
        variant="primary"
        @click="saveLimit"
        :disabled="isDisabled"
        data-test-number-purchases-save
        >Save</ApolloButton
      >
    </BbCard>
    <BbCard class="bb-card" v-loading="settings.timingLoading">
      <div class="display-small" style="margin-bottom: 2rem">
        Timing Restrictions
      </div>

      <div class="section">
        <div class="v2__heading">
          Do you want to only offer this Landing Page during certain days?
        </div>
        <div>
          <ApolloChoicelist
            v-model="settings.isTimed"
            name="is_timed"
            :disabled="isViewOnly"
            :choices="[
              {
                label: 'Yes, only allow customers to use on specific days',
                value: true,
              },
              { label: 'No, customers can use this anytime', value: false },
            ]"
          />
        </div>
        <div class="options" v-if="settings.isTimed">
          <BBForm>
            <label>When should the Landing Page be available?</label>
            <BBFormItem>
              <ApolloInputDate
                v-model="settings.dates"
                mode="range"
                :disabled="isViewOnly"
              />
              <div class="display-caption subdued">
                These dates are inclusive.
              </div>
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <ApolloButton
        variant="primary"
        @click.stop="saveTiming"
        :disabled="isDisabled"
        data-test-time-restrictions-save
        >Save</ApolloButton
      >
    </BbCard>
    <BbCard
      class="bb-card"
      v-loading="settings.followUpLoading"
      v-if="settings.isPermissioned"
    >
      <div class="display-small" style="margin-bottom: 2rem" v-if="false">
        Follow Up Offer
      </div>
      <div class="display-small" style="margin-bottom: 2rem">
        No Permissions Messaging
      </div>

      <div class="section">
        <div class="v2__heading" v-if="false">
          Do you want to have a follow up offer if a customer does not have
          permission to buy the primary checkout funnel offer?
        </div>
        <div v-if="false">
          <ApolloChoicelist
            v-model="settings.isFollowUp"
            name="is_follow_up"
            :choices="[
              { label: 'Yes, give a secondary offer', value: true },
              {
                label: `No, show a 'Do not have permission' explanation`,
                value: false,
              },
            ]"
          />
        </div>
        <div class="options" v-if="!settings.isFollowUp">
          <BBForm>
            <label
              >What do you want to say to customers that don't have
              permission?</label
            >
            <BBFormItem>
              <ApolloInput
                placeholder="Write your message here"
                v-model="settings.followUpNotice"
              />
            </BBFormItem>
          </BBForm>
        </div>
      </div>

      <ApolloButton
        native-type="submit"
        variant="primary"
        @click="saveFollowUp"
        :disabled="isDisabled"
        >Save</ApolloButton
      >
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';

export default {
  props: ['checkoutflow'],
  data() {
    return {
      settings: {
        timingLoading: false,
        permissionsLoading: false,
        isPermissioned: false,
        isTimed: false,
        isFollowUp: false,
        followUpNotice: '',
        permissions: [],
        selected_permissions: [],
        permission_mappings: [],
        dates: null,
        limitLoading: false,
        globalLimit: false,
        globalLimitNumber: null,
        customerLimit: false,
        customerLimitNumber: null,
        followUpLoading: false,
        followUp: {
          saleType: null,
          pricing_option: null,
          pricing_options: [],
          contract: null,
          contracts: [],
          isDiscounted: false,
          discount: null,
          name: '',
          description: null,
          button_text: 'Buy now',
          button_color: 'var(--xpl-color-secondary-lm)',
          email: this.$store.state.user.email,
          phone: '',
        },
      },
    };
  },
  created() {
    this.fetchTags();
    this.fetchPricingOptions();
    this.fetchContracts();

    if (this.checkoutflow.settings) {
      this.settings = { ...this.settings, ...this.checkoutflow.settings };
    }
  },
  computed: {
    permissionChoices() {
      return this.settings.permissions.map((permission) => ({
        label: permission.name,
        value: permission,
      }));
    },
    price() {
      if (
        !this.settings.followUp.pricing_option &&
        !this.settings.followUp.contract
      ) {
        return null;
      }

      if (this.settings.followUp.contract) {
        return Number(this.settings.followUp.contract.price).toLocaleString(
          undefined,
          {
            style: 'currency',
            currency: 'USD',
          }
        );
      }

      return Number(this.settings.followUp.pricing_option.price).toLocaleString(
        undefined,
        {
          style: 'currency',
          currency: 'USD',
        }
      );
    },
    priceWithDiscount() {
      if (!this.settings.followUp.pricing_option) {
        return null;
      }

      return Number(
        this.settings.followUp.pricing_option.price -
          this.settings.followUp.discount
      ).toLocaleString(undefined, {
        style: 'currency',
        currency: 'USD',
      });
    },
    selectedPermissionsModel: {
      get() {
        return this.$store.getters.isHQ
          ? this.settings.permission_mappings
          : this.settings.selected_permissions;
      },
      set(value) {
        if (this.$store.getters.isHQ) {
          this.settings.permission_mappings = value;
        } else {
          this.settings.selected_permissions = value;
        }
      },
    },
    isViewOnly() {
      return this.checkoutflow.access === 'READ_ONLY' ? true : false;
    },
    isDisabled() {
      return this.isViewOnly || this.checkoutflow.deleted_at;
    },
  },
  watch: {
    // eslint-disable-next-line
    'settings.followUp.pricing_option': function () {
      this.settings.followUp.name = this.settings.followUp.pricing_option.name;
    },
    // eslint-disable-next-line
    'settings.followUp.contract': function () {
      this.settings.followUp.name = this.settings.followUp.contract.name;
    },
  },
  methods: {
    refreshFlow() {
      EventBus.$emit('checkoutflow.refresh');
    },
    async fetchTags() {
      try {
        if (this.$store.getters.isHQ) {
          await this.addHQPermissions();

          return;
        }
        const response = await api.getCustomTags();
        this.settings.permissions = response.tags;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    saveLimit() {
      this.settings.limitLoading = true;

      const payload = {
        settings: {
          globalLimit: this.settings.globalLimit,
          globalLimitNumber: this.settings.globalLimitNumber,
          customerLimit: this.settings.customerLimit,
          customerLimitNumber: this.settings.customerLimitNumber,
        },
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.settings.limitLoading = false;
          EventBus.$emit('checkoutflow.refresh');
        })
        .catch((err) => {
          this.settings.limitLoading = false;
          this.$message({
            showClose: true,
            message: err,
            type: 'error',
          });
        });
    },
    savePermissions() {
      this.settings.permissionsLoading = true;
      const payload = {
        settings: {
          isPermissioned: this.settings.isPermissioned,
        },
      };

      if (this.$store.getters.isHQ) {
        payload.settings.permission_mappings =
          this.settings.permission_mappings.map((s) => ({
            id: s.id,
            uuid: s.uuid,
            name: s.name,
          }));
        payload.settings.selected_permissions = [];
      } else {
        payload.settings.selected_permissions =
          this.settings.selected_permissions.map((item) => ({
            id: item.id,
            uuid: item.uuid,
            name: item.name,
          }));
      }

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.settings.permissionsLoading = false;
          EventBus.$emit('checkoutflow.refresh');
        })
        .catch((err) => {
          this.settings.permissionsLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    saveTiming() {
      this.settings.timingLoading = true;
      const payload = {
        settings: {
          isTimed: this.settings.isTimed,
          dates: this.settings.dates,
        },
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.settings.timingLoading = false;
          EventBus.$emit('checkoutflow.refresh');
        })
        .catch((err) => {
          this.settings.timingLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    saveFollowUp() {
      this.settings.followUpLoading = true;
      const payload = {
        settings: {
          isFollowUp: this.settings.isFollowUp,
          followUpNotice: this.settings.followUpNotice,
          followUp: {
            saleType: this.settings.followUp.saleType,
            pricing_option: this.settings.followUp.pricing_option,
            contract: this.settings.followUp.contract,
            isDiscounted: this.settings.followUp.isDiscounted,
            discount: this.settings.followUp.discount,
            name: this.settings.followUp.name,
            description: this.settings.followUp.description,
            button_text: this.settings.followUp.button_text,
            button_color: this.settings.followUp.button_color,
            email: this.settings.followUp.email,
            phone: this.settings.followUp.phone,
          },
        },
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.settings.followUpLoading = false;
          EventBus.$emit('checkoutflow.refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.settings.followUpLoading = false;
        });
    },
    fetchPricingOptions() {
      api
        .getCheckoutFlowPricingOptions()
        .then((response) => {
          this.settings.followUp.pricing_options = response.pricing_options;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchContracts() {
      api
        .getContracts()
        .then((response) => {
          this.settings.followUp.contracts = response.contracts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    async addHQPermissions() {
      try {
        const response = await api.getVendorDataTypes('tags');

        if (response.parent_data && response.parent_data.length > 0) {
          const uniquePermissions = Array.from(
            new Map(
              response.parent_data.map((item) => [
                Number(item.id),
                {
                  id: Number(item.id),
                  name: item.name,
                },
              ])
            ).values()
          );
          this.settings.permissions = uniquePermissions;
        }
      } catch (error) {
        this.$message({ type: 'error', message: error });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.section {
  margin-bottom: 2rem;
}

.v2__heading {
  margin-bottom: 1rem;
}

.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
  margin-top: 0.75rem;
}

.bb-card + .bb-card {
  margin-top: 2rem;
}

.preview {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 1.875rem;
  padding-bottom: 1.875rem;
  padding-left: 3.25rem;
  padding-right: 3.25rem;
  background-color: #f3f7f9;
  margin-right: -20px;
  margin-top: -20px;
  margin-bottom: -20px;
  height: 100vh;
}

.preview .bb-card {
  width: 100%;
}

.preview .bb-card .bb-card__body {
  padding-bottom: 0;
}

.preview .name {
  font-size: 1.125rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
  margin-bottom: 0.5rem;
}

.preview .description {
  font-size: 1rem;
  line-height: 1.5;
  color: rgb(0, 21, 42);
  margin-bottom: 1.5rem;
}

.preview .pricing {
  margin-bottom: 2.5rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
}

.preview .pricing .old {
  text-decoration: line-through;
  color: rgb(97, 112, 128);
  margin-right: 0.5rem;
}

.preview .footer {
  margin-top: 1rem;
  padding: 1rem;
  background-color: var(--xpl-color-background-lm);
  font-size: 0.625rem;
  font-weight: 700;
  color: rgb(97, 112, 128);
  text-align: center;
  margin-right: -20px;
  margin-left: -20px;
}

.preview .footer a {
  color: #2e4457;
  text-decoration: underline;
}
</style>
