<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            New Saved Link
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <BBForm @submit.prevent>
              <BBFormItem>
                <label>Name</label>
                <ApolloInput
                  type="text"
                  v-model.trim="name"
                  placeholder="Name"
                />
              </BBFormItem>
              <BBFormItem>
                <label>URL</label>
                <ApolloInput type="text" v-model.trim="url" placeholder="URL" />
              </BBFormItem>
            </BBForm>
          </div>
          <div class="modal-footer">
            <span></span>
            <ApolloButton
              variant="primary"
              :disabled="!url || !name"
              @click.prevent="createSavedLink"
              :loading="loading"
              >Create</ApolloButton
            >
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  data() {
    return {
      loading: false,
      name: '',
      url: '',
    };
  },
  methods: {
    closeModal() {
      EventBus.$emit('new_saved_link_modal.close');
    },
    createSavedLink() {
      const payload = {
        type: 'link',
        link_name: this.name,
        link: this.url,
      };

      this.loading = true;
      api
        .saveSavedLinks(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response.message });
          this.closeModal();
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
