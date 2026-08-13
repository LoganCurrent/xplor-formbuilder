<template>
  <div>
    <BbCard>
      <div class="v2__heading">Landing Page Settings</div>
      <div class="display-caption" style="margin-bottom: 1.5rem">
        These defaults will be used when building out your Landing Pages.
      </div>
      <BBForm @submit.prevent>
        <BBFormItem>
          <label for="currency">Currency</label>
          <div>
            <ApolloSelect
              v-model="settings.currency"
              filterable
              placeholder="Currency"
              style="width: 100%"
              :choices="currencyChoices"
            />
          </div>
        </BBFormItem>
        <BBFormItem>
          <label for="help_phone">Help Phone Number</label>
          <ApolloInput
            v-model.trim="settings.help_phone"
            id="help_phone"
            placeholder="Help Phone Number"
          />
        </BBFormItem>
        <BBFormItem>
          <label for="help_email">Help Email</label>
          <ApolloInput
            type="email"
            v-model.trim="settings.help_email"
            id="help_email"
            placeholder="Help Phone Number"
            @change="(value) => validateField(value, 'help_email')"
            :error="fieldErrors.help_email"
          />
        </BBFormItem>
        <BBFormItem>
          <label for="liability_text">Liability Waiver</label>
          <ApolloInput
            multiline
            v-model="settings.liability_text"
            id="liability_text"
            @change="(value) => validateField(value, 'liability_text')"
            :error="fieldErrors.liability_text"
          />
        </BBFormItem>
        <div class="bb-row">
          <div class="bb-col" style="width: 50%">
            <BBFormItem>
              <label>Default Navbar Logo</label>
              <ApolloInputFile
                ref="navbarLogo"
                accept="image/*"
                :http-request="changeLogo"
              >
                <ApolloButton size="sm" variant="secondary"
                  >Change Logo</ApolloButton
                >
              </ApolloInputFile>
            </BBFormItem>
          </div>
          <div class="bb-col" style="width: 50%">
            <BBFormItem>
              <label for="logo_width">Logo Width</label>
              <ApolloInput
                type="number"
                v-model.trim="settings.logo_width"
                id="logo_width"
              />
            </BBFormItem>
          </div>
        </div>
        <div class="bb-row">
          <div class="bb-col" style="width: 50%">
            <BBFormItem>
              <label>Buy Button Color</label>
              <div>
                <ApolloInputColor
                  v-model="settings.buy_button"
                  @change="(value) => validateField(value, 'buy_button')"
                  :error="fieldErrors.buy_button"
                />
              </div>
            </BBFormItem>
          </div>
          <div class="bb-col">
            <BBFormItem>
              <label>Page Background Color</label>
              <div>
                <ApolloInputColor
                  v-model="settings.background_color"
                  @change="(value) => validateField(value, 'background_color')"
                  :error="fieldErrors.background_color"
                />
              </div>
            </BBFormItem>
          </div>
        </div>
        <BBFormItem>
          <ApolloButton
            variant="primary"
            @click.stop="save"
            :disabled="!isFormValid"
            >Save</ApolloButton
          >
        </BBFormItem>
      </BBForm>
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';
import currencies from '@/components/Auth/currencies.json';

export default {
  computed: {
    currencyChoices() {
      return this.currencies.map((currency) => ({
        label: `${currency.currency} (${currency.code})`,
        value: currency.code,
      }));
    },
    isFormValid() {
      return (
        !this.fieldErrors.liability_text &&
        !this.fieldErrors.buy_button &&
        !this.fieldErrors.help_email &&
        !this.fieldErrors.background_color &&
        this.settings.liability_text &&
        this.settings.buy_button &&
        this.settings.help_email &&
        this.settings.background_color
      );
    },
  },
  data() {
    return {
      currencies,
      settings: {
        currency: this.$store.state.user.current_account.currency,
        buy_button:
          this.$store.state.user.current_account.account_emails_metadata
            ?.lp_button_color,
        background_color:
          this.$store.state.user.current_account.account_emails_metadata
            ?.lp_page_color,
        help_email:
          this.$store.state.user.current_account.account_emails_metadata
            ?.lp_email,
        help_phone:
          this.$store.state.user.current_account.account_emails_metadata
            ?.lp_phone,
        liability_text: this.$store.state.user.current_account.liability_waiver,
        logo_width: this.$store.state.user.current_account
          .account_emails_metadata?.lp_logo_width
          ? this.$store.state.user.current_account.account_emails_metadata.lp_logo_width.replace(
              'px',
              ''
            )
          : null,
      },
      rules: {
        liability_text: [
          {
            message: 'Please fill out your Liability Waiver',
            validator: (value) => !!value,
          },
        ],
        buy_button: [
          {
            message: 'Please choose a default color',
            validator: (value) => !!value,
          },
        ],
        help_email: [
          {
            message: 'Please choose a valid default email',
            validator: (value) =>
              value &&
              /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value),
          },
        ],
        background_color: [
          {
            message: 'Please choose a default background color',
            validator: (value) => !!value,
          },
        ],
      },
      fieldErrors: {
        liability_text: '',
        buy_button: '',
        help_email: '',
        background_color: '',
      },
    };
  },
  methods: {
    validateField(value, field) {
      const rules = this.rules[field];
      const failedRule = rules.find((rule) => !rule.validator(value));
      this.fieldErrors[field] = failedRule ? failedRule.message : '';
    },
    changeLogo(payload) {
      const formData = new FormData();
      formData.append('lp_logo', payload.file, payload.file.name);

      api
        .uploadDefaultCheckoutFlow(formData)
        .then((response) => {
          this.$store.dispatch('refreshUser').then(() => {
            this.$message({ type: 'success', message: response });
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    save() {
      // Validate all fields before saving
      this.validateField(this.settings.liability_text, 'liability_text');
      this.validateField(this.settings.buy_button, 'buy_button');
      this.validateField(this.settings.help_email, 'help_email');
      this.validateField(this.settings.background_color, 'background_color');

      if (!this.isFormValid) {
        return;
      }

      const account = this.$store.state.user.current_account;

      const payload = {
        liability_waiver: this.settings.liability_text,
        lp_phone: this.settings.help_phone,
        lp_email: this.settings.help_email,
        lp_button_color: this.settings.buy_button,
        lp_page_color: this.settings.background_color,
        currency: this.settings.currency,
      };

      if (this.settings.logo_width) {
        payload.lp_logo_width = `${this.settings.logo_width}px`;
      }

      api
        .updateAccount(account.id, payload)
        .then((response) => {
          this.$store.dispatch('refreshUser').then(() => {
            this.$message({ type: 'success', message: response.message });
          });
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
}

.emails .email {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-left: 1rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  padding-right: 1rem;
  border: solid 1px rgb(231, 238, 245);
  font-size: 0.875rem;
  line-height: 1.43;
  color: rgb(51, 51, 51);
  margin-bottom: 0.5rem;
}

.emails .email :deep(xpl-icon) {
  cursor: pointer;
  color: rgb(139, 155, 172);
}

.card + .card {
  margin-top: 2.5rem;
}
</style>
