<template>
  <div class="sms-chat">
    <div class="conversation" id="conversation">
      <div
        :class="[
          'message',
          msg.hasOwnProperty('from') ? 'own' : 'account',
          specialKeywords.indexOf(msg.body.toUpperCase()) > -1
            ? 'subscription'
            : '',
        ]"
        v-for="msg in conversation"
        :key="msg.uuid"
      >
        <div
          class="message-inner"
          v-if="specialKeywords.indexOf(msg.body.toUpperCase()) === -1"
        >
          {{ msg.body }}
        </div>
        <div
          class="message-footer"
          v-if="specialKeywords.indexOf(msg.body.toUpperCase()) === -1"
        >
          <span v-if="msg.sent_user">
            Sent By
            {{
              msg.sent_user.first_name
                ? msg.sent_user.first_name
                : msg.sent_user.email
            }}
            &vert;
          </span>
          <span v-if="msg.campaign">
            Sent By Auto-Campaign ({{ msg.campaign }}) &vert;
          </span>
          <span v-if="msg.hasOwnProperty('from')"
            >Received on {{ $filters.humanDateTime(msg.created_at) }}</span
          >
          <span
            v-if="
              !msg.delivered_at && !msg.failed_at && !msg.hasOwnProperty('from')
            "
            >Sent on {{ $filters.humanDateTime(msg.created_at) }}</span
          >
          <span v-if="msg.delivered_at"
            >Delivered on {{ $filters.humanDateTime(msg.delivered_at) }}</span
          >
          <span v-if="msg.failed_at" style="color: red">
            <ApolloIcon icon="triangle-warning" :size="16" /> Failed on
            {{ $filters.humanDateTime(msg.failed_at) }}
            <ApolloTooltip
              content="Resend Message"
              placement="left"
              effect="dark"
            >
              <div v-if="resendingMessageId === msg.original_message_sid">
                <BBLoader width="16px" height="16px" />
                <ApolloIcon icon="repeat-3" />
              </div>
              <ApolloIcon
                v-else
                icon="arrow-rotate-anticlockwise-1"
                @click="resendMessage(msg)"
              />
            </ApolloTooltip>
          </span>
        </div>
        <div
          class="message-subscription"
          v-if="stopKeywords.indexOf(msg.body.toUpperCase()) > -1"
        >
          This contact has <strong>unsubscribed</strong> from your SMS on
          {{ $filters.humanDateTime(msg.created_at) }}
        </div>
        <div
          class="message-subscription"
          v-if="startKeywords.indexOf(msg.body.toUpperCase()) > -1"
        >
          This contact has <strong>subscribed</strong> back to your SMS on
          {{ $filters.humanDateTime(msg.created_at) }}
        </div>
      </div>
    </div>
    <div class="composer" v-if="!unsubscribedSMS">
      <form @submit.prevent>
        <div>
          <textarea
            class="message-input"
            v-model="body"
            autocomplete="off"
            placeholder="SMS Message"
            rows="4"
          ></textarea>
        </div>
        <div>
          <button
            type="button"
            ref="submit"
            class="xpl-button xpl-button--primary"
            @click="sendMessage"
            :disabled="!body || body.length < 1"
          >
            Send
          </button>
        </div>
      </form>
    </div>
    <div class="message-container" v-if="unsubscribedSMS">
      <div class="line"></div>
      <div v-if="conversation.length > 0" class="message-text">
        This contact has opted out of SMS messaging, they must respond “Start”
        to this chat to opt back in to SMS messaging
      </div>
      <div v-if="!loading && conversation.length === 0" class="message-text">
        This contact has opted out of SMS messaging, they must be opted-in to
        start receiving SMS messages
      </div>
      <div class="line"></div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  props: ['contactId', 'unsubscribedSMS'],
  data() {
    return {
      body: '',
      conversation: [],
      interval: null,
      loading: false,
      scrolled: false,
      stopKeywords: ['STOP', 'END', 'QUIT', 'CANCEL', 'UNSUBSCRIBE'],
      startKeywords: ['START'],
      specialKeywords: [
        'STOP',
        'END',
        'QUIT',
        'CANCEL',
        'UNSUBSCRIBE',
        'START',
      ],
      show_exclude: false,
      resendingMessageId: null,
      resendData: null,
    };
  },
  created() {
    this.fetchConversation();
  },
  methods: {
    fetchConversation({ silent = false } = {}) {
      if (!this.loading) {
        this.loading = true;
        api
          .getContactMessages(this.contactId)
          .then((response) => {
            this.conversation = response.conversation;
            this.loading = false;
            this.$nextTick(() => {
              if (!this.scrolled) {
                const objDiv = document.getElementById('conversation');
                if (objDiv) objDiv.scrollTop = objDiv.scrollHeight;
              }
            });
          })
          .catch((err) => {
            // Always clear the flag so a failed refresh does not permanently
            // block later refreshes via the `if (!this.loading)` guard above.
            this.loading = false;
            // When refreshing the thread after a successful send, a failure here
            // must stay silent: the message was already sent, so surfacing an
            // error toast would wrongly signal that the send itself failed.
            if (!silent) {
              this.$message({ type: 'error', message: err });
            }
          });
      }
    },
    sendMessage(event) {
      if (this.body.length < 1) {
        return;
      }

      const target = event.target || event.srcElement;
      target.disabled = true;
      const payload = {
        contact_id: this.contactId,
        body: this.body,
      };

      if (this.resendData) {
        payload.original_message_sid = this.resendData.sid;
        payload.resend = true;
        this.resendData = null;
      }

      if (this.show_exclude) {
        api.excludeContact({ contact_id: this.contactId }).then(() => {
          api
            .sendContactMessage(payload)
            .then((response) => {
              this.body = '';
              this.$message({ type: 'success', message: response.message });
              target.disabled = false;
              this.scrolled = false;
              this.fetchConversation({ silent: true });
            })
            .catch((err) => {
              target.disabled = false;
              this.$message({ type: 'error', message: err });

              if (err.response?.data?.duplicate === true) {
                this.show_exclude = true;
              }
            });
        });
      } else {
        api
          .sendContactMessage(payload)
          .then((response) => {
            this.body = '';
            this.$message({ type: 'success', message: response.message });
            target.disabled = false;
            this.scrolled = false;
            this.fetchConversation({ silent: true });
          })
          .catch((err) => {
            target.disabled = false;
            this.$message({ type: 'error', message: err });

            if (err.response?.data?.duplicate === true) {
              this.show_exclude = true;
            }
          });
      }
    },
    resendMessage(msg) {
      if (this.resendingMessageId) return;

      // Set the message data first
      this.body = msg.body;
      this.resendData = {
        sid: msg.original_message_sid,
      };
      this.resendingMessageId = msg.original_message_sid;

      // Wait for next tick to ensure refs are available
      this.$nextTick(() => {
        if (this.$refs.submit) {
          const event = { target: this.$refs.submit };
          this.sendMessage(event);
        }
      });
    },
  },
};
</script>
<style lang="scss" scoped>
.sms-chat {
  height: calc(100% - 3.625rem);
  max-height: calc(100% - 3.625rem);
  min-height: calc(100% - 3.625rem);
  position: relative;
  .growth-hub-active & {
    height: calc(100% - 7rem);
    max-height: calc(100% - 7rem);
    min-height: calc(100% - 7rem);
  }
}

