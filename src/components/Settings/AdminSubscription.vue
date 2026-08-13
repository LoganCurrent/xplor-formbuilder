<template>
  <div>
    <BbCard class="bb-card">
      <div class="display-small" style="margin-bottom: 2rem">
        Subscription Settings
      </div>
      <div
        v-if="
          subscription &&
          (subscription.subscription_name === 'Trial' || subscription.none)
        "
      >
        <div>
          This account is currently on trial. Trial will end on
          {{ $filters.humanDate(subscription.subscription_ends_at, false) }}.
        </div>

        <BBForm @submit.prevent>
          <BBFormItem>
            <label>Change Trial End Date</label>
            <ApolloInputDate
              v-model="trial_ends_at"
              placeholder="Pick a date"
            />
          </BBFormItem>
          <button
            type="button"
            class="xpl-button xpl-button--primary"
            @click="changeTrial"
          >
            Change
          </button>
        </BBForm>
      </div>
      <div v-else>This account has an active subscription.</div>
    </BbCard>
    <BbCard class="bb-card">
      <div class="display-small">Promotions</div>
      <div class="small text-muted">
        Find below the promotions applicable to this account.
      </div>
      <BBForm style="margin-top: 2rem" @submit.prevent>
        <BBFormItem>
          <label>30 for $30</label>
          <div>
            <ApolloButton
              variant="primary"
              @click.stop="activate30for30"
              :loading="isLoadingPromo"
              >Activate 30 for $30 for this Account</ApolloButton
            >
            <ApolloButton
              variant="primary"
              @click.stop="activate30for30(false)"
              :loading="isLoadingPromo"
              >First 30 days Free</ApolloButton
            >
            <ApolloButton
              variant="primary"
              @click.stop="zingfitFree"
              :loading="zingfitLoading"
              >Mark as Zingfit Free</ApolloButton
            >
          </div>
        </BBFormItem>
      </BBForm>
    </BbCard>
    <BbCard class="bb-card">
      <div class="display-small">Active Subscriptions</div>
      <BBForm>
        <BBFormItem>
          <div>
            <a :href="customer_url" target="_blank"
              >Go to Stripe Customer Profile</a
            >
            or
            <ApolloButton
              size="sm"
              variant="primary"
              @click="createStripeCustomer"
              >Create Stripe Customer</ApolloButton
            >
          </div>
        </BBFormItem>
      </BBForm>
      <BrandbotTable :data="subscriptions" style="width: 100%">
        <BrandbotTableColumn
          prop="subscription_id"
          label="Subscription ID"
          width="150px"
        />
        <BrandbotTableColumn prop="name" label="Plan" width="150px" />
        <BrandbotTableColumn label="Amount" width="120px">
          <template #default="scope">
            {{ $filters.prettyCurrency(scope.row.amount) }}
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn prop="created" label="Created At" width="150px" />
        <BrandbotTableColumn align="right" width="200px">
          <template #default="scope">
            <ApolloButton
              size="sm"
              variant="secondary"
              @click="linkToBrandBot(scope.row.subscription_id)"
              >Link Custom to {{ $store.getters.brandName }}</ApolloButton
            >
            <ApolloButton
              size="sm"
              variant="primary"
              state="warning"
              @click="cancelSubscription(scope.row.subscription_id)"
              >Cancel</ApolloButton
            >
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  data() {
    return {
      subscription: null,
      tier: null,
      billing_metadata: null,
      billing_contacts: null,
      loading: true,
      trial_ends_at: null,
      isLoadingPromo: false,
      zingfitLoading: false,
      subscriptions: [],
      customer_url: '',
    };
  },
  created() {
    this.fetchBilling();
    this.fetchAdminBilling();
  },
  methods: {
    zingfitFree() {
      this.zingfitLoading = true;
      api
        .markAsZingfitFree()
        .then((response) => {
          this.zingfitLoading = false;
          this.$message({ type: 'success', message: response });
        })
        .catch((err) => {
          this.zingfitLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    createStripeCustomer() {
      this.$confirm('Are you sure you want to create a Stripe customer?')
        .then(() => {
          const payload = {
            create_stripe: true,
          };
          api
            .enterpriseHelpers(payload)
            .then((response) => {
              this.$message({ type: 'success', message: response });
            })
            .catch((err) => {
              this.$message({ type: 'error', message: err });
            });
        })
        .catch(() => {});
    },
    linkToBrandBot(subscriptionId) {
      this.$confirm(
        `The subscription with ID ${subscriptionId} will be linked to this account and will *mark it as a custom subscription*. Continue?`
      )
        .then(() => {
          const payload = {
            link_stripe: true,
            subscription_id: subscriptionId,
          };
          api
            .enterpriseHelpers(payload)
            .then((response) => {
              this.$message({ type: 'success', message: response });
            })
            .catch((err) => {
              this.$message({ type: 'error', message: err });
            });
        })
        .catch(() => {});
    },
    cancelSubscription(subscriptionId) {
      this.$confirm(
        'This subscription will be set to be cancelled *at the end of the current billing cycle*.',
        'Are you sure?'
      )
        .then(() => {
          const payload = {
            subscription_id: subscriptionId,
          };
          api
            .cancelSubscription(payload)
            .then((response) => {
              this.$message({ type: 'success', message: response });
            })
            .catch((err) => {
              this.$message({ type: 'error', message: err });
            });
        })
        .catch(() => {});
    },
    activate30for30(chargeNow = true) {
      this.isLoadingPromo = true;

      const payload = {
        billing_promo: '30for30',
        charge_now: chargeNow,
      };

      api
        .updateAccount(this.$store.getters.accountContextId, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.isLoadingPromo = false;
        })
        .catch((err) => {
          this.isLoadingPromo = false;
          this.$message({ type: 'error', message: err });
        });
    },
    fetchAdminBilling() {
      api
        .getAdminBilling()
        .then((response) => {
          this.subscriptions = response.subscriptions;
          this.customer_url = response.customer_url;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchBilling() {
      this.loading = true;
      api
        .getBilling()
        .then((response) => {
          this.subscription = response.subscription;
          this.billing_metadata = response.billing_metadata;
          this.tier = response.tier;
          this.billing_contacts = response.billing_contacts;
          this.loading = false;
          this.trial_ends_at = this.subscription.subscription_ends_at;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    changeTrial(event) {
      const target = event.target || event.srcElement;
      target.disabled = true;

      const payload = {
        trial_ends_at: this.trial_ends_at,
      };

      api
        .updateAccount(this.$store.getters.accountContextId, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          target.disabled = false;
          this.$store.dispatch('refreshUser');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}
</style>
