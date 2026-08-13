<template>
  <div>
    <div
      v-if="!$isGrowthHubActive"
      :class="['nav-subheader', CONTACTS_TABS.CONTACT_LISTS ? 'fixed' : '']"
      v-cloak
    >
      <div>Contacts</div>
      <div class="nav-pills">
        <a
          :class="[activeTab === CONTACTS_TABS.ALL ? 'active' : '', 'pill']"
          href="/contacts/"
          >All Contacts</a
        >
        <a
          :class="[
            activeTab === CONTACTS_TABS.CONTACT_LISTS ? 'active' : '',
            'pill',
          ]"
          href="/contacts/lists"
          >Segments</a
        >
        <a
          :class="[
            activeTab === CONTACTS_TABS.EMBEDDABLE_FORMS ? 'active' : '',
            'pill',
          ]"
          href="/contacts/embed"
          >Sign Up Forms</a
        >
        <a
          :class="[activeTab === CONTACTS_TABS.FUNNELS ? 'active' : '', 'pill']"
          href="/contacts/funnels"
          v-if="$store.getters.contextAccount.funnel_enabled"
          style="display: flex"
          >Funnels<span class="tag text-uppercase">beta</span></a
        >
      </div>
    </div>

    <div>
      <AllContacts v-if="activeTab === CONTACTS_TABS.ALL" />
      <ContactLists v-if="activeTab === CONTACTS_TABS.CONTACT_LISTS" />
      <EmbeddableForms v-if="activeTab === CONTACTS_TABS.EMBEDDABLE_FORMS" />
      <Funnels v-if="activeTab === CONTACTS_TABS.FUNNELS" />
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  onMounted,
  onBeforeUnmount,
  getCurrentInstance,
  watch,
} from 'vue';
import AllContacts from '@/components/Contacts/AllContacts.vue';
import ContactLists from '@/components/ContactsV2/ContactLists.vue';
import EmbeddableForms from '@/components/Contacts/EmbeddableForms.vue';
import Funnels from '@/components/Contacts/Funnels.vue';
import { stripAccountIdPrefix } from '@/router/accountScopedRoutes';
import { useRoute } from '@/utils/vue3-upgrade';

const instance = getCurrentInstance();
const route = useRoute();

const CONTACTS_TABS = {
  ALL: '',
  CONTACT_LISTS: 'lists',
  EMBEDDABLE_FORMS: 'embed',
  FUNNELS: 'funnels',
};

const activeTab = ref(CONTACTS_TABS.ALL);

function setTabsByPath(path) {
  // multiAccountEnabled prefixes paths as /{account_id}/contacts/…;
  // compare against the account-agnostic form so tabs still resolve.
  const agnosticPath = stripAccountIdPrefix(path);
  if (agnosticPath === '/contacts/lists') {
    activeTab.value = CONTACTS_TABS.CONTACT_LISTS;
  } else if (agnosticPath === '/contacts/embed') {
    activeTab.value = CONTACTS_TABS.EMBEDDABLE_FORMS;
  } else if (agnosticPath === '/contacts/funnels') {
    activeTab.value = CONTACTS_TABS.FUNNELS;
  } else {
    activeTab.value = CONTACTS_TABS.ALL;
  }
}

onMounted(() => {
  setTabsByPath(route.path);
  // eslint-disable-next-line
  document.title = `Contacts | ${instance.proxy.$store.getters.brandName}`;
});

onBeforeUnmount(() => {
  // eslint-disable-next-line
  document.title = instance.proxy.$store.getters.brandName;
});

watch(route, () => setTabsByPath(route.path));
</script>
<style lang="scss" scoped>
.nav-subheader.fixed {
  position: fixed;
  z-index: 3;
}
.container-fluid {
  padding-left: 4rem;
  padding-right: 4rem;
  padding-top: 2.25rem;
}

.container-header {
  display: flex;
  justify-content: space-between;
}

a.pill:hover {
  text-decoration: none;
}

.tag {
  font-size: 0.5rem;
  line-height: 1rem;
  margin-left: 0.5rem;
  padding: 0.125rem 0.5rem;
  background-color: #f3f7f9;
  color: #1d364b;
  height: auto;
  border-radius: 6px;
  text-align: center;
  border: 1px solid #cdd7e2;
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: auto;
}

.with-sidebar {
  margin-left: 250px;
}
</style>