.conversation {
  height: calc(100vh - 9.5rem - 9.3125rem);
  max-height: calc(100vh - 9.5rem - 9.3125rem);
  padding-top: 1rem;
  padding-right: 1rem;
  padding-left: 1rem;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  flex-direction: column;
  overflow-y: scroll;

  .growth-hub-active & {
    height: calc(100vh - 336px);
    max-height: calc(100vh - 22.5rem);
    padding-top: 0;
  }
}

.message {
  min-width: 29rem;
  max-width: 29rem;
  width: 29rem;
  margin-bottom: 1.5rem;
}

.message.subscription {
  max-width: none;
  min-width: none;
  width: 100%;
}

.message-inner {
  border-radius: 0.5rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
  padding-right: 1.5rem;
  padding-left: 1.5rem;
  font-size: 0.875rem;
}

.message.own .message-inner {
  background-color: rgb(255, 255, 255);
  color: rgb(46, 68, 87);
  border-bottom-left-radius: 0;
}

.message.account {
  margin-left: auto;
}

.message.account .message-footer {
  text-align: right;
}

.message.account .message-inner {
  background-color: #6923f4;
  color: rgb(255, 255, 255);
  border-bottom-right-radius: 0;
}

.message-footer {
  font-size: 0.75rem;
  color: rgb(139, 155, 172);
}

.composer {
  position: fixed;
  width: calc(100% - 32.5rem - 1rem + 7.5rem);
  bottom: 0;
  padding: 2rem;
  margin-left: 1rem;
  background-color: rgb(255, 255, 255);
  border: 1px solid var(--xpl-color-gray-400);
  margin-bottom: 0;
}

.message .message-subscription {
  font-size: 0.75rem;
  width: 100%;
  text-align: center;
  color: rgb(139, 155, 172);
}

textarea {
  outline: none;
  text-align: left;
  border: none;
  outline: none;
  line-height: 1.4;
  width: 100%;
  color: #00152a;
  overflow-wrap: break-word;
  resize: none;
  height: 60px;
  font-size: 14px;
}

.message-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  padding: 0 1.5rem;
  position: absolute;
  bottom: 2.6rem;
  left: 0;
  right: 0;
}

.line {
  flex: 1;
  height: 1px;
  background-color: #939292;
}

.message-text {
  font-size: var(--xpl-size-font-caption);
  color: #454545;
  text-align: center;
}

:deep(xpl-icon[icon='arrow-rotate-anticlockwise-1']) {
  margin-left: 8px;
  font-size: 16px;
  cursor: pointer;
  vertical-align: middle;
  color: var(--xpl-color-danger);
  transition: all 0.2s ease;

  &:hover {
    transform: rotate(-45deg);
    opacity: 0.8;
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
