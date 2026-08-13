<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Tag Management
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <label v-if="action === 'tag'"
                  >Choose the tags you wish to <strong>add</strong> to the
                  selected contacts</label
                >
                <label v-if="action === 'untag'"
                  >Choose the tags you wish to <strong>remove from</strong> the
                  selected contacts</label
                >
                <ApolloFilterableSelect
                  v-model="selected_tags"
                  :choices="tagChoices"
                  placeholder="Search tags"
                  value-key="id"
                  mode="multi"
                  creatable
                  create-label="Create tag"
                  @create="createTag"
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
              :disabled="!selected_tags.length"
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
      selected_tags: [],
      tags: [],
    };
  },
  computed: {
    tagChoices() {
      return this.tags.map((t) => ({ label: t.name, value: t }));
    },
  },
  created() {
    api
      .getCustomTags()
      .then((response) => {
        this.tags = response.tags;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });
  },
  methods: {
    save(event) {
      const target = event.target || event.srcElement;
      target.disabled = true;
      target.innerHTML = 'Loading...';

      const payload = {
        action: this.action,
        contact_list_id: this.contactListId,
        all_contacts: this.allContacts,
        contact_ids: this.contacts.map((c) => c.id),
        tag_ids: this.selected_tags.map((t) => t.id),
      };

      api
        .addContactCustomTagMass(payload)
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
    },
    closeModal() {
      EventBus.$emit('mass_tag_modal.close');
    },
    createTag(tag) {
      if (this.action === 'untag') {
        this.$message({
          type: 'error',
          message: 'A newly created tag cannot be removed from contacts.',
        });
        return;
      }

      const payload = {
        type: 'brandbot',
        name: tag,
        id: Math.floor(Math.random() * 10000000),
      };

      api
        .addCustomTag(payload)
        .then((response) => {
          this.selected_tags.push(response.tag);
          this.tags.push(response.tag);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.modal .modal-content .modal-body {
  overflow-y: visible;
}
</style>
