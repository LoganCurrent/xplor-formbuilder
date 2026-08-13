<template>
  <div class="bb-container conversation-container" ref="container">
    <aside
      class="bb-aside threads-container"
      style="width: 300px"
      ref="threadsContainer"
    >
      <div class="filter">
        <div
          class="threads-search-container"
          data-testid="threads-search-container"
        >
          <div class="search-bar">
            <ApolloIcon icon="magnifier" />
            <input
              type="search"
              name="searchQuery"
              v-model="searchQuery"
              @input="debouncedSearch"
              class="form-control"
              placeholder="Search Messages"
            />
          </div>
        </div>
        <InboxRealtimeStatusChip
          v-if="isInboxRealtimeEnabled"
          :status="connectionStatus"
        />
        <button
          data-testid="new-message-button"
          class="xpl-button xpl-button--secondary new-message-button"
          @click.stop="createNewMessage()"
        >
          <ApolloIcon icon="pen-2" :size="16" />
        </button>
      </div>
      <div class="tabs">
        <button
          :class="{ active: activeTab === INBOX_TABS.ALL }"
          @click="setActiveTab(INBOX_TABS.ALL)"
        >
          All Messages ({{ memoizedThreadsLength }})
        </button>
        <button
          :class="{ active: activeTab === INBOX_TABS.UNREAD }"
          @click="setActiveTab(INBOX_TABS.UNREAD)"
        >
          Unread
          <div class="unread-circle">{{ unreadCount }}</div>
        </button>
      </div>
      <div
        class="threads"
        id="threads-container"
        ref="threadContainer"
        @scroll.passive="handleThreadsScroll"
      >
        <template v-if="memoizedThreadsLength">
          <template v-if="activeTab === INBOX_TABS.ALL">
            <div
              :class="[
                threads[NEW_THREAD_ID]?.contact_id ===
                selectedThread?.contact_id
                  ? 'active'
                  : '',
                'new-sms-thread',
                'new-thread-hover',
              ]"
              v-if="threads[NEW_THREAD_ID]"
            >
              <NewMessage
                :thread="threads[NEW_THREAD_ID]"
                :active="
                  threads[NEW_THREAD_ID]?.contact_id ===
                  selectedThread?.contact_id
                    ? 'active'
                    : ''
                "
                :delete-thread="deleteThread"
              />
            </div>
            <ThreadItem
              v-for="thread in sortedThreads"
              :key="getThreadKey(thread)"
              :thread="thread"
              :selectedThread="selectedThread"
              @select-thread="selectThread"
            />
          </template>

          <template v-if="activeTab === INBOX_TABS.UNREAD">
            <ThreadItem
              v-for="thread in sortedUnreadThreads"
              :key="getThreadKey(thread)"
              :thread="thread"
              :selectedThread="selectedThread"
              @select-thread="selectThread"
            />
          </template>

          <div
            v-if="
              (activeTab === INBOX_TABS.ALL && loadingMore) ||
              (activeTab === INBOX_TABS.UNREAD && loadingMoreUnread)
            "
            class="loading-more"
          >
            <div class="loading-spinner"></div>
            <span>Loading more conversations...</span>
          </div>
        </template>
        <div v-if="!Object.keys(threads).length && !globalLoading">
          <img
            src="https://assets.brandbot.com/public/empty-states/no-sms.svg"
            class="img-fluid"
          />
          <div class="empty small">You have no open conversations!</div>
        </div>
      </div>
    </aside>
    <main class="bb-main" v-loading="globalLoading || threadLoading">
      <div
        class="content"
        :class="{
          'content--with-composer': showSMSTextArea,
          'content--unsubscribed': Boolean(selectedThread?.unsubscribed_sms_at),
        }"
        ref="conversationContainer"
      >
        <div :class="searchContainerClass">
          <div
            :class="[
              'search-header',
              { noheader: selectedThread?.contact_id === 'new-message' },
            ]"
            v-if="selectedThread"
          >
            <template v-if="selectedThread.contact_id !== NEW_THREAD_ID">
              <template v-if="selectedThreadMatchedCount > 0">
                <div
                  class="thread-contact-details"
                  data-testid="thread-contact-details"
                >
                  <div class="thread-contact-primary">
                    <div class="contact-detail">
                      {{ selectedThreadDisplayName }}
                      <a
                        v-if="selectedThread.uuid"
                        target="_blank"
                        rel="noopener noreferrer"
                        :href="'/contacts/' + selectedThread.uuid"
                        @click="handleClick"
                      >
                        <ApolloIcon
                          icon="arrow-diagonal-out-2"
                          class="icon next-tab-icon"
                        />
                      </a>
                    </div>
                    <div class="thread-contact-meta">
                      <span v-if="selectedThreadEmail">{{
                        selectedThreadEmail
                      }}</span>
                      <span v-if="selectedThreadPhone">{{
                        selectedThreadPhone
                      }}</span>
                      <span>{{ selectedThreadSmsStatus }}</span>
                    </div>
                  </div>
                  <button
                    v-if="selectedThreadMatchedCount > 1"
                    type="button"
                    class="matched-contacts-summary"
                    data-testid="matched-contacts-button"
                    @click="showMatchedContactsModal = true"
                  >
                    {{ selectedThreadMatchedCount }} matched contacts
                  </button>
                </div>
              </template>
              <template v-else>
                <div v-if="!selectedThread.first_name" class="contact-detail">
                  {{ selectedThread.email }}
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    :href="'/contacts/' + selectedThread.uuid"
                    @click="handleClick"
                  >
                    <ApolloIcon
                      icon="arrow-diagonal-out-2"
                      class="icon next-tab-icon"
                    />
                  </a>
                </div>
                <div class="contact-detail" v-else>
                  {{ selectedThreadDisplayName }}
                  <a
                    v-if="selectedThread.uuid"
                    target="_blank"
                    rel="noopener noreferrer"
                    :href="'/contacts/' + selectedThread.uuid"
                    @click="handleClick"
                  >
                    <ApolloIcon
                      icon="arrow-diagonal-out-2"
                      class="icon next-tab-icon"
                    />
                  </a>
                </div>
              </template>
              <div class="message-footer">{{ selectedThread.to }}</div>
            </template>
          </div>
          <div v-if="selectedThread?.contact_id == 'new-message'">To:</div>
          <div
            class="search-wrapper"
            v-if="selectedThread?.contact_id == 'new-message'"
          >
            <XplSearch
              placeholder="Search by name or phone number"
              v-model="query"
              width="39.7rem"
              class="search"
              data-testid="new-message-search"
            />
            <SearchResults
              v-if="query"
              :selectedThread="selectedThread"
              @select-thread="selectThread"
              :contacts="contacts"
              :query="query"
              :threads="threads"
              :loading="loading"
              :include-contact-mobile-phone="includeContactMobilePhone"
              data-testid="new-message-dropdown"
            />
          </div>
          <ApolloButton
            @click="markAsUnread(selectedThread.to ?? selectedThread.from)"
            :disabled="!selectedThread"
            v-if="!isComposingNewMessage"
          >
            Mark Unread
          </ApolloButton>
        </div>
        <div
          :class="{
            conversation: true,
            conversation_unsubscribed:
              selectedThread.unsubscribed_sms_at !== null,
          }"
          id="conversation"
          v-if="selectedThread"
          @scroll.passive="handleConversationScroll"
        >
          <div
            :class="[
              'message',
              msg.hasOwnProperty('from') ? 'own' : 'account',
              specialKeywords.indexOf(msg.body.toUpperCase()) > -1
                ? 'subscription'
                : '',
              'new-sms',
              {
                'is-pending': isOutboundPending(msg),
                'is-message-created': isOutboundMessageCreated(msg),
              },
            ]"
            :data-message-lifecycle="outboundMessageLifecycle(msg)"
            v-for="msg in conversation"
            :key="msg._id"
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
              <span
                v-if="isOutboundPending(msg)"
                class="message-pending-affordance"
                aria-hidden="true"
              >
                <ApolloIcon icon="clock" :size="12" />
              </span>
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
                  !msg.delivered_at &&
                  !msg.failed_at &&
                  !msg.hasOwnProperty('from')
                "
                >Sent on {{ $filters.humanDateTime(msg.created_at) }}</span
              >
              <span v-if="msg.delivered_at"
                >Delivered on
                {{ $filters.humanDateTime(msg.delivered_at) }}</span
              >
              <span v-if="msg.failed_at" class="message-failed-status">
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
        <BBForm
          class="composer new-composer"
          :class="{ 'aqua-tots-composer': isAquaTotsAccount }"
          @submit.prevent
          v-if="showSMSTextArea"
        >
          <BBFormItem>
            <textarea
              v-model="body"
              autocomplete="off"
              placeholder="SMS Message"
              rows="4"
              data-testid="conversation-message-body"
            ></textarea>
          </BBFormItem>
          <BBFormItem>
            <ApolloButton
              variant="primary"
              @click.stop="sendMessage"
              :disabled="!body || body.length < 1"
              :loading="sendLoading"
              data-testid="conversations-send-message-button"
              >Send Message</ApolloButton
            >
          </BBFormItem>
        </BBForm>
        <div
          class="message-container"
          v-if="
            selectedThread?.unsubscribed_sms_at && !threadLoading && !loading
          "
        >
          <div class="line"></div>
          <div v-if="conversation.length > 0" class="message-text">
            This contact has opted out of SMS messaging, they must respond
            "Start" to this chat to opt back in to SMS messaging
          </div>
          <div
            v-if="!loading && conversation.length === 0"
            class="message-text"
          >
            This contact has opted out of SMS messaging, they must be opted-in
            to start receiving SMS messages
          </div>
          <div class="line"></div>
        </div>
      </div>
    </main>
    <MatchedContactsModal
      :is-open="showMatchedContactsModal"
      :contacts="selectedThreadMatchedContacts"
      :matched-count="selectedThreadMatchedCount"
      @close="showMatchedContactsModal = false"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import _ from 'lodash';
