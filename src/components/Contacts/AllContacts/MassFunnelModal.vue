<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Funnel Management
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <label v-if="action === 'add'"
                  >Choose the Funnel Stage you wish to <strong>add</strong> the
                  selected contacts to</label
                >
                <label v-if="action === 'remove'"
                  >Choose the Funnel Stage you wish to
                  <strong>remove</strong> the selected contacts from</label
                >
                <ApolloFilterableSelect
                  v-model="selected_funnel"
                  :choices="funnelChoices"
                  placeholder="Select Funnel Stage"
                  value-key="id"
                />
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click.stop="save"
              :disabled="!selected_funnel"
            >
              Save
            </button>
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
  props: ['action', 'contacts', 'allContacts', 'contactListId'],
  data() {
    return {
      selected_funnel: null,
      funnels: [],
    };
  },
  computed: {
    funnelChoices() {
      return this.funnels.map((f) => ({ label: f.stage, value: f }));
    },
  },
  created() {
    this.fetchFunnels();
  },
  methods: {
    fetchFunnels() {
      api
        .funnelsWithStages()
        .then((response) => {
          this.funnels = response.funnels;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    save(event) {
      const target = event.target || event.srcElement;
      target.disabled = true;
      target.innerHTML = 'Loading...';

      const payload = {
        contact_list_id: this.contactListId,
        all_contacts: this.allContacts,
        contact_id: this.contacts.map((c) => c.id),
        stage_id: this.selected_funnel.id,
      };

      if (this.action === 'add') {
        api
          .addContactToFunnel(payload)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            target.disabled = false;
            this.closeModal();
          })
          .catch((err) => {
            target.disabled = false;
            target.innerHTML = 'Save';
            this.$message({ type: 'error', message: err });
          });
      } else {
        api
          .removeContactFromFunnel(payload)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            target.disabled = false;
            this.closeModal();
          })
          .catch((err) => {
            target.disabled = false;
            target.innerHTML = 'Save';
            this.$message({ type: 'error', message: err });
          });
      }
    },
    closeModal() {
      EventBus.$emit('mass_funnel_modal.close');
    },
  },
};
</script>
<style lang="scss" scoped>
.modal .modal-content .modal-body {
  overflow-y: visible;
}
</style>
