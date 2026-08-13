<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="header">
            Create New Tag
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <div class="info-text">
              <ApolloIcon icon="circle-info" />
              To map a tag we need to first create the tag in this HQ account
            </div>
            <span @keyup.enter="createTag"
              ><ApolloInput type="text" v-model="name" placeholder=" Tag Name"
            /></span>
            <p>
              Do you want to create and auto map this tag in all child accounts?
            </p>
            <div class="btn-color-mode-switch">
              <input
                type="checkbox"
                v-model="franchise"
                name="switch"
                id="switch"
              />
              <label
                for="switch"
                data-on="No"
                data-off="Yes"
                class="btn-color-mode-switch-inner"
              ></label>
            </div>
          </div>
          <div class="footer">
            <ApolloButton @click="closeModal">Cancel</ApolloButton>
            <ApolloButton
              variant="primary"
              ref="create"
              :disabled="!name || name.length < 2"
              @click.prevent="createTag"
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
      franchise: true,
    };
  },
  methods: {
    closeModal() {
      EventBus.$emit('new_tag_modal_mapping.close');
    },
    async createTag() {
      const payload = {
        name: this.name,
        // The design has false on opposite side so we need to invert the save value.
        franchise: !this.franchise,
      };
      this.loading = true;
      try {
        const response = await api.addCustomTag(payload);
        EventBus.$emit('new_tag_modal_mapping.save', {
          name: response.tag.name,
          type_id: response.tag.id,
        });
        this.$message({ type: 'success', message: response.message });
        this.closeModal();
        this.loading = false;
      } catch (err) {
        this.loading = false;
        this.$message({ type: 'error', message: err });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.footer {
  text-align: right;
  font-size: 0.875rem;
  padding: 16px;
}
.header {
  display: flex;
  justify-content: space-between;
  padding: 16px;
  font-weight: 600;
  font-size: 20px;
  line-height: 28px;
  color: #272431;
  border-bottom: #e1e2e8 1px solid;
  border-radius: 4px;
}
.btn-close-wrapper {
  background-color: white;
}
.modal-dialog {
  margin-top: 15vh;
}
:deep(xpl-icon) {
  color: #272431;
}
.info-text {
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  letter-spacing: 0em;
  text-align: left;
  padding-bottom: 16px;
}
.modal-content {
  width: 600px;
  border-radius: 4px;
}
.modal-body {
  padding: 16px;
  p {
    font-size: 14px;
    font-weight: 400;
    line-height: 20px;
    margin: 1rem 0 0 0;
  }
}

//   switch

.btn-color-mode-switch {
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}
input[type='checkbox'] {
  width: 0;
  height: 0;
  visibility: hidden;
}

label {
  display: block;
  height: 42px;
  width: 114px;
  background-color: #ffff;
  border-radius: 22px;
  border: #e1e2e8 1px solid;
  position: relative;
  cursor: pointer;
  transition: 0.5s;
  margin: 0;
}

label::after {
  height: 32px;
  width: 53px;
  background-color: #6923f4;
  position: absolute;
  border-radius: 70px;
  top: 4px;
  left: 4px;
  transition: 0.5s;
}

input:checked + label:after {
  left: calc(100% - 4px);
  transform: translateX(-100%);
}

label.btn-color-mode-switch-inner:before {
  content: attr(data-on);
  position: absolute;
  top: 12px;
  right: 20px;
}

label.btn-color-mode-switch-inner:after {
  content: attr(data-off);
  position: absolute;
  top: 4px;
  right: 4px;
  text-align: center;
  padding: 8px 0px;
  color: #ffff;
}

.btn-color-mode-switch
  input[type='checkbox']:checked
  + label.btn-color-mode-switch-inner:after {
  content: attr(data-on);
  background: #6923f4;
}

.btn-color-mode-switch
  input[type='checkbox']:checked
  + label.btn-color-mode-switch-inner:before {
  content: attr(data-off);
  top: 12px;
  left: 20px;
}
</style>
