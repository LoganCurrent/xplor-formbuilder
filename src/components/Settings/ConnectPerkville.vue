<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Connect to Perkville
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <BBForm>
              <BBFormItem>
                <label>Perkville Business ID</label>
                <ApolloInput v-model="business_id" placeholder="Business ID" />
              </BBFormItem>
              <BBFormItem>
                <ApolloButton
                  variant="primary"
                  :disabled="!business_id"
                  @click.stop="connectPerkville"
                  >Connect</ApolloButton
                >
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: ['accountId'],
  data() {
    return {
      business_id: null,
    };
  },
  methods: {
    closeModal() {
      EventBus.$emit('connect_perkville.close');
    },
    connectPerkville() {
      this.closeModal();
    },
  },
};
</script>
