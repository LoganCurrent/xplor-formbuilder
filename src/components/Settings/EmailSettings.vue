<template>
  <div>
    <div class="card">
      <div class="card-header card-header-merged card-header-secondary">
        Email Settings
      </div>
      <div class="card-body email">
        <div class="title">Verified Emails</div>
        <div class="small">
          You are only able to send emails through verified email addresses.
        </div>
        <form @submit.prevent>
          <div class="emails" id="verified-emails">
            <template v-for="email in emails" :key="email.id">
              <div class="email">
                <ApolloPopover position="bottom-middle" display="arrow">
                  <template #trigger>
                    <ApolloIcon
                      :icon="
                        isUnverifiedEmail(email)
                          ? 'triangle-warning'
                          : 'circle-check-1'
                      "
                      :size="18"
                      class="email-icon"
                      aria-hidden="true"
                    />
                  </template>
                  <template #default>
                    <div class="email-popover-content">
                      <p>
                        {{ emailVerficationHelpText(email) }}
                      </p>
                      <ApolloButton
                        v-if="isUnverifiedEmail(email)"
                        variant="secondary"
                        :loading="resendingVerifiedEmailId === email.id"
                        :disabled="resendingVerifiedEmailId != null"
                        @click.prevent="resendVerificationEmail(email)"
                      >
                        Resend verification
                      </ApolloButton>
                    </div>
                  </template>
                </ApolloPopover>

                <span class="email-address-text">{{ email.email }}</span>

                <ApolloTooltip
                  v-if="account_emails_metadata?.from_address?.id !== email.id"
                  :text="getTooltipText(email)"
                >
                  <ApolloButton
                    variant="secondary"
                    :disabled="isUnverifiedEmail(email) || disableField"
                    @click.prevent="() => setDefaultFromAddress(email)"
                    size="sm"
                  >
                    Set as default
                  </ApolloButton>
                </ApolloTooltip>
                <ApolloBadge v-else variant="success" size="small">
                  Default Address
                </ApolloBadge>

                <ApolloIcon
                  class="email-trash"
                  icon="trash"
                  @click.prevent="removeVerifiedEmail(email)"
                  :disabled="
                    account_emails_metadata?.from_address?.id === email.id
                  "
                />
              </div>
            </template>
          </div>
          <ApolloButton
            variant="secondary"
            @click="show_verified_email_modal = true"
            >Add another verified email address</ApolloButton
          >
          <VerifiedEmailModal v-if="show_verified_email_modal" />
        </form>

        <div class="title" style="margin-top: 2.5rem">
          Default Sending Profile
        </div>
        <div class="small">This will populate on all new emails</div>
        <form @submit.prevent v-if="account_emails_metadata">
          <div class="form-group">
            <label>Default From Name</label>
            <ApolloInput
              type="text"
              v-model="account_emails_metadata.from_name"
              placeholder="From Name"
              @update:modelValue="onUpdateSettings"
            />
          </div>

          <div class="form-group">
            <div class="default-sending-helper-label-row">
              <label>Default From Address</label>
              <span class="small bms-field-helper" v-if="disableField">
                (This value can be updated from your BMS - Mariana Tek).
              </span>
              <span class="small bms-field-helper" v-else>
                (This value can be updated in the
                <a href="#verified-emails">Verified Emails</a> section above).
              </span>
            </div>
            <ApolloInput
              type="text"
              :model-value="account_emails_metadata?.from_address?.email"
              placeholder="From Address"
              :disabled="true"
            />
          </div>

          <div class="form-group">
            <div class="default-sending-helper-label-row">
              <label>Default Reply-To</label>
              <span v-if="disableField" class="small bms-field-helper">
                (This value can be updated from your BMS - Mariana Tek).
              </span>
            </div>
            <ApolloInput
              type="text"
              v-model="account_emails_metadata.replyto_address"
              placeholder="Reply-To"
              :disabled="disableField"
              @update:modelValue="onUpdateSettings"
            />
          </div>

          <div class="form-group bb-form-buttons">
            <ApolloButton
              variant="primary"
              @click.stop="saveSettings"
              :disabled="!account_emails_metadata || !settingsHaveChanged"
              >Save</ApolloButton
            >
            <ApolloButton
              variant="secondary"
              @click.stop="applyToItems"
              :loading="loading"
              >Apply to Existing Items</ApolloButton
            >
          </div>
        </form>
      </div>
    </div>
    <div class="card" v-if="account_emails_metadata">
      <div class="card-header card-header-merged card-header-secondary">
        Footer Settings
      </div>
      <div class="card-body">
        <form @submit.prevent>
          <div class="form-group">
            <label>Company Name</label>
            <ApolloInput
              type="text"
              v-model="account_emails_metadata.name_footer"
            />
          </div>
        </form>
        <div class="title" style="margin-top: 1.5rem">Physical Address</div>
        <div class="small">
          CAN-SPAM laws require adding a physical address to every email
        </div>
        <form @submit.prevent>
          <div class="form-group">
            <label>Address 1</label>
            <ApolloInput
              type="text"
              v-model="account.address_1"
              placeholder="Address 1"
            />
          </div>
          <div class="form-group">
            <label>Address 2</label>
            <ApolloInput
              type="text"
              v-model="account.address_2"
              placeholder="Address 2"
            />
          </div>
          <div class="form-group">
            <label>State</label>
            <ApolloInput
              type="text"
              v-model="account.state"
              placeholder="State"
            />
          </div>
          <div class="form-group">
            <label>City</label>
            <ApolloInput
              type="text"
              v-model="account.city"
              placeholder="City"
            />
          </div>
          <div class="form-group">
            <label>Zip Code / Postal Code</label>
            <ApolloInput
              type="text"
              v-model="account.zip_code"
              placeholder="Zipcode"
            />
          </div>
          <div class="form-group">
            <label>Country</label>
            <ApolloSelect
              v-model="account.country"
              style="width: 100%"
              :choices="countryChoices"
            />
          </div>
          <div class="form-group">
            <ApolloButton
              variant="primary"
              @click="saveFooterSettings"
              :disabled="!account_emails_metadata"
              >Save</ApolloButton
            >
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import countries from '@/components/Auth/countries.json';
import EventBus from '@/event-bus';
import VerifiedEmailModal from './VerifiedEmailModal.vue';

