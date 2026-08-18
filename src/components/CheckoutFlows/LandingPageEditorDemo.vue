<template>
  <CheckoutTemplateEditDesign
    :checkoutflow="checkoutflow"
    :template="template"
    demo-mode
  />
</template>
<script>
import CheckoutTemplateEditDesign from './CheckoutTemplateEditDesign.vue';
import {
  DEMO_LANDING_PAGE_CHECKOUT_FLOW,
  DEMO_LANDING_PAGE_TEMPLATE,
} from './landingPageEditorDemo.fixture';

export default {
  name: 'LandingPageEditorDemo',
  components: {
    CheckoutTemplateEditDesign,
  },
  data() {
    return {
      checkoutflow: DEMO_LANDING_PAGE_CHECKOUT_FLOW,
      template: DEMO_LANDING_PAGE_TEMPLATE,
    };
  },
};
</script>
