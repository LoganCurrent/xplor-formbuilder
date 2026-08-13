<template>
  <ApolloModal :is-open="isOpen" size="medium" @modalClosed="closeModal">
    <template #title>
      {{ matchedCount }} matched contact{{ matchedCount === 1 ? '' : 's' }}
    </template>
    <template #body>
      <p class="modal-description">
        These contacts share the same phone number as this conversation.
      </p>
      <div
        ref="contactsList"
        class="matched-contacts-list"
        data-testid="matched-contacts-modal-list"
      >
        <div
          v-for="contact in contacts"
          :key="contact.uuid"
          class="matched-contact"
        >
          <div class="matched-contact-main">
            {{ contactDisplayName(contact) }}
            <a
              v-if="contact.uuid"
              target="_blank"
              rel="noopener noreferrer"
              :href="'/contacts/' + contact.uuid"
              class="contact-link"
              @click.stop
            >
              <ApolloIcon
                icon="arrow-diagonal-out-2"
                class="icon next-tab-icon"
              />
            </a>
          </div>
          <div class="matched-contact-meta">
            <span v-if="contact.email">{{ contact.email }}</span>
            <span v-if="contactPhone(contact)">{{
              contactPhone(contact)
            }}</span>
            <span v-if="contact.match_type">{{
              formatMatchType(contact.match_type)
            }}</span>
            <span v-if="isContactUnsubscribed(contact)">SMS unsubscribed</span>
          </div>
        </div>
      </div>
    </template>
    <template #primary>
      <ApolloButton variant="primary" @click="closeModal"> Close </ApolloButton>
    </template>
  </ApolloModal>
</template>

<script>
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import ApolloModal from '@/components/lib/ApolloModal.vue';

export default {
  components: {
    ApolloModal,
    ApolloButton,
    ApolloIcon,
  },
  props: {
    isOpen: {
      type: Boolean,
      default: false,
    },
    contacts: {
      type: Array,
      default: () => [],
    },
    matchedCount: {
      type: Number,
      default: 0,
    },
  },
  emits: ['close'],
  data() {
    return {
      hasLockedBodyScroll: false,
    };
  },
  watch: {
    isOpen: {
      immediate: true,
      handler(isOpen) {
        this.toggleBodyScroll(isOpen);
        if (isOpen) {
          this.$nextTick(() => this.resetListScroll());
        }
      },
    },
  },
  beforeUnmount() {
    this.toggleBodyScroll(false);
  },
  methods: {
    toggleBodyScroll(shouldLock) {
      if (shouldLock) {
        if (
          !this.hasLockedBodyScroll &&
          !document.body.classList.contains('stop-scroll')
        ) {
          document.body.classList.add('stop-scroll');
          this.hasLockedBodyScroll = true;
        }
        return;
      }

      if (this.hasLockedBodyScroll) {
        document.body.classList.remove('stop-scroll');
        this.hasLockedBodyScroll = false;
      }
    },
    resetListScroll() {
      const list = this.$refs.contactsList;
      if (list) {
        list.scrollTop = 0;
      }
    },
    closeModal() {
      this.$emit('close');
    },
    contactDisplayName(contact) {
      const name = [contact?.first_name, contact?.last_name]
        .filter(Boolean)
        .join(' ')
        .trim();

      return (
        name ||
        contact?.email ||
        contact?.match_phone ||
        contact?.brandbot_phone ||
        contact?.from ||
        contact?.to ||
        ''
      );
    },
    contactPhone(contact) {
      return (
        contact?.match_phone ||
        contact?.brandbot_phone ||
        contact?.from ||
        contact?.to ||
        ''
      );
    },
    formatMatchType(matchType) {
      if (!matchType) return '';
      const label = String(matchType).replace(/_/g, ' ');
      return label.charAt(0).toUpperCase() + label.slice(1);
    },
    isContactUnsubscribed(contact) {
      return Boolean(contact?.unsubscribed_sms_at);
    },
  },
};
</script>

<style lang="scss" scoped>
:deep(.xpl-modal__dialog) {
  overflow: hidden;
}

:deep(.xpl-modal__body) {
  overflow: hidden;
}

.modal-description {
  margin: 0 0 1rem;
  font-size: var(--xpl-size-font-body);
  color: rgb(97, 112, 128);
}

.matched-contacts-list {
  display: grid;
  gap: 0.75rem;
  max-height: 24rem;
  overflow-y: auto;
  overscroll-behavior: none;
  padding-right: 0.5rem;
}

.matched-contact {
  padding: 0.75rem;
  border: 1px solid rgb(217, 231, 240);
  border-radius: 0.5rem;
}

.matched-contact-main {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
}

.matched-contact-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem 0.75rem;
  margin-top: 0.375rem;
  font-size: 0.75rem;
  color: rgb(97, 112, 128);
}

.matched-contact-meta span {
  overflow-wrap: anywhere;
}

.contact-link {
  display: inline-flex;
  align-items: center;
  color: var(--xpl-color-secondary-lm);
  text-decoration: none;
}

.next-tab-icon {
  padding-top: 0.125rem;
}
</style>