import debounce from 'lodash/debounce';
import XplSearch from '../lib/XplSearch.vue';
import SearchResults from './SearchResults.vue';
import ThreadItem from './ThreadItem.vue';
import NewMessage from './NewMessage.vue';
import MatchedContactsModal from './MatchedContactsModal.vue';
import InboxRealtimeStatusChip from './InboxRealtimeStatusChip.vue';
import { getThreadKey as resolveThreadKey } from '@/utils/inboxThread';
import useInboxRealtimeState from '@/utils/inbox-realtime/useInboxRealtimeState';
import * as conversationIdIndex from '@/utils/inbox-realtime/conversationIdIndex';
import {
  findMessageIndexByMessageId,
  findPendingOutboundIndex,
  insertMessageByCreatedAt,
  mergeWithStatusGuard,
  sortConversationByCreatedAt,
} from '@/utils/inbox-realtime/inboxStateMapper';
import {
  syncThreadsFromUnreadPage,
  syncUnreadThreadsFromAllPage,
} from '@/utils/inbox-realtime/inboxListCoherence';
import { OptimisticSendService } from '@/utils/inbox-realtime/optimisticSendService';
import { watch } from 'vue';
import 'moment-timezone';

const INBOX_TABS = Object.freeze({
  ALL: 'all',
  UNREAD: 'unread',
});

