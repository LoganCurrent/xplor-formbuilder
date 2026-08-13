import * as api from '@/api';
import EventBus from '@/event-bus';

/**
 * Shared checkout settings logic for checkout flow (HQ and Child).
 * Expects component to have: settings, fieldErrors, redirectUrlError,
 * redirectMergeTags, checkoutflow, validateField, validateRedirectUrl.
 */
export default {
  methods: {
    saveVanity() {
      this.validateField(this.settings.vanity, 'vanity');
      if (this.settings.redirect) {
        this.validateField(this.settings.link, 'link');
        this.validateRedirectUrl(this.settings.link, this.redirectMergeTags);
      }

      const hasError =
        this.fieldErrors.vanity ||
        (this.settings.redirect &&
          (this.fieldErrors.link || this.redirectUrlError));
      if (hasError) {
        return;
      }

      this.settings.vanitySaving = true;
      const payload = {
        settings: {
          vanity: this.settings.vanity,
          redirect: this.settings.redirect,
          link: this.settings.link,
          success: this.settings.success,
        },
      };

      api
        .updateCheckoutFlow(payload, this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.settings.vanitySaving = false;
          EventBus.$emit('checkoutflow.refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.settings.vanitySaving = false;
        });
    },
  },
};
