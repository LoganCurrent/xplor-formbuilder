<template>
  <div class="bb-container inbox-page">
    <header class="bb-header" v-if="!$isGrowthHubActive">
      <div class="display-small">SMS Text Messaging</div>
    </header>
    <div class="bb-container inner">
      <aside class="bb-aside sidebar" v-if="isAquaTotsAccount">
        <div class="links">
          <div
            :class="['right', 'link', tabs.inbox ? 'active' : '']"
            @click="toggleTab('inbox')"
          >
            SMS Inbox
          </div>
          <div
            :class="['right', 'link', tabs.keyword_replies ? 'active' : '']"
            @click="toggleTab('keyword_replies')"
          >
            SMS Keyword Replies
          </div>
        </div>
      </aside>
      <Conversations v-if="tabs.inbox" />
      <KeywordReplies v-if="tabs.keyword_replies && isAquaTotsAccount" />
    </div>
  </div>
</template>
<script>
import { useInboxRealtime } from '@/utils/inbox-realtime/useInboxRealtime';
import Conversations from './Conversations.vue';
import KeywordReplies from './KeywordReplies.vue';

export default {
  components: {
    Conversations,
    KeywordReplies,
  },
  setup() {
    useInboxRealtime();
  },
  data() {
    return {
      tabs: {
        inbox: true,
        keyword_replies: false,
      },
    };
  },
  computed: {
    isAquaTotsAccount() {
      const account = this.$store.getters.contextAccount;
      return (
        account &&
        account.franchises &&
        account.franchises.indexOf('aqua-tots') > -1
      );
    },
    isInboxViewportHeightFixEnabled() {
      return (
        this.$store.getters?.featureFlags?.inboxViewportHeightFixEnabled ===
        true
      );
    },
  },
  mounted() {
    // eslint-disable-next-line
    document.title = `SMS Text Messaging | ${this.$store.getters.brandName}`;
    document.documentElement.classList.add('inbox-route-active');
    document.body.classList.add('inbox-route-active');
    this._inboxActive = true;
    // Stable handler reference so window/visualViewport listeners can be both
    // added and removed (and shared with the observers below).
    this._scheduleInboxPositionUpdate = () => {
      if (!this._inboxActive) return;
      this.updateInboxPosition();
    };
    this.$nextTick(() => {
      if (!this._inboxActive) return;

      this._scheduleInboxPositionUpdate();
      this._inboxResizeObserver = new ResizeObserver(
        this._scheduleInboxPositionUpdate
      );
      this._inboxMutationObserver = new MutationObserver(
        this._scheduleInboxPositionUpdate
      );
      const app = document.getElementById('app');
      if (app) {
        this._inboxResizeObserver.observe(app);
        this._inboxMutationObserver.observe(app, {
          attributes: true,
          attributeFilter: ['class'],
        });
      }

      // The observers above only react to changes on #app. On iOS Safari the
      // visible area also changes when the browser toolbar collapses/expands,
      // which does not resize #app, so the panel height must be recomputed
      // from visualViewport events as well (plus rotation/resize). Gated by a
      // flag so the height behavior can be rolled out/back independently.
      if (this.isInboxViewportHeightFixEnabled) {
        this.addViewportListeners();
      }
    });
  },
  created() {
    this.applyTabFromQuery(this.$route.query.tab);
  },
  beforeUnmount() {
    this._inboxActive = false;
    document.title = this.$store.getters.brandName;
    document.documentElement.classList.remove('inbox-route-active');
    document.body.classList.remove('inbox-route-active');
    this._inboxResizeObserver?.disconnect();
    this._inboxResizeObserver = null;
    this._inboxMutationObserver?.disconnect();
    this._inboxMutationObserver = null;
    this.removeViewportListeners();
    this._scheduleInboxPositionUpdate = null;
  },
  watch: {
    // ConfigCat flags resolve asynchronously, so the inbox can mount before
    // the flag flips to true. React to that change so the height fix activates
    // (or reverts) without requiring a remount.
    isInboxViewportHeightFixEnabled(enabled) {
      if (!this._inboxActive) return;
      if (enabled) {
        this.addViewportListeners();
        this.updateInboxPosition();
      } else {
        this.removeViewportListeners();
        if (this.$el) this.$el.style.height = '';
      }
    },
  },
  methods: {
    addViewportListeners() {
      if (this._viewportListenersAttached || !this._scheduleInboxPositionUpdate)
        return;
      window.addEventListener('resize', this._scheduleInboxPositionUpdate);
      window.addEventListener(
        'orientationchange',
        this._scheduleInboxPositionUpdate
      );
      window.visualViewport?.addEventListener(
        'resize',
        this._scheduleInboxPositionUpdate
      );
      this._viewportListenersAttached = true;
    },
    removeViewportListeners() {
      if (
        !this._viewportListenersAttached ||
        !this._scheduleInboxPositionUpdate
      )
        return;
      window.removeEventListener('resize', this._scheduleInboxPositionUpdate);
      window.removeEventListener(
        'orientationchange',
        this._scheduleInboxPositionUpdate
      );
      window.visualViewport?.removeEventListener(
        'resize',
        this._scheduleInboxPositionUpdate
      );
      this._viewportListenersAttached = false;
    },
    updateInboxPosition() {
      const app = document.getElementById('app');
      if (!app || !this.$el) return;

      const appTop = app.getBoundingClientRect().top;
      const legacyNavbarOffset = this.$isGrowthHubActive ? 0 : 52;
      const top = Math.round(appTop + legacyNavbarOffset);
      this.$el.style.top = `${top}px`;

      if (!this.isInboxViewportHeightFixEnabled) return;

      // Pin the panel height to the visual viewport rather than relying on the
      // CSS `bottom: 0`. On iOS Safari a fixed element's `bottom` resolves
      // against the layout viewport, which extends behind the collapsing
      // toolbar; the flex-grow conversation list then receives zero usable
      // height and the inbox renders blank. visualViewport reflects the
      // actually-visible area on every platform, so deriving the height from it
      // keeps the list visible on iOS while staying equivalent elsewhere.
      const viewportHeight =
        window.visualViewport?.height ?? window.innerHeight;
      this.$el.style.height = `${Math.max(0, Math.round(viewportHeight - top))}px`;
    },
    applyTabFromQuery(tab) {
      if (tab === 'inbox') {
        this.tabs.inbox = true;
        this.tabs.keyword_replies = false;
        return;
      }
      if (tab === 'keyword_replies' && this.isAquaTotsAccount) {
        this.tabs.inbox = false;
        this.tabs.keyword_replies = true;
      }
    },
    toggleTab(tab) {
      this.applyTabFromQuery(tab);
      if (
        tab === 'inbox' ||
        (tab === 'keyword_replies' && this.isAquaTotsAccount)
      ) {
        this.$router.push({ query: { tab } });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-header {
  z-index: 10;
}
.bb-main {
  padding: 0;
}

.inbox-page {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  flex: none;
  flex-direction: column;
  overflow: hidden;
  z-index: 1;
}

.inner {
  flex: 1;
  min-height: 0;
  overflow: hidden;

  > * {
    flex: 1;
    min-height: 0;
    width: 100%;
  }
}

.bb-header {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  border-bottom: 1px solid var(--xpl-color-gray-400);
  width: 100%;
}

.sidebar {
  background-color: rgba(248, 249, 250, 0.8);
  padding-top: 2.625rem;
  max-width: 220px;
}

.sidebar .links .link {
  font-weight: 400;
  cursor: pointer;
  transition: all 150ms ease-in-out;
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.33;
  letter-spacing: 0.15px;
  color: #617080;
  text-transform: uppercase;
  margin-bottom: 1rem;
  padding: 4px 16px;
  border-right: 3px solid transparent;
}

.sidebar .links .link.right {
  padding-left: 1.6rem;
}

.sidebar .links .link.disabled {
  cursor: initial;
}

.sidebar .links .link:hover:not(.disabled),
.sidebar .links .link.active {
  background-color: var(--xpl-color-secondary-bg-lm);
}
</style>
<style lang="scss">
html.inbox-route-active,
body.inbox-route-active {
  overflow: hidden;
}
</style>