export default {
  components: {
    XplSearch,
    SearchResults,
    ThreadItem,
    NewMessage,
    MatchedContactsModal,
    InboxRealtimeStatusChip,
  },
  data() {
    return {
      INBOX_TABS,
      activeTab: INBOX_TABS.ALL,
      unreadThreads: {},
      unreadKeys: Array.isArray(this.unreadKeys) ? this.unreadKeys : [],
      threadLoading: false,
      globalLoading: false,
      sendLoading: false,
      body: null,
      threads: [],
      selectedThread: null,
      conversation: [],
      interval: null,
      loading: false,
      scrolled: false,
      searchQuery: '',
      stopKeywords: ['STOP', 'END', 'QUIT', 'CANCEL', 'UNSUBSCRIBE'],
      startKeywords: ['START'],
      NEW_THREAD_ID: 'new-message',
      specialKeywords: [
        'STOP',
        'END',
        'QUIT',
        'CANCEL',
        'UNSUBSCRIBE',
        'START',
      ],
      query: '',
      contacts: [],
      refreshInterval: null,
      userInteracted: false,
      resendingMessageId: null,
      resendData: null,
      // Pagination
      limit: 100,
      offset: 1,
      hasMoreThreads: true,
      loadingMore: false,
      // Conversation pagination
      conversationLimit: 50,
      conversationOffset: 1,
      hasMoreMessages: true,
      loadingOlderMessages: false,
      justLoadedThread: false,
      unreadOffset: 1,
      unreadLimit: 100,
      hasMoreUnread: true,
      loadingMoreUnread: false,
      totalThreadCount: 0,
      showMatchedContactsModal: false,
      threadsFetchGeneration: 0,
      unreadThreadsFetchGeneration: 0,
      // Shared in-flight count for All/Unread list fetches that drive
      // globalLoading. Prevents one path from clearing the spinner while
      // another list fetch is still outstanding (Bugbot / F8).
      listFetchInFlight: 0,
      // UX chip status from useInboxRealtimeState (plan §4 / T7).
      connectionStatus: 'hidden',
    };
  },
  created() {
    this.setupOptimisticSend();
    const existingThreadsCount = Object.keys(this.threads || {}).length;
    if (existingThreadsCount === 0) {
      this.fetchThreads(true); // Initialize with pagination reset
    }
  },
  mounted() {
    const container = this.$refs.container.$el;
    if (container) {
      container.addEventListener('click', this.userEngaged);
      container.addEventListener('scroll', this.userEngaged);
    }
    if (!this.isInboxRealtimeEnabled) {
      this.startAutoRefresh();
    }
    if (this.isInboxRealtimeEnabled) {
      this.setupInboxRealtimeState();
    }
  },
  beforeUnmount() {
    this._stopConnectionStatusWatch?.();
    this._stopConnectionStatusWatch = null;
    this._inboxRealtime?.teardown();
    this._inboxRealtime = null;
    this.connectionStatus = 'hidden';

    this._optimisticSend?.dispose();
    this._optimisticSend = null;

    this.stopAutoRefresh();

    const container = this.$refs.container.$el;
    container?.removeEventListener('click', this.userEngaged);
    container?.removeEventListener('scroll', this.userEngaged);

    if (this.selectedThread?.contact_id && this.body !== null) {
      const cacheKey = `draft-${this.selectedThread.contact_id}`;
      localStorage.setItem(cacheKey, this.body || '');
    }
  },
  computed: {
    sortedThreads() {
      return Object.values(this.threads).sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
    },
    sortedUnreadThreads() {
      return Object.values(this.unreadThreads).sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
    },
    searchContainerClass() {
      return this.selectedThread?.contact_id === 'new-message'
        ? 'search-container-new-message'
        : 'search-container';
    },
    showSMSTextArea() {
      return (
        this.selectedThread &&
        !this.selectedThread?.unsubscribed_sms_at &&
        !(
          this.isInboxUnknownContactThreadsEnabled &&
          this.selectedThread?.is_unknown_contact
        )
      );
    },
    memoizedThreadsLength() {
      if (this.isInboxPaginationEnabled) {
        return this.totalThreadCount || 0;
      }
      return Object.keys(this.threads || {}).length;
    },
    unreadCount() {
      if (this.isInboxPaginationEnabled) {
        return this.$store.getters.contextAccount.sms_unread || 0;
      }
      return Object.keys(this.unreadKeys || []).length;
    },
    isInboxPaginationEnabled() {
      return this.$store.getters?.featureFlags?.inboxPaginationEnabled === true;
    },
    isInboxRealtimeEnabled() {
      return this.$store.getters?.featureFlags?.inboxRealtimeEnabled === true;
    },
    isComposingNewMessage() {
      return Boolean(
        this.threads[this.NEW_THREAD_ID] ||
        this.selectedThread?.isNewMessage ||
        this.selectedThread?.contact_id === this.NEW_THREAD_ID
      );
    },
    isInboxUnknownContactThreadsEnabled() {
      return (
        this.$store.getters?.featureFlags?.inboxUnknownContactThreadsEnabled ===
        true
      );
    },
    isInboxAccurateUnreadCountEnabled() {
      return (
        this.$store.getters?.featureFlags?.inboxAccurateUnreadCountEnabled ===
        true
      );
    },
    includeContactMobilePhone() {
      return (
        this.$store.getters?.featureFlags?.includeContactMobilePhone === true
      );
    },
    selectedThreadDisplayName() {
      if (!this.selectedThread) return '';
      return this.contactDisplayName(this.selectedThread);
    },
    selectedThreadEmail() {
      if (!this.selectedThread?.email) return '';
      if (this.isInboundSmsEmail(this.selectedThread.email)) return '';
      return this.selectedThread.email;
    },
    selectedThreadPhone() {
      if (!this.selectedThread) return '';
      return this.contactPhone(this.selectedThread);
    },
    selectedThreadMatchedContacts() {
      return Array.isArray(this.selectedThread?.matched_contacts)
        ? this.selectedThread.matched_contacts
        : [];
    },
    selectedThreadMatchedCount() {
      return Number(this.selectedThread?.matched_contact_count ?? 0);
    },
    selectedThreadSmsStatus() {
      return this.selectedThread?.unsubscribed_sms_at
        ? 'SMS unsubscribed'
        : 'SMS subscribed';
    },
    isAquaTotsAccount() {
      const account = this.$store.getters.contextAccount;
      return (
        account &&
        account.franchises &&
        account.franchises.indexOf('aqua-tots') > -1
      );
    },
  },
  watch: {
    query() {
      this.searchContacts();
    },
    // ConfigCat resolves flags asynchronously, so the inbox can mount before
    // `inboxRealtimeEnabled` flips to true. Set the bridge up when that happens
    // (the composable itself owns any later flag-off, staying a no-op).
    isInboxRealtimeEnabled(enabled, previousEnabled) {
      if (enabled === true) {
        this.setupInboxRealtimeState();
        this.stopAutoRefresh();
        return;
      }
      if (enabled === false && previousEnabled === true) {
        this.startAutoRefresh();
      }
    },
    selectedThread(newThread, oldThread) {
      if (this.getThreadKey(newThread) !== this.getThreadKey(oldThread)) {
        this.showMatchedContactsModal = false;
      }
    },
  },
  methods: {
    getThreadKey(thread) {
      return resolveThreadKey(thread);
    },
    // Outbound lifecycle visuals (T5): pending → message-created → terminal.
    isOutboundMessage(msg) {
      return msg != null && !Object.prototype.hasOwnProperty.call(msg, 'from');
    },
    isOutboundPending(msg) {
      return this.isOutboundMessage(msg) && msg.pending === true;
    },
    isOutboundMessageCreated(msg) {
      return (
        this.isOutboundMessage(msg) &&
        msg.pending !== true &&
        msg.status === 'message-created'
      );
    },
    outboundMessageLifecycle(msg) {
      if (!this.isOutboundMessage(msg)) return undefined;
      if (msg.pending === true) return 'pending';
      if (msg.status === 'message-created') return 'message-created';
      return msg.status || undefined;
    },
    fetchContactMessages(thread, limit, offset) {
      if (
        this.isInboxUnknownContactThreadsEnabled &&
        thread?.is_unknown_contact
      ) {
        const phone = this.getThreadKey(thread);
        return api.getContactMessages(phone, limit, offset, phone);
      }

      return limit
        ? api.getContactMessages(thread.contact_id, limit, offset)
        : api.getContactMessages(thread.contact_id);
    },
    refreshState() {
      this.$store.dispatch('refreshUser');
    },
    getPendingNewMessageDraft() {
      if (this.threads[this.NEW_THREAD_ID]) {
        return this.threads[this.NEW_THREAD_ID];
      }
      if (
        this.selectedThread?.isNewMessage ||
        this.selectedThread?.contact_id === this.NEW_THREAD_ID
      ) {
        return this.selectedThread;
      }
      return null;
    },
    setActiveTab(tab) {
      this.activeTab = tab;

      if (this.isInboxPaginationEnabled) {
        if (tab === INBOX_TABS.UNREAD) {
          // Reset pagination and fetch unread threads from start.
          // Clearing unreadThreads/unreadKeys is owned by fetchUnreadThreads
          // after it confirms the replacement request will run (F8).
          this.fetchUnreadThreads(true); // resetPagination = true
        } else if (tab === INBOX_TABS.ALL) {
          this.offset = 1;
          this.hasMoreThreads = true;
          this.fetchThreads(true);
        }
      }
    },
    beginListFetch() {
      this.listFetchInFlight += 1;
      this.globalLoading = true;
    },
    endListFetch() {
      this.listFetchInFlight = Math.max(0, this.listFetchInFlight - 1);
      if (this.listFetchInFlight === 0) {
        this.globalLoading = false;
      }
    },
    async fetchUnreadThreads(resetPagination = false, { silent = false } = {}) {
      if (resetPagination) {
        this.unreadOffset = 1; // start from first page
        this.hasMoreUnread = true;
      }

      // Incremental loads stop when exhausted or already in flight. Resets always
      // proceed so a newer refresh is not dropped while an older request is still
      // loading; the generation guard rejects the stale response (F8).
      if (
        !resetPagination &&
        (!this.hasMoreUnread || this.globalLoading || this.loadingMoreUnread)
      ) {
        return;
      }

      const fetchGeneration = ++this.unreadThreadsFetchGeneration;

      // Clear only after confirming this replacement request will run — never
      // blank the list and then early-return while another load is in progress.
      if (resetPagination) {
        this.unreadThreads = {};
        this.unreadKeys = [];
      }

      // Realtime-driven silent resets skip the sidebar "load more" spinner and
      // the conversation-pane globalLoading overlay.
      if (!silent) {
        this.loadingMoreUnread = true;
        this.beginListFetch();
      }

      try {
        if (this.isInboxPaginationEnabled) {
          // call API with limit and current offset
          const response = await api.getUnreadThreads({
            limit: this.unreadLimit,
            offset: this.unreadOffset,
            is_read: false,
            search: this.searchQuery,
          });

          if (fetchGeneration !== this.unreadThreadsFetchGeneration) {
            return;
          }

          const threads = response.threads || {};
          const keys = Object.keys(threads);

          // merge newly fetched threads
          this.unreadThreads = { ...this.unreadThreads, ...threads };
          this.unreadKeys = [...this.unreadKeys, ...keys];

          // Mapper-fallback / Unread refresh (plan §8 F4): keep All previews
          // coherent for threads present on this Unread page.
          const syncedThreads = syncThreadsFromUnreadPage(
            threads,
            this.threads
          );
          if (syncedThreads) {
            this.threads = syncedThreads;
          }

          const pageCount = response.metadata?.page_count;
          if (typeof pageCount === 'number') {
            if (this.unreadOffset < pageCount) {
              this.unreadOffset += 1;
              this.hasMoreUnread = true;
            } else {
              this.hasMoreUnread = false;
            }
          } else if (keys.length > 0) {
            this.unreadOffset += 1;
            this.hasMoreUnread = true;
          } else {
            this.hasMoreUnread = false;
          }

          // When inboxAccurateUnreadCountEnabled is on, the badge is driven by
          // account.sms_unread (user endpoint), which excludes unknown-contact
          // threads. The list's metadata.unread_count is the inbox service's raw
          // count (includes orphan threads filtered out of the list), so using it
          // here would re-inflate the badge (XG-7150). When the flag is off, keep
          // the legacy behavior of committing the raw list count.
          if (!this.isInboxAccurateUnreadCountEnabled) {
            this.$store.commit(
              'UPDATE_SMS_UNREAD',
              response.metadata?.unread_count || 0
            );
          }
          if (typeof response.metadata?.total_count === 'number') {
            this.totalThreadCount = response.metadata.total_count;
          }
        } else {
          if (fetchGeneration !== this.unreadThreadsFetchGeneration) {
            return;
          }
          // fallback when inbox service is disabled
          const unreadOnly = {};
          Object.keys(this.threads).forEach((key) => {
            if (this.threads[key]?.unread) {
              unreadOnly[key] = this.threads[key];
            }
          });
          this.unreadThreads = unreadOnly;
          this.unreadKeys = Object.keys(unreadOnly);
          this.hasMoreUnread = false;
        }
      } catch (err) {
        if (fetchGeneration !== this.unreadThreadsFetchGeneration) {
          return;
        }
        this.$message({
          type: 'error',
          message: err,
        });
      } finally {
        // Always release the shared list-fetch slot — even for stale generations —
        // so overlapping All/Unread requests cannot leak globalLoading.
        if (!silent) {
          this.endListFetch();
        }
        // Clear the Unread spinner whenever this generation is still current.
        // A silent reset that supersedes a non-silent load must clear the flag
        // the older call can no longer clear (generation mismatch).
        if (fetchGeneration === this.unreadThreadsFetchGeneration) {
          this.loadingMoreUnread = false;
        }
      }
    },
    markAsUnread(threadId) {
      if (!threadId) return;
      this.loading = true;

      api
        .markThreadAsUnread(threadId)
        .then(() => {
          // Ensure unreadKeys is always an array
          if (!Array.isArray(this.unreadKeys)) {
            this.unreadKeys = [];
          }

          // Ensure unreadThreads is always an object
          if (!this.unreadThreads || typeof this.unreadThreads !== 'object') {
            this.unreadThreads = {};
          }

          // Update threads[threadId] unread status
          if (this.threads?.[threadId]) {
            this.threads = {
              ...this.threads,
              [threadId]: { ...this.threads[threadId], unread: true },
            };

            // Add to unreadThreads if not present
            if (!this.unreadThreads[threadId]) {
              this.unreadThreads = {
                ...this.unreadThreads,
                [threadId]: this.threads[threadId],
              };
            }

            // Add to unreadKeys if not already included
            if (!this.unreadKeys.includes(threadId)) {
              this.unreadKeys.push(threadId);
            }
          }

          this.$message({
            type: 'success',
            message: 'Thread marked as unread.',
          });

          // Optional: reload state if needed
          this.refreshState?.();
        })
        .catch((err) => {
          this.$message({
            type: 'error',
            message: err,
          });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    fetchThreadsWithoutSelect({ silent = false } = {}) {
      // Share threadsFetchGeneration with fetchThreads so overlapping REST
      // fallbacks cannot apply a stale threads map (F8).
      const fetchGeneration = ++this.threadsFetchGeneration;
      // Realtime-driven refetches must not flash the conversation pane loader
      // (`v-loading` is bound to globalLoading).
      if (!silent) {
        this.beginListFetch();
      }

      const request = this.isInboxPaginationEnabled
        ? api.getThreads(this.searchQuery, this.limit, 1)
        : api.getThreads(this.searchQuery);

      request
        .then((response) => {
          if (fetchGeneration === this.threadsFetchGeneration) {
            this.threads = response.threads;
            this.unreadKeys = response.unread || [];
            // Mapper-fallback / All refresh (plan §8 F4): keep unreadThreads
            // membership/preview coherent for threads on this All page.
            // Pass unread only when present — `|| []` would clear page membership.
            const syncedUnread = syncUnreadThreadsFromAllPage(
              response.threads,
              this.unreadThreads,
              Array.isArray(response.unread) ? response.unread : undefined
            );
            if (syncedUnread) {
              this.unreadThreads = syncedUnread;
            }
            if (this.isInboxPaginationEnabled) {
              if (typeof response.metadata?.total_count === 'number') {
                this.totalThreadCount = response.metadata.total_count;
              }
              // Badge count is driven by account.sms_unread (accurate, excludes
              // unknown-contact threads) when inboxAccurateUnreadCountEnabled is on;
              // otherwise fall back to committing the list's raw unread_count.
              if (!this.isInboxAccurateUnreadCountEnabled) {
                this.$store.commit(
                  'UPDATE_SMS_UNREAD',
                  response.metadata?.unread_count || 0
                );
              }
              this.offset = 1;
              const pageCount = response.metadata?.page_count;
              if (typeof pageCount === 'number') {
                this.hasMoreThreads = this.offset < pageCount;
              } else {
                this.hasMoreThreads =
                  Object.keys(response.threads || {}).length > 0;
              }
            }
          }
          if (!silent) {
            this.endListFetch();
          }
        })
        .catch((err) => {
          if (fetchGeneration === this.threadsFetchGeneration) {
            this.$message({ type: 'error', message: err });
          }
          if (!silent) {
            this.endListFetch();
          }
        });
    },
    sendMessage() {
      if (!this.body || this.body.trim().length < 1) {
        return;
      }

      const bodyText = this.body.trim();
      const payload = {
        contact_id: this.selectedThread.contact_id,
        body: bodyText,
      };

      if (this.resendData) {
        payload.original_message_sid = this.resendData.sid;
        payload.resend = true;
        this.resendData = null;
      }

      // Realtime path (T4): optimistic placeholder keyed by `message_id`, no
      // spinner, no post-send list refetch. Owned entirely by the send
      // service; flag off keeps the exact legacy flow below.
      if (this.isInboxRealtimeEnabled) {
        return this._optimisticSend.send({
          payload,
          bodyText,
          contactId: this.selectedThread?.contact_id,
          threadKey: this.getThreadKey(this.selectedThread),
        });
      }

      this.sendLoading = true;

      return api
        .sendContactMessage(payload)
        .then(async (response) => {
          this.sendLoading = false;
          this.body = '';
          localStorage.removeItem(`draft-${this.selectedThread.contact_id}`);
          this.$message({ type: 'success', message: response });
          this.scrolled = false;
          await this.fetchThreads();
          if (this.selectedThread) {
            this.selectThread(this.selectedThread, true);
          }
          this.refreshState();
        })
        .catch((err) => {
          this.sendLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },

    fetchThreads(resetPagination = false) {
      let pendingNewMessage;
      if (resetPagination) {
        this.offset = 1;
        this.hasMoreThreads = true;
        pendingNewMessage = this.getPendingNewMessageDraft();
        this.threads = {};
      }

      const fetchGeneration = ++this.threadsFetchGeneration;
      this.beginListFetch();

      const selectedThreadKey = this.getThreadKey(this.selectedThread);
      const currentDraft = this.body;

      const request = this.isInboxPaginationEnabled
        ? api.getThreads(this.searchQuery, this.limit, this.offset)
        : api.getThreads(this.searchQuery);

      request
        .then((response) => {
          if (fetchGeneration === this.threadsFetchGeneration) {
            if (resetPagination) {
              this.threads = response.threads;
              if (pendingNewMessage) {
                this.threads = {
                  [this.NEW_THREAD_ID]: pendingNewMessage,
                  ...this.threads,
                };
              }
            } else {
              // Merge new threads with existing ones
              this.threads = { ...this.threads, ...response.threads };
            }

            // Normalize unreadKeys depending on mode
            this.unreadKeys = Array.isArray(response.unread)
              ? response.unread
              : this.unreadKeys || [];

            if (this.isInboxPaginationEnabled) {
              // Use the conversation totals only (NOT metadata.total — that's
              if (typeof response.metadata?.total_count === 'number') {
                this.totalThreadCount = response.metadata.total_count;
              }
              // Badge count is driven by account.sms_unread (accurate, excludes
              // unknown-contact threads) when inboxAccurateUnreadCountEnabled is on;
              // otherwise fall back to committing the list's raw unread_count.
              if (!this.isInboxAccurateUnreadCountEnabled) {
                this.$store.commit(
                  'UPDATE_SMS_UNREAD',
                  response.metadata?.unread_count || 0
                );
              }

              // page_count is the only reliable "more pages?" signal because
              // a single page can legitimately return fewer rows than `limit`.
              const pageCount = response.metadata?.page_count;
              if (typeof pageCount === 'number') {
                this.hasMoreThreads = this.offset < pageCount;
              } else {
                this.hasMoreThreads =
                  Object.keys(response.threads || {}).length > 0;
              }
            } else {
              // 🔹 Build unreadThreads + unreadKeys from threads when inboxPaginationEnabled = false
              const unreadOnly = {};
              Object.keys(this.threads || {}).forEach((key) => {
                if (this.threads[key]?.unread) {
                  unreadOnly[key] = this.threads[key];
                }
              });
              this.unreadThreads = unreadOnly;
              this.unreadKeys = Object.keys(unreadOnly);
            }

            // Preserve selection if thread still exists
            if (pendingNewMessage) {
              this.selectThread(pendingNewMessage, true);
              this.body = currentDraft;
            } else if (selectedThreadKey && this.threads[selectedThreadKey]) {
              this.selectThread(this.threads[selectedThreadKey], true);
              this.body = currentDraft; // restore typed message
            } else if (
              Object.keys(this.threads).length &&
              !this.selectedThread
            ) {
              this.selectThread(
                this.threads[Object.keys(this.threads)[0]],
                true
              );
            } else if (!Object.keys(this.threads).length) {
              this.clearThread();
            }
          }
          this.endListFetch();
        })
        .catch((err) => {
          if (fetchGeneration === this.threadsFetchGeneration) {
            if (pendingNewMessage) {
              this.threads = {
                [this.NEW_THREAD_ID]: pendingNewMessage,
                ...this.threads,
              };
            }
            this.$message({ type: 'error', message: err });
          }
          this.endListFetch();
        });
    },

    clearThread() {
      if (this.selectedThread?.contact_id && this.body !== null) {
        const cacheKey = `draft-${this.selectedThread.contact_id}`;
        localStorage.setItem(cacheKey, this.body || '');
      }

      this.selectedThread = null;
      this.conversation = [];
      this.body = '';
    },
    selectThread(thread = null, forceRefresh = false) {
      const threadKey = this.getThreadKey(thread);
      const previousThreadKey = this.getThreadKey(this.selectedThread);
      const newThreadId = thread?.contact_id;
      this.query = '';

      // Save draft for previous thread
      if (this.selectedThread?.contact_id && this.body !== null) {
        localStorage.setItem(
          `draft-${this.selectedThread.contact_id}`,
          this.body || ''
        );
      }

      if (!thread) {
        this.selectedThread = null;
        this.conversation = [];
        this.body = '';
        return true;
      }

      if (previousThreadKey === threadKey && !forceRefresh) return true;

      // Handle new-message thread
      if (newThreadId === this.NEW_THREAD_ID) {
        this.selectedThread = thread;
        this.conversation = [];
        this.body = localStorage.getItem(`draft-${newThreadId}`) || '';
        this.threadLoading = false;
        return;
      }

      if (!thread.isNewMessage && this.threads[this.NEW_THREAD_ID]) {
        delete this.threads[this.NEW_THREAD_ID];
      }

      this.threadLoading = true;
      this.selectedThread = thread;
      this.body = localStorage.getItem(`draft-${newThreadId}`) || '';
      this.seedConversationIdIndex(thread, threadKey);

      // Reset conversation pagination
      this.conversation = [];
      this.conversationOffset = 1;
      this.hasMoreMessages = true;
      this.loadingOlderMessages = false;
      this.justLoadedThread = true;

      const requestedThreadKey = threadKey;

      const fetchInitial = this.isInboxPaginationEnabled
        ? this.fetchContactMessages(
            this.selectedThread,
            this.conversationLimit,
            this.conversationOffset
          )
        : this.fetchContactMessages(this.selectedThread);

      fetchInitial
        .then((response) => {
          if (this.getThreadKey(this.selectedThread) !== requestedThreadKey) {
            return;
          }
          this.threadLoading = false;
          this.conversation = response.conversation;
          if (this.isInboxPaginationEnabled) {
            this.hasMoreMessages =
              (response.conversation || []).length === this.conversationLimit;
          }

          // Super admins do not mark conversations read on the backend; keep
          // the Unread tab list in sync with that behavior.
          if (this.selectedThread.unread && !this.$store.state.user.is_super) {
            this.selectedThread.unread = false;

            this.unreadKeys = Array.isArray(this.unreadKeys)
              ? this.unreadKeys.filter((id) => id !== threadKey)
              : [];

            const updatedUnreadThreads = { ...this.unreadThreads };
            delete updatedUnreadThreads[threadKey];
            this.unreadThreads = updatedUnreadThreads;
          }

          this.refreshState();

          this.$nextTick(() => {
            const objDiv = document.getElementById('conversation');
            if (objDiv) {
              objDiv.scrollTop = objDiv.scrollHeight;
              setTimeout(() => (this.justLoadedThread = false), 100);
            }
          });
        })
        .catch((err) => {
          if (this.getThreadKey(this.selectedThread) !== requestedThreadKey) {
            return;
          }
          this.threadLoading = false;
          this.$message({ type: 'error', message: err });
        });

      return true;
    },
    deleteThread(contactId) {
      const updatedThreads = { ...this.threads };
      delete updatedThreads[contactId];
      this.threads = updatedThreads;
      this.selectThread(this.threads[Object.keys(this.threads)[0]]);
    },
    createNewMessage() {
      if (this.threads[this.NEW_THREAD_ID]) {
        this.$message({
          type: 'warning',
          message: 'A new thread is already in progress!',
        });
        return;
      }

      const newThread = {
        contact_id: this.NEW_THREAD_ID,
        email: '',
        first_name: '',
        last_name: '',
        created_at: new Date().toISOString(),
        body: '',
        unread: false,
        uuid: this.NEW_THREAD_ID,
        unsubscribed_sms_at: null,
        isNewMessage: true,
      };

      this.threads = {
        [this.NEW_THREAD_ID]: newThread,
        ...this.threads,
      };

      this.selectThread(this.threads[this.NEW_THREAD_ID]);
    },
    handleClick(event) {
      event.stopPropagation(); // Stops event propagation
    },
    isInboundSmsEmail(email) {
      return typeof email === 'string' && email.endsWith('@inbound-sms');
    },
    contactDisplayName(contact) {
      if (
        this.isInboxUnknownContactThreadsEnabled &&
        contact?.is_unknown_contact
      ) {
        return `${contact.first_name}: ${contact.last_name}`;
      }

      const name = [contact?.first_name, contact?.last_name]
        .filter(Boolean)
        .join(' ')
        .trim();

      if (name) {
        return name;
      }

      if (this.isInboundSmsEmail(contact?.email)) {
        return (
          contact?.match_phone ||
          contact?.brandbot_phone ||
          contact?.from ||
          contact?.to ||
          contact?.email.split('@')[0] ||
          ''
        );
      }

      return (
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
    userEngaged() {
      this.userInteracted = true;
      this.stopAutoRefresh();
    },
    stopAutoRefresh() {
      if (this.refreshInterval) {
        clearInterval(this.refreshInterval);
        this.refreshInterval = null;
      }
    },
    startAutoRefresh() {
      if (this.isInboxRealtimeEnabled) return;
      if (this.refreshInterval) return;

      this.refreshInterval = setInterval(
        () => {
          if (!this.userInteracted) {
            // Save draft
            if (this.selectedThread?.contact_id) {
              const cacheKey = `draft-${this.selectedThread.contact_id}`;
              localStorage.setItem(cacheKey, this.body || '');
            }

            // Refresh threads but do not force thread switch
            this.fetchThreadsWithoutSelect();
            this.refreshState();
          }
        },
        5 * 60 * 1000
      ); // 5 minutes
    },
    searchContacts: _.debounce(async function debounce() {
      this.loading = true;
      try {
        const response = await api.searchContacts('all', this.query, {
          includeMobilePhone: this.includeContactMobilePhone,
        });
        this.contacts = response.contacts.data;
        this.loading = false;
      } catch (error) {
        this.loading = false;
        this.$message({ type: 'error', message: error });
      }
    }, 200),
    debouncedSearch: debounce(function () {
      if (
        this.activeTab === INBOX_TABS.UNREAD &&
        this.isInboxPaginationEnabled
      ) {
        // Pagination reset + clear are owned by fetchUnreadThreads(true) after
        // it confirms the replacement request will run (F8).
        this.fetchUnreadThreads(true);
      } else {
        this.fetchThreads(true);
      }
    }, 500),

    handleConversationScroll(event) {
      if (
        !this.isInboxPaginationEnabled ||
        this.loadingOlderMessages ||
        !this.hasMoreMessages ||
        this.justLoadedThread
      )
        return;
      const target = event.target;
      if (target.scrollTop < 50) {
        this.loadOlderMessages();
      }
    },

    loadOlderMessages() {
      if (
        !this.isInboxPaginationEnabled ||
        this.loadingOlderMessages ||
        !this.hasMoreMessages ||
        !this.selectedThread
      )
        return;

      const container = document.getElementById('conversation');
      if (!container) return;

      const previousScrollHeight = container.scrollHeight;
      this.loadingOlderMessages = true;
      this.conversationOffset += 1;
      const requestedThreadKey = this.getThreadKey(this.selectedThread);

      const fetchOlder = this.fetchContactMessages(
        this.selectedThread,
        this.conversationLimit,
        this.conversationOffset
      );

      fetchOlder
        .then((response) => {
          if (this.getThreadKey(this.selectedThread) !== requestedThreadKey) {
            return;
          }
          const older = response.conversation || [];
          if (older.length > 0) {
            this.conversation = [...older, ...this.conversation];
          }
          this.hasMoreMessages = older.length === this.conversationLimit;
          this.$nextTick(() => {
            const newScrollHeight = container.scrollHeight;
            container.scrollTop = newScrollHeight - previousScrollHeight;
          });
          this.loadingOlderMessages = false;
        })
        .catch((err) => {
          if (this.getThreadKey(this.selectedThread) !== requestedThreadKey) {
            return;
          }
          this.loadingOlderMessages = false;
          this.conversationOffset -= 1;
          this.$message({
            type: 'error',
            message: err,
            caption: 'Failed to load conversation',
          });
        });
    },
    handleThreadsScroll(event) {
      if (!this.isInboxPaginationEnabled) return;
      const { scrollTop, scrollHeight, clientHeight } = event.target;

      // Only paginate when the user is near the bottom (50px threshold).
      const nearBottom = scrollHeight - scrollTop - clientHeight < 50;
      if (!nearBottom) return;

      if (this.activeTab === INBOX_TABS.ALL) {
        if (this.hasMoreThreads && !this.loadingMore && !this.globalLoading) {
          this.loadMoreThreads();
        }
      } else if (this.activeTab === INBOX_TABS.UNREAD) {
        if (
          this.hasMoreUnread &&
          !this.loadingMoreUnread &&
          !this.globalLoading
        ) {
          this.fetchUnreadThreads();
        }
      }
    },
    loadMoreThreads() {
      if (
        !this.isInboxPaginationEnabled ||
        !this.hasMoreThreads ||
        this.loadingMore
      )
        return;

      this.loadingMore = true;
      const nextOffset = this.offset + 1;

      api
        .getThreads(this.searchQuery, this.limit, nextOffset)
        .then((response) => {
          this.threads = { ...this.threads, ...response.threads };
          this.offset = nextOffset;

          // Refresh the server's conversation total from this page.
          if (typeof response.metadata?.total_count === 'number') {
            this.totalThreadCount = response.metadata.total_count;
          }

          // Badge count is driven by account.sms_unread (accurate, excludes
          // unknown-contact threads) when inboxAccurateUnreadCountEnabled is on;
          // otherwise fall back to committing the list's raw unread_count.
          if (
            !this.isInboxAccurateUnreadCountEnabled &&
            response.metadata?.unread_count !== undefined
          ) {
            this.$store.commit(
              'UPDATE_SMS_UNREAD',
              response.metadata.unread_count
            );
          }

          // page_count beats length comparison; falling back to "did we get
          // any rows?" so we don't stop early when a page is short.
          const pageCount = response.metadata?.page_count;
          if (typeof pageCount === 'number') {
            this.hasMoreThreads = this.offset < pageCount;
          } else {
            this.hasMoreThreads =
              Object.keys(response.threads || {}).length > 0;
          }
          this.loadingMore = false;
        })
        .catch((err) => {
          this.loadingMore = false;
          this.$message({ type: 'error', message: err });
        });
    },

    resendMessage(msg) {
      if (this.resendingMessageId) return;
      this.resendingMessageId = msg.original_message_sid;
      this.resendData = {
        sid: msg.original_message_sid,
      };
      this.body = msg.body;
      this.$nextTick(() => {
        this.sendMessage().finally(() => {
          this.resendingMessageId = null;
        });
      });
    },
    // Optimistic send (T4, plan §1/§4). The service owns the whole send
    // lifecycle (placeholder, re-key, echo correlation, missed-event safety,
    // failure recovery) behind an adapter over component state; it is created
    // unconditionally and only exercised while `inboxRealtimeEnabled` is on.
    setupOptimisticSend() {
      if (this._optimisticSend) {
        return;
      }
      this._optimisticSend = new OptimisticSendService({
        sendContactMessage: (payload) => api.sendContactMessage(payload),
        getOpenThreadKey: () => this.getThreadKey(this.selectedThread) ?? null,
        getConversation: () => this.conversation,
        setConversation: (conversation) => {
          this.conversation = conversation;
        },
        getThreads: () => this.threads,
        setThreads: (threads) => {
          this.threads = threads;
        },
        getUnreadThreads: () => this.unreadThreads,
        setUnreadThreads: (unreadThreads) => {
          this.unreadThreads = unreadThreads;
        },
        getComposerBody: () => this.body,
        setComposerBody: (body) => {
          this.body = body;
        },
        getDraft: (contactId) => localStorage.getItem(`draft-${contactId}`),
        setDraft: (contactId, body) =>
          localStorage.setItem(`draft-${contactId}`, body),
        clearDraft: (contactId) =>
          localStorage.removeItem(`draft-${contactId}`),
        getCurrentUser: () => this.$store.state.user || {},
        getThread: (threadKey) =>
          this.threads?.[threadKey] ?? this.unreadThreads?.[threadKey] ?? null,
        fetchConversationPage: (thread) =>
          this.isInboxPaginationEnabled
            ? this.fetchContactMessages(thread, this.conversationLimit, 1)
            : this.fetchContactMessages(thread),
        onLegacySuccess: async () => {
          await this.fetchThreads();
          if (this.selectedThread) {
            this.selectThread(this.selectedThread, true);
          }
          this.refreshState();
        },
        notify: ({ type, message }) => this.$message({ type, message }),
        scrollToBottom: (threadKey) =>
          this.scrollConversationToBottom(threadKey),
      });
    },
    scrollConversationToBottom(
      threadKey = this.getThreadKey(this.selectedThread)
    ) {
      this.$nextTick(() => {
        // Don't scroll a conversation the user already navigated away from.
        if (!this.isSelectedThreadKey(threadKey)) return;
        const container = document.getElementById('conversation');
        if (container) {
          container.scrollTop = container.scrollHeight;
        }
      });
    },
    isSelectedThreadKey(threadKey) {
      return (
        threadKey != null &&
        this.getThreadKey(this.selectedThread) === threadKey
      );
    },
    // Bridge component-local inbox state to the shared realtime pipeline
    // (plan §4), gated behind `inboxRealtimeEnabled`: the bridge is never
    // instantiated while the flag is off. The composable owns all
    // WebSocket/event handling; this view only registers cheap getters/setters.
    // The WebSocket lifecycle stays owned by Inbox.vue (M1) and the 5-minute
    // idle poll is intentionally untouched.
    setupInboxRealtimeState() {
      if (this._inboxRealtime) {
        return;
      }
      this._inboxRealtime = useInboxRealtimeState({ store: this.$store });
      this._stopConnectionStatusWatch = watch(
        this._inboxRealtime.connectionStatus,
        (status) => {
          this.connectionStatus = status;
        },
        { immediate: true }
      );
      this._inboxRealtime.registerStateAccessors(
        this.buildInboxRealtimeAccessors()
      );
    },
    buildInboxRealtimeAccessors() {
      const vm = this;
      return {
        getThreads: () => vm.threads,
        // Reconcile calls this with a second `metadata` argument (a wholesale
        // page-1 replace); fanout patches call it with a single merged map.
        // Use `arguments.length` to tell them apart so only a reconcile resets
        // the All-list pagination cursors.
        setThreads(threads, metadata) {
          const isReconcileReplace = arguments.length >= 2;
          // Mirror fetchThreads: a wholesale replace must not drop an
          // in-progress new-message draft from the list.
          const pendingNewMessage = vm.getPendingNewMessageDraft();
          vm.threads = pendingNewMessage
            ? { [vm.NEW_THREAD_ID]: pendingNewMessage, ...threads }
            : threads;
          if (metadata && typeof metadata.total_count === 'number') {
            vm.totalThreadCount = metadata.total_count;
          }
          if (isReconcileReplace) {
            // Reconcile refetched page 1, so realign the cursor/flag with a
            // first-page baseline (mirrors fetchThreadsWithoutSelect).
            vm.offset = 1;
            const pageCount = metadata?.page_count;
            vm.hasMoreThreads =
              typeof pageCount === 'number'
                ? vm.offset < pageCount
                : Object.keys(threads || {}).length > 0;
            vm.resetReconciledConversationCursor();
          }
        },
        getConversation: () => vm.conversation,
        // Optional `forThreadKey` from reconcile (plan §8 F3): discard the
        // replace when the user has already switched conversations.
        setConversation: (conversation, forThreadKey) => {
          if (forThreadKey != null && !vm.isSelectedThreadKey(forThreadKey)) {
            return;
          }
          vm.conversation = conversation;
        },
        getUnreadKeys: () => vm.unreadKeys,
        setUnreadKeys: (unreadKeys) => {
          vm.unreadKeys = unreadKeys;
        },
        getUnreadThreads: () => vm.unreadThreads,
        // Reconcile passes a second `unreadKeys` argument (wholesale page-1
        // replace); fanout passes only the map. Reset the Unread cursors only
        // on a reconcile.
        setUnreadThreads(unreadThreads) {
          // Reconcile also passes a second `unreadKeys` argument; detect it via
          // arguments.length so only a reconcile resets the Unread cursors.
          const isReconcileReplace = arguments.length >= 2;
          vm.unreadThreads = unreadThreads;
          if (isReconcileReplace) {
            // Page 1 was just loaded; point the cursor at the next page so a
            // subsequent scroll does not refetch (and duplicate) page 1.
            vm.unreadOffset = 2;
            vm.hasMoreUnread = true;
            vm.resetReconciledConversationCursor();
          }
        },
        getActiveTab: () => vm.activeTab,
        getSearchQuery: () => vm.searchQuery,
        // Pagination params are only meaningful when pagination is enabled;
        // returning undefined otherwise lets reconcile do the full,
        // non-paginated fetch Conversations uses in that mode (no truncation).
        // The Unread tab keeps its own page size.
        getLimit: () => {
          if (!vm.isInboxPaginationEnabled) return undefined;
          return vm.activeTab === INBOX_TABS.UNREAD ? vm.unreadLimit : vm.limit;
        },
        // Reconcile does a wholesale replace, so it always fetches the first
        // page — like fetchThreads(true)/refetchThreads. Exposing the live
        // offset (which advances as pages load) would replace the whole list
        // with a single later page and drop rows.
        getOffset: () => (vm.isInboxPaginationEnabled ? 1 : undefined),
        // Reconcile refetches the newest conversation page (offset 1), matching
        // selectThread's initial load.
        getConversationLimit: () =>
          vm.isInboxPaginationEnabled ? vm.conversationLimit : undefined,
        getConversationOffset: () =>
          vm.isInboxPaginationEnabled ? 1 : undefined,
        getActiveThread: () => vm.selectedThread,
        getCurrentUserId: () => vm.$store.state.user?.id ?? null,
        getCurrentUser: () => vm.$store.state.user || null,
        setAccountUnreadCount: (count) => {
          vm.$store.commit('UPDATE_SMS_UNREAD', count);
        },
        refetchThreads: () => {
          // Refresh the list that is actually visible: the Unread tab owns its
          // own list/pagination, so refetch it rather than the hidden All list.
          // Silent: realtime fallbacks must not flash the conversation loader
          // (`main` is bound to globalLoading).
          if (vm.activeTab === INBOX_TABS.UNREAD) {
            vm.fetchUnreadThreads(true, { silent: true });
          } else {
            vm.fetchThreadsWithoutSelect({ silent: true });
          }
        },
        // Other-tab/user sender attribution (T5): one conversation-scoped GET.
        refetchOpenConversation: () =>
          vm.refetchOpenConversationForAttribution(),
        // Structured echo metadata from the state mapper → exact send↔echo
        // correlation in the optimistic-send service (no body heuristics).
        onOutboundEcho: (echo) => vm._optimisticSend?.handleOutboundEcho(echo),
        // Other-tab / inbound inserts grow the open conversation; keep the
        // latest bubble visible without a manual scroll.
        scrollToBottom: (threadKey) => vm.scrollConversationToBottom(threadKey),
      };
    },
    /**
     * Warm the session conversation_id → threadKey index when a thread is
     * opened so the first inbound fanout (payload has conversation_id only)
     * resolves as the open thread instead of falling through to a list +
     * conversation REST refetch.
     */
    seedConversationIdIndex(thread, threadKey = this.getThreadKey(thread)) {
      if (!this.isInboxRealtimeEnabled) return;
      if (thread?.conversation_id == null || threadKey == null) return;
      conversationIdIndex.set(thread.conversation_id, threadKey);
    },
    /**
     * Merge the newest conversation page into the open thread so other-tab /
     * other-user outbound bubbles pick up `sent_user` after `message.sent`.
     * Thread-affine across the await — a mid-fetch switch must not apply.
     */
    async refetchOpenConversationForAttribution() {
      const thread = this.selectedThread;
      if (!thread || thread.isNewMessage) return;

      const threadKey = this.getThreadKey(thread);
      try {
        const response = this.isInboxPaginationEnabled
          ? await this.fetchContactMessages(thread, this.conversationLimit, 1)
          : await this.fetchContactMessages(thread);

        if (this.getThreadKey(this.selectedThread) !== threadKey) return;

        const previousLength = this.conversation?.length ?? 0;
        const serverMessages = response?.conversation || [];
        let conversation = [...(this.conversation ?? [])];
        for (const serverMsg of serverMessages) {
          const serverId = serverMsg.message_id ?? serverMsg._id;
          if (serverId == null) continue;
          const existingIdx = findMessageIndexByMessageId(
            conversation,
            serverId
          );
          if (existingIdx === -1) {
            // Adopt an in-flight pending-* placeholder instead of inserting a
            // duplicate real row (self-send race vs attribution refetch).
            const pendingIdx = findPendingOutboundIndex(
              conversation,
              serverMsg
            );
            if (pendingIdx >= 0) {
              conversation[pendingIdx] = mergeWithStatusGuard(
                conversation[pendingIdx],
                {
                  ...serverMsg,
                  _id: serverId,
                  message_id: serverId,
                }
              );
              delete conversation[pendingIdx].pending;
            } else {
              conversation = insertMessageByCreatedAt(conversation, serverMsg);
            }
          } else {
            // Status-aware merge: a stale page must not regress delivered/failed
            // that a newer socket event already applied.
            conversation[existingIdx] = mergeWithStatusGuard(
              conversation[existingIdx],
              serverMsg
            );
            delete conversation[existingIdx].pending;
          }
        }
        // Merge updates `created_at` in place; re-sort so a prior WS insert
        // that used a skewed timestamp is repositioned to the correct index.
        conversation = sortConversationByCreatedAt(conversation);
        this.conversation = conversation;
        // message.sent-before-created other-tab path inserts via this refetch.
        if (conversation.length > previousLength) {
          this.scrollConversationToBottom(threadKey);
        }
      } catch {
        // Attribution-only enrichment — leave the bubble as rendered.
      }
    },
    // A reconcile replaces the open conversation with its newest page (offset
    // 1), so realign the conversation cursor/flag with that first-page
    // baseline. hasMoreMessages stays optimistic: a spurious "load older" that
    // returns nothing simply flips it back off without duplicating messages.
    resetReconciledConversationCursor() {
      this.conversationOffset = 1;
      this.hasMoreMessages = true;
    },
  },
};
</script>
<style lang="scss" scoped>
.conversation-container {
  height: 100%;
  overflow: hidden;
  min-height: 0;
}
.bb-main {
  padding: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.threads {
  background-color: white;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
.threads .thread {
  width: 100%;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  padding: 1rem;
  font-size: 0.75rem;
  border-bottom: 1px solid rgb(217, 231, 240);
  cursor: pointer;
  transition: all 150ms ease-in-out;
}
.threads .thread:hover,
.threads .thread.active {
  background-color: var(--xpl-color-purple-50);
}
.threads .new-sms-thread:hover,
.threads .new-sms-thread.active {
  background-color: rgba(244, 242, 255, 1);
}
.content {
  width: 100%;
  height: 100%;
  color: black;
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}
/* Reserve space for the fixed composer / opt-out banner so #conversation
   remains the only vertical scrollport (vh-based heights overflowed .content
   once failed-message footers made threads taller). */
.content--with-composer {
  padding-bottom: 11.3125rem;
}
.content--unsubscribed {
  padding-bottom: 4.5rem;
}

.conversation {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  padding-top: 1rem;
  padding-right: 1rem;
  padding-left: 1rem;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  flex-direction: column;
  overflow-x: hidden;
  overflow-y: auto;
  .growth-hub-active & {
    padding-top: 0;
  }
}
.message {
  min-width: 0;
  max-width: 29rem;
  width: 29rem;
  margin-bottom: 1.5rem;
  box-sizing: border-box;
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
.message.account.new-sms {
  display: flex;
  align-items: flex-end;
  flex-direction: column;
}
.message.own.new-sms {
  display: flex;
  align-items: flex-start;
  flex-direction: column;
}
.message.account .message-footer {
  text-align: right;
}
.message.account .message-inner {
  background-color: #6923f4;
  color: rgb(255, 255, 255);
  border-bottom-right-radius: 0;
}
/* Outbound lifecycle (T5): pending is subtle; created gets a border highlight. */
.message.account.is-pending .message-inner {
  opacity: 0.65;
}
.message.account.is-message-created .message-inner {
  box-shadow: inset 0 0 0 2px var(--xpl-color-purple-100);
}
.message-pending-affordance {
  display: inline-flex;
  align-items: center;
  margin-right: 0.25rem;
  vertical-align: middle;
  color: var(--xpl-color-gray-400);
}
.message-footer {
  font-size: 0.75rem;
  color: rgb(139, 155, 172);
  max-width: 100%;
  overflow-wrap: anywhere;
}
.message-failed-status {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
  max-width: 100%;
  color: red;
}
.composer {
  position: fixed;
  width: calc(100% - (32.5rem + 1.875rem));
  bottom: 0;
  padding: 2rem;
  margin-left: 1rem;
  background-color: rgb(255, 255, 255);
  border: 1px solid var(--xpl-color-gray-400);
  margin-bottom: 0;
}
.new-composer {
  width: calc(100% - (19rem + 1.875rem));
}
.aqua-tots-composer {
  width: calc(100% - (19rem + 13.75rem + 1.875rem));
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
}
.threads img {
  display: block;
  margin-left: auto;
  margin-right: auto;
  width: 50%;
}
.threads .empty {
  text-align: center;
}
.thread .new-unread {
  margin-right: 0.5rem;
  align-self: baseline;
}
.thread :deep(xpl-icon) {
  color: var(--xpl-color-secondary-lm);
  margin-right: 1rem;
}
.thread .new-unread :deep(xpl-icon) {
  transition: opacity 0.3s ease-in-out;
}
.message .message-subscription {
  font-size: 0.75rem;
  width: 100%;
  text-align: center;
  color: rgb(139, 155, 172);
}
.bb-aside.threads-container {
  background-color: white;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.bb-aside .filter {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.43;
  color: #00152a;
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
}
.threads-search-container {
  flex: 1;
  min-width: 0;
}
.threads-search-container .search-bar {
  margin-bottom: 0;
}
.search-bar .form-control {
  border-radius: 28px;
  height: 42px;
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
.content > .search-container {
  display: flex;
  align-items: flex-start;
  width: 100%;
  min-height: 4.75rem;
  background: var(--xpl-color-gray-0);
  flex-direction: row;
  justify-content: space-between;
  padding: 10px !important;
  flex-shrink: 0;
}
.search-container-new-message {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 4.75rem;
  background: var(--xpl-color-gray-0);
  flex-shrink: 0;
}
.noheader {
  width: 0px;
}
.search {
  margin-left: 0.5rem;
}
.search-header {
  margin-left: 1.25rem;
}

.search-wrapper {
  width: 39.56rem;
}

.new-message-icon {
  font-size: 0.85rem;
  height: 1.5rem;
  cursor: pointer;
  display: flex;
  align-items: center;
}

.contact-detail {
  display: flex;
  gap: 10px;
  text-decoration: none;
  align-items: center;
  color: var(--xpl-color-secondary-lm);

  span {
    font-size: 20px;
  }
}
.thread-contact-details {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.125rem 0;
}
.thread-contact-primary {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.thread-contact-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem 0.75rem;
  font-size: 0.75rem;
  color: rgb(97, 112, 128);
}
.thread-contact-meta span {
  overflow-wrap: anywhere;
}
.matched-contacts-summary {
  width: fit-content;
  padding: 0.125rem 0.5rem;
  border: none;
  border-radius: 999px;
  background: var(--xpl-color-purple-50);
  color: var(--xpl-color-secondary-lm);
  font-size: 0.6875rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 150ms ease-in-out;

  &:hover {
    background: var(--xpl-color-purple-100);
  }
}
.tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
  padding: 5px 10px;
}
.tabs button {
  padding: 5px 10px;
  background-color: transparent;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: #272431;
  display: flex;
  align-items: center;
  flex-direction: row;
  gap: 5px;
}
.tabs button.active {
  background-color: transparent;
  border-bottom: 1px solid #f44e27;
}
.unread-circle {
  border-radius: 50px;
  background-color: #ffdccb;
  width: 15px;
  height: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 600;
}
.new-message-button {
  padding: 0;
  flex-shrink: 0;
  height: 42px;
  width: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.next-tab-icon {
  padding-top: 0.3rem;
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

.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  gap: 0.5rem;
  color: var(--xpl-color-secondary-lm);
  font-size: 0.875rem;
}

.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--xpl-color-gray-300);
  border-top: 2px solid var(--xpl-color-purple-500);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
</style>
