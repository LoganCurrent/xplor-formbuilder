<template>
  <div>
    <CheckoutSettingsHQ
      v-if="$store.getters.isHQ && activeVendor === 'marianatek'"
      :checkoutflow="checkoutflow"
    />
    <CheckoutSettingsChild :checkoutflow="checkoutflow" v-else />
  </div>
</template>
<script>
import CheckoutSettingsChild from './CheckoutSettingsChild.vue';
import CheckoutSettingsHQ from './CheckoutSettingsHQ.vue';

export default {
  props: ['checkoutflow'],
  components: {
    CheckoutSettingsChild,
    CheckoutSettingsHQ,
  },
  data() {
    return {
      activeVendor: this.$store.state.user.current_account.active_vendors[0],
    };
  },
};
</script>
