<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Choose Children Accounts
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <label>Add Children Accounts</label>
                <ApolloFilterableSelect
                  v-model="selected_children"
                  :choices="childrenChoices"
                  placeholder="Children Accounts"
                  value-key="id"
                  mode="multi"
                />
              </div>

              <div class="form-group">
                <button
                  type="button"
                  class="xpl-button xpl-button--secondary"
                  @click="selected_children = children"
                >
                  Add all children accounts
                </button>
              </div>

              <div class="form-group">
                <ApolloCheckbox v-model="all_editable">
                  Mark all as editable
                </ApolloCheckbox>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click="save"
              :disabled="!selected_children.length"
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
  props: ['scheduledEmailId'],
  data() {
    return {
      all_editable: true,
      selected_children: [],
      children: [],
    };
  },
  computed: {
    childrenChoices() {
      return this.children.map((c) => ({ label: c.name, value: c }));
    },
  },
  created() {
    this.fetchChildren();
  },
  methods: {
    fetchChildren() {
      api
        .getChildrenAccounts()
        .then((response) => {
          this.children = response.children;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    closeModal() {
      EventBus.$emit('subaccounts.modal_close');
    },
    save() {
      const payload = {
        scheduled_email_id: this.scheduledEmailId,
        subaccount_ids: this.selected_children.map((sc) => sc.id),
        editable: this.all_editable,
      };

      api
        .scheduledEmailLinkChildren(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.closeModal();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.icon {
  margin-right: 0.5rem;
}
</style>
