<template>
  <div class="merge-tag-selector">
    <ApolloButton
      variant="secondary"
      v-if="!showRecipientMergeTags"
      @click="
        () => {
          showRecipientMergeTags = true;
          mergeTagDropdownOpen = true;
        }
      "
      :disabled="disabled"
    >
      <ApolloIcon icon="plus" />
      Add Emails from Merge Tags
    </ApolloButton>
    <div v-else v-click-away="onClickOutside" class="merge-tags-wrapper">
      <div
        class="selected-merge-tags"
        @click="
          () => {
            mergeTagDropdownOpen = !mergeTagDropdownOpen;
          }
        "
      >
        <div class="tag-icon"><ApolloIcon icon="tag" /></div>
        <div v-if="!localMergeTags?.length" class="select-help-text">
          Select Merge Tag(s)
        </div>
        <div v-else class="selected-tags-list">
          <div
            v-for="(selectedTag, index) in localMergeTags"
            :key="selectedTag"
          >
            [%{{ selectedTag }}%]<span
              v-if="index !== localMergeTags.length - 1"
              >,</span
            >
          </div>
        </div>
        <div class="chevron-icons">
          <ApolloIcon icon="chevron-up" v-if="mergeTagDropdownOpen" />
          <ApolloIcon icon="chevron-down" v-else />
        </div>
      </div>
      <ApolloDropdown
        v-if="mergeTagDropdownOpen"
        :isOpen="true"
        :closeOnSelect="false"
        v-click-away="onClickOutside"
        :disabled="disabled"
      >
        <ApolloDropdownOption
          v-for="tag in availableMergeTags"
          :key="tag.value"
          :onClick="
            () => {
              selectMergeTag(tag);
            }
          "
        >
          <div class="option">
            <span>{{ tag.label }}</span>
            <ApolloCheckbox :model-value="isTagChecked(tag.value)" />
          </div>
        </ApolloDropdownOption>
      </ApolloDropdown>
      <div class="delete-icon">
        <ApolloIcon icon="trash" :size="20" @click="clearMergeTags" />
      </div>
    </div>
  </div>
</template>

<script>
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';

export default {
  name: 'MergeTagSelector',
  components: {
    ApolloIcon,
    ApolloButton,
    ApolloDropdown,
    ApolloDropdownOption,
    ApolloCheckbox,
  },
  emits: ['merge-tags-change'],
  props: {
    mergeTags: {
      type: Array,
      default: () => [],
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      localMergeTags: [...this.mergeTags],
      showRecipientMergeTags: Boolean(this.mergeTags.length),
      mergeTagDropdownOpen: false,
    };
  },
  watch: {
    mergeTags: {
      handler(newVal) {
        this.localMergeTags = [...newVal];
      },
      deep: true,
    },
  },
  computed: {
    availableMergeTags() {
      const currentAccount = this.$store.getters.contextAccount;
      return currentAccount && currentAccount.merge_tags
        ? currentAccount.merge_tags
            .filter((tag) => (currentAccount.franchise ? tag.franchise : true))
            .map((tag) => ({
              label: tag.label,
              value: tag.identifier,
              content: tag.value,
            }))
        : [];
    },
  },
  methods: {
    onClickOutside() {
      this.mergeTagDropdownOpen = false;
    },
    isTagChecked(identifier) {
      return Boolean(this.localMergeTags.find((tag) => tag === identifier));
    },
    selectMergeTag(tag) {
      const identifier = tag.value;
      const content = tag.content;

      if (content && content.trim()) {
        const emails = content
          .split(',')
          .map((email) => email.trim())
          .filter((email) => email);

        if (emails.length === 0) {
          this.$message({
            type: 'error',
            message: `Merge tag "${tag.label}" has no valid email addresses`,
          });
          return;
        }

        const invalidEmails = emails.filter(
          (email) => !this.isValidEmail(email)
        );

        if (invalidEmails.length > 0) {
          this.$message({
            type: 'error',
            message: `Invalid email(s) in merge tag "${tag.label}": ${invalidEmails.join(', ')}`,
          });
          return;
        }
      }

      const index = this.localMergeTags.indexOf(identifier);

      if (index > -1) {
        this.localMergeTags.splice(index, 1);
      } else {
        this.localMergeTags.push(identifier);
      }
      this.emitChange();
    },
    clearMergeTags() {
      this.localMergeTags = [];
      this.emitChange();
    },
    emitChange() {
      this.$emit('merge-tags-change', this.localMergeTags);
    },
    isValidEmail(email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email.trim());
    },
  },
  mounted() {
    if (this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
      this.showRecipientMergeTags = this.localMergeTags?.length > 0;
    }
  },
};
</script>

<style lang="scss" scoped>
.selected-merge-tags {
  display: flex;
  border-radius: 0.375rem;
  border: 1px solid #e1e2e8;
  cursor: pointer;
  width: 100%;
}

.selected-tags-list {
  display: flex;
  column-gap: 5px;
  flex-wrap: wrap;
  margin-left: 10px;
  align-content: center;
  div {
    flex: 0 0 auto;
  }
}

::v-deep(.xpl-dropdown-option) {
  padding: 0;
}

::v-deep(.xpl-dropdown-option--selected) {
  background-color: white;
  border: none;
}

.delete-icon {
  ::v-deep(xpl-icon) {
    color: #c2210f;
    padding-top: 10px;
    padding-left: 10px;
    cursor: pointer;
  }
}

.select-help-text {
  margin-left: 5px;
  align-content: center;
}

.option {
  padding: 0.75rem;
  display: flex;
  justify-content: space-between;
  width: 100%;
}

.merge-tags-wrapper {
  max-width: 50%;
  display: flex;
  align-items: center;
}

.chevron-icons {
  margin-left: auto;
  padding: 0.75rem;
}

.tag-icon {
  padding: 0.75rem;
}

xpl-dropdown {
  width: calc(50% - 30px);
}

.merge-tag-selector {
  padding-top: 10px;
  position: relative;
}
</style>
