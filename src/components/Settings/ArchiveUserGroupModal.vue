<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="archive-modal-header">
            <ApolloIcon icon="triangle-warning" class="warning-icon" />
            Archive User Group
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="archive-modal-body">
            <p>
              Are you sure you want to archive the
              <strong>{{ group.name }}</strong> user group? Archiving this user
              group will remove it from:
            </p>
            <ul>
              <li>• All child accounts</li>
              <li>
                • All task configurations in HQ and Child account automations
              </li>
              <li>• All current task assignments in HQ and Child accounts</li>
            </ul>
          </div>
          <div class="archive-modal-footer">
            <button
              type="button"
              class="xpl-button xpl-button--secondary"
              @click.stop="closeModal"
            >
              Cancel
            </button>
            <button
              type="button"
              class="xpl-button xpl-button--danger"
              @click.stop="archiveGroup"
              :disabled="isArchiving"
            >
              {{ isArchiving ? 'Archiving...' : 'Archive' }}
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
  props: ['group'],
  data() {
    return {
      isArchiving: false,
    };
  },
  methods: {
    archiveGroup() {
      this.isArchiving = true;

      return api
        .archiveUserGroup(this.group.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.closeModal();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.isArchiving = false;
        });
    },
    closeModal() {
      EventBus.$emit('archive_user_group.close');
    },
  },
};
</script>

<style lang="scss" scoped>
.archive-modal-header {
  display: flex;
  align-items: center;
  padding: 1rem 1.5rem;
  font-weight: 600;
  font-size: 1.125rem;

  .warning-icon {
    color: #dc3545;
    margin-right: 0.75rem;
    font-size: 1.5rem;
  }

  .btn-close-wrapper {
    margin-left: auto;
    cursor: pointer;
  }
}

.archive-modal-body {
  padding: 1.5rem;
  letter-spacing: normal;

  p {
    margin-bottom: 1rem;
    color: #212529;
  }

  ul {
    list-style-type: none;
    padding-left: 0;
    margin: 0;

    li {
      margin-bottom: 0.5rem;
      color: #212529;

      &:last-child {
        margin-bottom: 0;
      }
    }
  }
}

.archive-modal-footer {
  padding: 1rem 1.5rem;
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.xpl-button {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-weight: 500;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.2s ease;

  &--secondary {
    background-color: #fff;
    border-color: #ced4da;
    color: #212529;

    &:hover {
      background-color: #f8f9fa;
      border-color: #ced4da;
    }
  }

  &--danger {
    background-color: #dc3545;
    border-color: #dc3545;
    color: white;

    &:hover {
      background-color: #c82333;
      border-color: #bd2130;
    }

    &:disabled {
      background-color: #dc3545;
      border-color: #dc3545;
      opacity: 0.65;
      cursor: not-allowed;
    }
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter,
.fade-leave-to {
  opacity: 0;
}
</style>