export default {
  components: {
    VerifiedEmailModal,
  },
  data() {
    return {
      default_from_email: null,
      emails: [],
      account_emails_metadata: null,
      countries,
      country: '',
      account: this.$store.getters.contextAccount,
      show_verified_email_modal: false,
      loading: false,
      resendingVerifiedEmailId: null,
      settingsHaveChanged: false,
    };
  },
  computed: {
    countryChoices() {
      return this.countries.map((country) => ({
        label: country.label,
        value: country.value,
      }));
    },
    disableField() {
      // Mini HQ (franchise + child) has no MT Sites/Location path for default
      // From email — allow BrandBot editing for those accounts (XPL-1889).
      const isMiniHq =
        this.$store.getters.isHQ &&
        (this.$store.getters.contextAccount?.is_child ?? false);
      return (
        this.$store.getters.featureFlags.disableDefaultEmailEdit &&
        this.$store.getters.isMT &&
        !isMiniHq
      );
    },
  },
  mounted() {
    EventBus.$on('verified_emails_modal.close', () => {
      this.show_verified_email_modal = false;
      this.fetchVerifiedEmails();
    });
  },
  created() {
    this.country = this.countries.filter(
      (c) => c.value === this.account.country
    )[0];
    api
      .getAccountEmailMetadata()
      .then((response) => {
        this.account_emails_metadata = response.account_emails_metadata;

        if (!this.account_emails_metadata) {
          this.$message({
            type: 'error',
            message:
              'No email metadata found, account not setup for email sending.',
          });
        }

        this.fetchVerifiedEmails();
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });
  },
  beforeUnmount() {
    EventBus.$off('verified_emails_modal.close');
  },
  methods: {
    onUpdateSettings() {
      this.settingsHaveChanged = true;
    },
    getTooltipText(email) {
      if (this.isUnverifiedEmail(email)) {
        return 'This email is unverified. Please verify it before setting it as the default from address.';
      }

      if (this.disableField) {
        return 'This value can be updated from your BMS - Mariana Tek.';
      }

      return 'Set as the default from address for all new emails.';
    },
    setDefaultFromAddress(email) {
      this.account_emails_metadata.from_address = email;
      this.saveSettings();
    },
    emailVerficationHelpText(email) {
      if (this.isUnverifiedEmail(email)) {
        return "Unverified, check your inbox for a verification email. If you don't see it, check your spam folder.";
      }
      return 'Verified, ready to use as a default from address.';
    },
    isUnverifiedEmail(email) {
      if (!email || typeof email !== 'object') {
        return false;
      }

      return !email.confirmed;
    },
    applyToItems() {
      this.$confirm(
        'Are you sure you want to apply your new Default Sending Profile to all existing Campaign Items?'
      ).then(() => {
        this.loading = true;
        const payload = {
          from_address_id: this.account_emails_metadata.from_address.id,
          from_name: this.account_emails_metadata.from_name,
          replyto_address: this.account_emails_metadata.replyto_address,
        };

        api
          .updateAccountEmailMetadata(this.account_emails_metadata.id, payload)
          .then(() => {
            api
              .applyEmailToItems()
              .then((response) => {
                this.loading = false;
                this.$message({ type: 'success', message: response });
              })
              .catch((err) => {
                this.loading = false;
                this.$message({ type: 'error', message: err });
              });
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      });
    },
    /**
     * Metadata stores from_address as a string; the UI needs the matching verified row (with id).
     * Strict === fails on casing/whitespace differences and yields undefined from_address_id on save,
     * which triggers findOrFail(null) on the API.
     */
    normalizeEmailForMatch(value) {
      if (value == null || value === '') {
        return '';
      }
      let s = '';
      if (typeof value === 'string') {
        s = value;
      } else if (value.email != null) {
        s = value.email;
      }
      return String(s).trim().toLowerCase();
    },
    matchMetadataFromAddressToVerifiedRow(emails, metadata) {
      if (!metadata || !emails?.length) {
        return undefined;
      }
      const target = this.normalizeEmailForMatch(
        metadata.from_address?.email ?? metadata.from_address
      );
      if (!target) {
        return (
          emails.find((e) => e.is_default) ??
          emails.find((e) => e.confirmed) ??
          emails[0]
        );
      }
      const exact = emails.find(
        (e) => this.normalizeEmailForMatch(e.email) === target
      );
      if (exact) {
        return exact;
      }
      return (
        emails.find((e) => e.is_default) ??
        emails.find((e) => e.confirmed) ??
        emails[0]
      );
    },
    fetchVerifiedEmails() {
      api
        .getVerifiedEmails(true)
        .then((response) => {
          this.emails = response.emails;

          if (this.account_emails_metadata) {
            this.account_emails_metadata.from_address =
              this.matchMetadataFromAddressToVerifiedRow(
                this.emails,
                this.account_emails_metadata
              );
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    resendVerificationEmail(email) {
      if (!email?.id) {
        return;
      }
      this.resendingVerifiedEmailId = email.id;
      api
        .resendVerifiedEmail(email.id)
        .then((response) => {
          this.$message({
            type: 'success',
            message: response.message ? response : 'Verification email sent.',
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.resendingVerifiedEmailId = null;
        });
    },
    removeVerifiedEmail(email) {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to remove this verified email?')) {
        return;
      }

      api
        .deleteVerifiedEmails(email.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.fetchVerifiedEmails();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveSettings() {
      const payload = {
        from_address_id: this.account_emails_metadata?.from_address?.id,
        from_name: this.account_emails_metadata?.from_name,
        replyto_address: this.account_emails_metadata?.replyto_address,
      };

      api
        .updateAccountEmailMetadata(this.account_emails_metadata?.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.settingsHaveChanged = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveFooterSettings() {
      const payload = {
        address_1: this.account.address_1,
        address_2: this.account.address_2,
        state: this.account.state,
        city: this.account.city,
        zip_code: this.account.zip_code,
        country: this.account.country,
        name_footer: this.account_emails_metadata.name_footer,
      };

      api
        .updateAccount(this.account.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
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
.card-body .title {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.43;
  color: rgb(29, 54, 75);
  margin-bottom: 0.25rem;
}

.card-body .title:last-child {
  margin-top: 2.5rem;
}

form {
  max-width: 50%;
}

.card-body.email form {
  margin-top: 1.5rem;
}

.emails {
  margin-top: 1.5rem;
  margin-bottom: 1rem;
  scroll-margin-top: 260px;

  ::v-deep(.xpl-popover) {
    display: block;
  }
}

.emails .email {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-left: 1rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  padding-right: 1rem;
  border: solid 1px rgb(231, 238, 245);
  font-size: 0.875rem;
  line-height: 1.43;
  min-height: 50px;
  color: rgb(51, 51, 51);
  margin-bottom: 0.5rem;
  width: 100%;

  xpl-icon {
    cursor: pointer;
    transition: all 0.2s ease-in-out;
  }

  xpl-icon[icon='triangle-warning'] {
    flex-shrink: 0;
    color: rgb(217, 119, 6);
  }

  xpl-icon[icon='circle-check-1'] {
    flex-shrink: 0;
    color: rgb(22, 163, 74);
  }

  xpl-icon[icon='trash']:hover {
    color: var(--xpl-color-red-500);
  }

  xpl-icon[disabled='true'] {
    cursor: not-allowed;
    opacity: 0.5;
    pointer-events: none;
  }

  :deep(.xpl-tooltip-container .xpl-button--neutral) {
    display: none;
  }

  &:hover :deep(.xpl-tooltip-container .xpl-button--neutral) {
    display: block;
  }
}

.email-address-text {
  font-weight: 600;
  word-break: break-all;
  flex-grow: 1;
}

.email-popover-content {
  min-width: 20rem;
  text-align: center;

  p:last-child {
    margin-bottom: 0;
  }
}

.emails .email-trash :deep(xpl-icon) {
  cursor: pointer;
  color: rgb(139, 155, 172);
}

.card + .card {
  margin-top: 2.5rem;
}

.default-sending-helper-label-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}

.default-sending-helper-label-row label {
  margin-bottom: 0;
}

.bms-field-helper {
  font-weight: 400;
}
</style>
