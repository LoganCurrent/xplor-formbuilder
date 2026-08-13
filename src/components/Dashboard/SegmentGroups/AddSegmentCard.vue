<template>
  <div class="segment-card" :class="{ 'is-open': modalOpened }">
    <div
      v-if="modalOpened"
      class="xpl-data-card segment-card__modal"
      v-loading="loading"
    >
      <form @submit.prevent>
        <div class="form-group">
          <div class="form-header">
            <label>Add segment</label>
            <ApolloIcon
              icon="xmark"
              class="segment-card__close-icon"
              @click="closeModal"
            />
          </div>
          <p class="form-description">
            Select an existing segment to add to this segment group or create
            new segment.
          </p>
          <ApolloFilterableSelect
            v-model="segment"
            :choices="segmentChoices"
            placeholder="Choose an option"
            value-key="uuid"
            @input="addSegmentToGroup"
          />
        </div>
        <a class="create-link" href="/contacts/lists" target="_blank">
          Create new segment
          <span>
            <ApolloIcon icon="arrow-up-right-from-square" :size="16" />
          </span>
        </a>
      </form>
    </div>

    <div class="segment-card__add-button" v-else @click="openModal">
      <ApolloIcon icon="plus" class="segment-card__icon" />
    </div>
  </div>
</template>

<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
export default {
  props: ['group_id'],
  data() {
    return {
      contact_lists: [],
      modalOpened: false,
      segment: null,
      loading: false,
    };
  },
  computed: {
    segmentChoices() {
      return this.contact_lists.filter(this.getFiltered).map((l) => ({
        label:
          l.all != null
            ? `${l.name} (${this.$filters.prettyNumber(l.all)})`
            : l.name,
        value: l,
      }));
    },
  },
  mounted() {
    api
      .getContactLists()
      .then((response) => {
        this.contact_lists = response.contact_lists.filter(this.getFiltered);
      })
      .catch(() => {
        this.$message({ type: 'error', message: 'Failed to fetch segments.' });
      });
  },
  methods: {
    openModal() {
      this.modalOpened = true;
    },
    closeModal() {
      this.modalOpened = false;
    },
    addSegmentToGroup() {
      this.loading = true;
      const payload = {
        tag_id: this.group_id,
        contact_list_id: this.segment.id,
      };
      return api
        .linkListToGroupWithResponse(payload)
        .then((res) => {
          this.$message({ type: 'success', message: res.message });
          this.contact_lists = this.contact_lists.filter(
            (item) => item.id !== this.segment.id
          );
          this.segment = null;
          EventBus.$emit('segment.linked_with_group', res.contact_list);
          this.closeModal();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    getFiltered(contact_list) {
      return contact_list.tag_id != this.group_id;
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_new_main.scss';
.segment-card {
  background-color: transparent;
  border-radius: 10px;
  border: 3px dashed var(--xpl-color-purple-600);
  min-height: 420px;
  transition: opacity 200ms;
  &.is-open {
    background-color: white;
    justify-content: center;
    align-items: flex-start;
  }
  &:not(.is-open) {
    opacity: 0.3;
  }
  &:hover:not(.is-open) {
    opacity: 1;
    background-color: var(--xpl-color-purple-50);
  }
  &__add-button {
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
  }
  &__icon {
    height: 2.5rem;
    color: var(--xpl-color-purple-600);
    transition: opacity 300ms;
    cursor: pointer;
  }
  &__modal {
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
    border: none;
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 10px;
      .form-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        label {
          margin: 0;
          font-size: 1.05rem;
          font-weight: 500;
        }
      }
      .form-description {
        color: var(--xpl-color-gray-600);
      }
    }
    .create-link {
      color: var(--xpl-color-secondary-lm);
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;

      display: flex;
      align-items: center;
      gap: 5px;
      &:hover {
        opacity: 0.8;
      }
    }
  }
  &__close-icon {
    height: 15px;
    opacity: 0.8;
    cursor: pointer;
    &:hover {
      opacity: 1;
    }
  }
}
.option-description {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  .option-title {
    font-weight: 500;
  }
  .option-count {
    color: var(--xpl-color-gray-600);
  }
}
</style>
