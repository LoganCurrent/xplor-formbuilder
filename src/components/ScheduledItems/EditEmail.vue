<template>
  <div
    class="bb-container"
    :loading="loading"
    style="display: block"
    v-if="email"
  >
    <EmailHeader
      :title="scheduledEmail ? scheduledEmail.name : campaignItem.name"
      :lastUpdated="email.updated_at"
      :saving="saving"
      :isEditingFooter="editingFooter"
      :scheduledEmail="scheduledEmail"
      :campaignItem="campaignItem"
      :saveValidator="saveValidator"
      :showCompanyBrand="
        !$store.state.user.current_account.brand_restriction &&
        ((scheduledEmail && scheduledEmail.type === 'full') ||
          (campaignItem && campaignItem.type === 'email'))
      "
      @close="closeEdit"
      @close-and-queue="closeEditAndQueue"
      @close-footer="closeFooterEdit"
      @open-brand="openCompanyBrandModal"
    />
    <div class="container" v-if="email">
      <div
        class="sidebar rich"
        v-if="email.type === 'rich'"
        :class="{ 'growth-hub-active': $isGrowthHubActive }"
      >
        <div class="small">Available Personalizations</div>
        <div
          class="personalizations"
          v-if="
            $store.state.user.current_account.active_vendors.indexOf(
              'pike13'
            ) === -1
          "
        >
          <div class="personalization">
            First Name
            <a
              href="#"
              @click.prevent="copyPersonalization('first_name', 'there')"
              >Copy</a
            >
          </div>
          <div class="personalization">
            Last Name
            <a
              href="#"
              @click.prevent="copyPersonalization('last_name', 'there')"
              >Copy</a
            >
          </div>
          <div
            v-if="!$store.getters.isUIAVendor"
            class="personalization"
            data-test-month-to-date-visits
          >
            Month to date visits
            <a href="#" @click.prevent="copyPersonalization('visits_mtd')"
              >Copy</a
            >
          </div>
          <div
            v-if="!$store.getters.isUIAVendor"
            class="personalization"
            data-test-last-instructor
          >
            Last Instructor
            <a href="#" @click.prevent="copyPersonalization('last_instructor')"
              >Copy</a
            >
          </div>
          <div
            v-if="!$store.getters.isUIAVendor"
            class="personalization"
            data-test-last-visit-date
          >
            Last visit date (e.g. May 7th)
            <a href="#" @click.prevent="copyPersonalization('last_visit_at')"
              >Copy</a
            >
          </div>
          <template v-if="$store.getters.isUIAVendor">
            <div
              class="personalization"
              v-for="merge_tag in $store.state.user.current_account.merge_tags"
              :key="merge_tag.id"
            >
              {{ merge_tag.label }}
              <a
                href="#"
                @click.prevent="copyPersonalization(merge_tag.identifier, null)"
                >Copy</a
              >
            </div>
          </template>
        </div>
        <div
          class="personalizations"
          v-if="
            $store.state.user.current_account.active_vendors.indexOf('pike13') >
            -1
          "
        >
          <div class="personalization">
            First Name
            <a
              href="#"
              @click.prevent="copyPersonalization('first_name', 'there')"
              >Copy</a
            >
          </div>
          <div class="personalization">
            Last Name
            <a
              href="#"
              @click.prevent="copyPersonalization('last_name', 'there')"
              >Copy</a
            >
          </div>
        </div>
      </div>

      <div
        class="sidebar full-email"
        v-if="email.type === 'full'"
        :class="{ 'growth-hub-active': $isGrowthHubActive }"
      >
        <div
          class="building-blocks"
          v-if="
            (currentElement === null &&
              currentSection === null &&
              !confirmEditingFooter) ||
            (editingFooter &&
              currentElement === null &&
              currentSection === null)
          "
        >
          <a
            href="#"
            class="block"
            @click.prevent="
              currentSection = section;
              currentElement = null;
            "
            v-for="section in email_sections"
            :key="section.id"
          >
            <img
              :src="
                'https://assets.brandbot.com/public/icons/blocks/' +
                section.name.replace(/ /g, '+') +
                '.svg'
              "
            />
            {{ section.name }}
            <ApolloIcon icon="chevron-right" :size="16" />
          </a>
        </div>

        <ConfirmEditingFooter v-if="confirmEditingFooter && !editingFooter" />
        <SelectionBlock
          :currentSection="currentSection"
          :editingFooter="editingFooter"
          v-if="currentSection"
        />
        <EditBlock :currentElement="currentElement" v-if="currentElement" />
      </div>

      <div class="content">
        <div class="email-details-header">
          <div class="display-medium title-text">Email Details</div>
          <div v-if="!edit_details">
            <ApolloButton variant="primary" @click="toggleEditDetails">
              Edit Details
            </ApolloButton>
          </div>
        </div>

        <BbCard class="bb-card" v-if="!edit_details">
          <div class="bb-row">
            <div style="width: 16.67%" class="label bb-col">Subject Line</div>
            <div class="bb-col" style="width: 41.67%">
              <div>{{ email.subject || '&nbsp;' }}</div>
              <div class="text-muted">{{ email.pre_header }}</div>
            </div>
          </div>
          <div class="bb-row">
            <div style="width: 16.67%" class="label bb-col">From Info</div>
            <div class="bb-col" style="width: 41.67%">
              {{ email.from_name }}
              <span class="text-muted">({{ email.from_address }})</span>
            </div>
          </div>
          <div
            class="bb-row"
            v-if="
              email.recipients_lists && email.exclusions_lists && !campaignItem
            "
          >
            <div style="width: 16.67%" class="label bb-col">Recipients</div>
            <div class="bb-col" style="width: 41.67%">
              <div>
                <span
                  v-for="list in email.recipients_lists"
                  :key="list.id"
                  style="margin-right: 0.5rem"
                >
                  {{ list.name }}
                  <span class="text-muted" v-if="list.total || list.subscribed"
                    >({{
                      $filters.prettyNumber(list.total || list.subscribed)
                    }})</span
                  >
                </span>
              </div>
              <div class="text-muted" v-if="email.exclusions_lists.length">
                Exclude:
                <span
                  v-for="list in email.exclusions_lists"
                  :key="list.id"
                  style="margin-right: 0.5rem"
                >
                  {{ list.name }}
                  <span v-if="list.total || list.subscribed"
                    >({{
                      $filters.prettyNumber(list.total || list.subscribed)
                    }})</span
                  >
                </span>
              </div>
            </div>
          </div>
        </BbCard>
        <!-- if edit_details == true -->
        <BbCard class="bb-card" v-else>
          <BBForm @submit.prevent>
            <BBFormItem>
              <label for="subject">Subject Line</label>
              <ApolloInput
                id="subject"
                v-model="email.subject"
                ref="subjectLine"
                placeholder="Write a great header here!"
              />
            </BBFormItem>

            <BBFormItem>
              <label for="pre_header">Preview Text</label>
              <ApolloInput
                type="text"
                id="pre_header"
                v-model="email.pre_header"
                placeholder="This is the gray preview text next to your subject line. It helps with open rate!"
              />
              <div class="small text-muted">
                This is the preview that shows in your contact’s inbox
              </div>
            </BBFormItem>

            <div class="bb-row">
              <div class="bb-col" style="width: 50%">
                <BBFormItem>
                  <label>Sending Address</label>
                  <ApolloSelect
                    v-model="from_address"
                    filterable
                    value-key="uuid"
                    placeholder="Select a Verified Email"
                    :choices="verifiedEmailChoices"
                    style="width: 100%"
                  />

                  <div class="small text-muted">
                    To add verified email addresses go to settings.
                  </div>
                </BBFormItem>
              </div>
              <div class="bb-col" style="width: 50%">
                <BBFormItem>
                  <label for="from_name">From Name</label>
                  <ApolloInput id="from_name" v-model="email.from_name" />
                  <div class="small text-muted">
                    Make this something your contacts will recognize.
                  </div>
                </BBFormItem>
              </div>
            </div>

            <BBFormItem>
              <label for="replyto_address">Reply-To</label>
              <ApolloInput
                id="replyto_address"
                v-model.trim="email.replyto_address"
              />
            </BBFormItem>

            <BBFormItem v-if="!campaignItem">
              <label>Recipients</label>
              <ApolloSelect
                v-model="email.recipients_lists"
                mode="multi"
                filterable
                value-key="uuid"
                placeholder="Type to search"
                :choices="contactListChoices"
                style="width: 100%"
              />

              <xpl-badge
                v-if="hasRecipientsSelected"
                variant="warning"
                class="segment-count-badge"
              >
                <div v-if="segmentCountLoading">
                  <BBLoader width="16px" height="16px" />
                  Generating expected segment count...
                </div>
                <div v-else>
                  There are currently
                  {{ $filters.prettyNumber(totalSegmentCount) }} contacts in
                  this segment(s)
                </div>
              </xpl-badge>

              <div class="small text-muted">
                Contacts that are in multiple lists will only be sent one email
              </div>
            </BBFormItem>

            <BBFormItem v-if="!campaignItem">
              <label>Exclude these lists</label>
              <ApolloSelect
                v-model="email.exclusions_lists"
                mode="multi"
                filterable
                value-key="uuid"
                placeholder="Type to search"
                :choices="contactListChoices"
                style="width: 100%"
              />
              <div class="small text-muted">
                Contacts in these lists will not receive this email
              </div>
            </BBFormItem>

            <BBFormItem>
              <ApolloButton variant="primary" @click.stop="saveDetails">
                Save Details
              </ApolloButton>
            </BBFormItem>
          </BBForm>
        </BbCard>

        <div class="rich-email-card" v-if="email.type === 'rich'">
          <div class="display-medium title-text">Email Body</div>
          <BbCard class="email-body rich bb-card" v-show="email">
            <div class="card-body">
              <form @submit.prevent>
                <textarea ref="body"></textarea>
              </form>
            </div>
          </BbCard>
        </div>

        <div class="full-email-preview" v-if="email.type === 'full'">
          <div class="email-details-header">
            <div class="display-medium title-text">Preview</div>
            <ApolloInputColor
              v-if="!$store.state.user.current_account.brand_restriction"
              v-model="container_bg_color.hex"
              @change="(hex) => changeContainerBackgroundColor({ hex })"
              label="Change Background Color"
            />
          </div>
          <BbCard class="email-body bb-card" style="margin-top: 1rem">
            <div
              class="email-preview"
              v-if="email_preview"
              v-html="email_preview"
            ></div>
          </BbCard>
        </div>
      </div>
    </div>
    <BrandBuilder v-if="brand_builder" />
    <LandingPageModal v-if="landing_page" :name="landingPageName" />
    <AssetBrowserModal v-if="show_asset_browser_modal" />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import BrandBuilder from '@/components/FullEmailEditor/BrandBuilder/BrandBuilder.vue';
import AssetBrowserModal from '@/components/FullEmailEditor/EditBlocks/AssetBrowserModal.vue';
import LandingPageModal from '@/components/FullEmailEditor/EditBlocks/LandingPageModal.vue';
import _ from 'lodash';
import { seedUuids, markAsFooterElement } from '@/mjml';
// eslint-disable-next-line
import tinymce from 'tinymce';
import 'tinymce/themes/modern';
import 'tinymce/plugins/link';
import 'tinymce/plugins/autoresize';
import 'tinymce/plugins/textcolor';
import 'tinymce/plugins/paste';
import 'tinymce/plugins/lists';
import EditBlock from './EditBlock.vue';
import SelectionBlock from './SelectionBlock.vue';
import ConfirmEditingFooter from './ConfirmEditingFooter.vue';
import EmailHeader from '@/components/FullEmailEditor/EmailHeader.vue';

export default {
  props: ['scheduledEmail', 'campaignItem', 'emailId'],
  components: {
    EditBlock,
    SelectionBlock,
    ConfirmEditingFooter,
    BrandBuilder,
    LandingPageModal,
    AssetBrowserModal,
    EmailHeader,
  },
  data() {
    return {
      show_asset_browser_modal: false,
      landing_page: false,
      brand_builder: false,
      container_bg_color: {
        hex: null,
      },
      saving: false,
      verified_emails: [],
      from_address: null,
      contact_lists: [],
      recipients_list: [],
      exclusions_list: [],
      body: null,
      edit_details: false,
      email_preview: null,
      currentElement: null,
      currentSection: null,
      email_sections: [],
      save_interval: null,
      confirmEditingFooter: false,
      editingFooter: false,
      email: null,
      loading: false,
      segmentCountLoading: false,
      totalSegmentCount: 0,
      groupContactListCache: new Map(),
    };
  },
  mounted() {
    api
      .getEmail(this.emailId)
      .then((response) => {
        this.email = response.email;
        this.fetchVerifiedEmails();
        if (this.email.type === 'rich') {
          this.$nextTick(() => {
            this.initTinyMCE();
            if (this.email.subject === '') this.$refs.subjectLine?.focus();
          });
        } else {
          this.refreshPreview();
        }
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });

    api
      .getListsForEmailsV2()
      .then((response) => {
        this.contact_lists = response.lists;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });

    if (
      (this.scheduledEmail && this.scheduledEmail.type === 'full') ||
      (this.campaignItem &&
        this.campaignItem.email &&
        this.campaignItem.email.type === 'full')
    ) {
      api
        .getEmailEditorSections()
        .then((response) => {
          this.email_sections = response.sections;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    }

    EventBus.$on('landing_page.open', () => {
      Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
        el.remove()
      );
      this.landing_page = true;
    });

    EventBus.$on('landing_page.close', () => {
      this.landing_page = false;
    });

    EventBus.$on('asset_browser.open', () => {
      Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
        el.remove()
      );
      this.show_asset_browser_modal = true;
    });

    EventBus.$on('asset_browser.close', () => {
      this.show_asset_browser_modal = false;
    });

    EventBus.$on('brand_builder.close', () => {
      this.brand_builder = false;
    });

    EventBus.$on('editor.click.element', (bbUuid) => {
      this.findElement(this.email.body, bbUuid);
    });

    EventBus.$on('preview_refresh', () => {
      this.refreshPreview();
    });

    EventBus.$on('email.edit.attributes', () => {
      this.refreshPreview();
    });

    // We need to add the fonts to the mj-head
    EventBus.$on('email.edit.fonts', (payload) => {
      this.editMjmlHead(payload);
    });

    EventBus.$on('editor.close', () => {
      this.currentElement = null;
      Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
        el.remove()
      );
      if (this.editingFooter) {
        this.saveFooter(false);
      } else {
        this.saveBody();
      }
    });

    EventBus.$on('selection_block.close', () => {
      this.currentSection = null;
    });

    EventBus.$on('editor.drop.element', (position, siblingUuid, payload) => {
      if (!this.editingFooter) {
        this.insertElement(position, siblingUuid, seedUuids(payload));
      } else {
        this.insertElement(
          position,
          siblingUuid,
          markAsFooterElement(seedUuids(payload))
        );
      }
    });

    EventBus.$on('editor.footer.edit.confirm', () => {
      Array.from(document.getElementsByClassName('bb-selected'), (el) =>
        el.classList.remove('bb-selected')
      );

      this.confirmEditingFooter = true;
      this.editingFooter = true;
    });
  },
  created() {
    if (
      (this.scheduledEmail && this.scheduledEmail.type === 'full') ||
      (this.campaignItem &&
        this.campaignItem.email &&
        this.campaignItem.email.type === 'full')
    ) {
      document.addEventListener('click', this.handleClickEvents, false);
    }
  },
  updated() {
    if (
      (this.scheduledEmail && this.scheduledEmail.type === 'full') ||
      (this.campaignItem &&
        this.campaignItem.email &&
        this.campaignItem.email.type === 'full')
    ) {
      const editableElements = document.getElementsByClassName('bb-edit');
      if (editableElements.length) {
        Array.from(editableElements, (el) =>
          el.addEventListener('click', this.onBBEditClick, false)
        );
      }

      if (this.editingFooter) {
        Array.from(
          document.querySelectorAll('div.mj-wrapper:not(.bb-footer)'),
          (el) => {
            el.style.opacity = '.1';
            return true;
          }
        );
      } else {
        Array.from(
          document.querySelectorAll('div.mj-wrapper:not(.bb-footer)'),
          (el) => {
            el.style.opacity = '1';
            return true;
          }
        );
      }
    }
  },
  beforeUnmount() {
    clearInterval(this.save_interval);
    EventBus.$off('brand_builder.close');
    EventBus.$off('landing_page.open');
    EventBus.$off('landing_page.close');
    EventBus.$off('editor.click.element');
    EventBus.$off('editor.close');
    EventBus.$off('selection_block.close');
    EventBus.$off('preview_refresh');
    EventBus.$off('email.edit.attributes');
    EventBus.$off('email.edit.fonts');
    EventBus.$off('editor.drop.element');
    EventBus.$off('editor.footer.edit.confirm');
    EventBus.$off('asset_browser.open');
    EventBus.$off('asset_browser.close');

    if (
      (this.scheduledEmail && this.scheduledEmail.type === 'full') ||
      (this.campaignItem &&
        this.campaignItem.email &&
        this.campaignItem.email.type === 'full')
    ) {
      Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
        el.remove()
      );
      document.removeEventListener('click', this.handleClickEvents, false);
      document.removeEventListener('click', this.onBBEditClick, false);
    }
  },
  computed: {
    verifiedEmailChoices() {
      return this.verified_emails.map((item) => ({
        label: item.email,
        value: item,
      }));
    },
    contactListChoices() {
      return this.contact_lists.map((group) => ({
        groupName: group.group,
        options: group.data.map((option) => ({
          label: option.name,
          value: option,
        })),
      }));
    },
    saveValidator() {
      if (
        this.email.subject === '' ||
        this.email.recipients_lists.length === 0
      ) {
        return false;
      }
      return true;
    },
    landingPageName() {
      if (this.campaignItem) {
        return this.campaignItem.name;
      }

      return this.scheduledEmail.name;
    },
    hasRecipientsSelected() {
      return (
        this.email &&
        this.email.recipients_lists &&
        this.email.recipients_lists.length > 0
      );
    },
  },
  watch: {
    email(newEmail) {
      if (newEmail.subject === '' && newEmail.recipients_lists.length === 0) {
        this.edit_details = true;
      }

      if (
        newEmail &&
        newEmail.recipients_lists &&
        newEmail.recipients_lists.length > 0
      ) {
        setTimeout(() => {
          this.calculateSegmentCounts(newEmail.recipients_lists);
        }, 200);
      }
    },
    'email.recipients_lists': {
      handler(newRecipientsLists) {
        if (newRecipientsLists && newRecipientsLists.length > 0) {
          this.calculateSegmentCounts(newRecipientsLists);
        } else {
          this.totalSegmentCount = 0;
        }
      },
      deep: true,
    },
  },
  methods: {
    toggleEditDetails() {
      this.edit_details = true;
      Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
        el.remove()
      );
    },
    openCompanyBrandModal() {
      this.brand_builder = !this.brand_builder;
    },
    onBBEditClick(event) {
      event.stopPropagation();
      event.preventDefault();
      const target = event.target || event.srcElement;
      const intendedTarget = target.closest('.bb-edit');
      const closestMjWrapper = intendedTarget.closest('.mj-wrapper');
      Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
        el.remove()
      );

      if (
        closestMjWrapper.classList.contains('bb-footer') !== this.editingFooter
      ) {
        this.currentElement = null;
        this.currentSection = null;
        this.confirmEditingFooter = true;
        return;
      }

      const existingElements = Array.from(
        document.getElementsByClassName('bb-selected')
      );
      existingElements.forEach((el) => el.classList.remove('bb-selected'));

      intendedTarget.classList.add('bb-selected');
      closestMjWrapper.classList.add('bb-selected');

      const classes = intendedTarget.classList;
      const bbUuid = Array.from(classes).filter(
        (item) => item.indexOf('bb-uuid-') > -1
      )[0];

      // Are we allowed to remove or duplicate?
      let locked = false;
      if (
        Array.from(classes).filter((c) => c.indexOf('bb-do-not-find') > -1)
          .length
      ) {
        locked = true;
      }

      EventBus.$emit('editor.click.element', bbUuid);

      // Show the toolbar for the mj-wrapper
      // We clean first
      Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
        el.remove()
      );

      const bodyRect = document.body.getBoundingClientRect();
      const elemRect = closestMjWrapper.getBoundingClientRect();
      const offsetTop = elemRect.top - bodyRect.top;
      const offsetLeft = elemRect.left - bodyRect.left;
      const tooltip = document.createElement('div');
      tooltip.classList.add('mjWrapper-toolbar');
      const mjToolbarIcon = (className, icon, size = 20) =>
        `<xpl-icon class="hydrated ${className}" icon="${icon}" size="${size}"></xpl-icon>`;
      if (!locked) {
        tooltip.innerHTML = [
          mjToolbarIcon('copy', 'copy'),
          mjToolbarIcon('move-up', 'chevron-up'),
          mjToolbarIcon('move-down', 'chevron-down'),
          mjToolbarIcon('bg-color', 'fill'),
          mjToolbarIcon('delete', 'trash'),
        ].join('');
      } else {
        tooltip.innerHTML = [
          mjToolbarIcon('move-up', 'chevron-up'),
          mjToolbarIcon('move-down', 'chevron-down'),
          mjToolbarIcon('bg-color', 'fill'),
        ].join('');
      }
      tooltip.style.top = `calc(${offsetTop}px - 2rem)`;
      tooltip.style.left = `${offsetLeft}px`;
      document.body.append(tooltip);
    },
    toggleSidebarTab(tab) {
      this.sidebar_tabs.build = false;
      this.sidebar_tabs.style = false;

      this.sidebar_tabs[tab] = true;
    },
    editMjmlHead(payload) {
      const headChildren = this.email.body.children[0].children;

      if (payload.type === 'fonts') {
        const font = {
          tagName: 'mj-font',
          attributes: {
            name: payload.name,
            href: payload.url,
          },
        };

        // Let's make sure we don't add it twice...
        const exists = headChildren.filter(
          (c) => c.tagName === 'mj-font' && c.attributes.name === payload.name
        ).length;
        if (!exists) {
          headChildren.push(font);
        }
      }

      this.refreshPreview();
    },
    findElement(tree, query) {
      if (!this.editingFooter) {
        this.confirmEditingFooter = false;
      }

      this.currentElement = null;
      this.currentSection = null;

      const bag = [];

      function findElementInner(t, q) {
        Object.keys(t).forEach((key) => {
          if (t[key] !== null && typeof t[key] === 'object') {
            if (
              Object.prototype.hasOwnProperty.call(t[key], 'attributes') &&
              Object.prototype.hasOwnProperty.call(
                t[key].attributes,
                'css-class'
              ) &&
              t[key].attributes['css-class'].indexOf(q) > -1
            ) {
              bag.push(t[key]);
            } else {
              findElementInner(t[key], q);
            }
          }
        });
      }

      findElementInner(tree, query);

      if (bag.length) {
        this.currentElement = bag[0];
      }
    },
    handleClickEvents(event) {
      const path =
        typeof event.composedPath === 'function'
          ? event.composedPath()
          : [event.target];
      const inToolbarPath = (cls) =>
        path.some((el) => el.classList && el.classList.contains(cls));

      if (inToolbarPath('delete')) {
        event.preventDefault();
        Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
          el.remove()
        );
        this.deleteElement();
      }

      if (inToolbarPath('move-up')) {
        event.preventDefault();
        Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
          el.remove()
        );
        this.moveElementUp();
      }

      if (inToolbarPath('move-down')) {
        event.preventDefault();
        Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
          el.remove()
        );
        this.moveElementDown();
      }

      if (inToolbarPath('copy')) {
        event.preventDefault();
        Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
          el.remove()
        );
        this.copyElement();
      }

      if (inToolbarPath('bg-color')) {
        event.preventDefault();
        Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
          el.remove()
        );
        this.changeBackgroundColor();
      }

      if (event.target && event.target.classList.contains('bb-footer')) {
        event.preventDefault();
        Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
          el.remove()
        );
        this.currentElement = null;
        this.currentSection = null;
        this.confirmEditingFooter = true;
      }

      // if (event.target && event.target.tagName === 'A') {
      //   event.preventDefault();
      // }

      return true;
    },
    deleteElement() {
      // eslint-disable-next-line
      if (
        !confirm(
          'Are you sure you want to delete this section? This is not reversible.'
        )
      ) {
        return;
      }

      const activeMjWrapper = document.getElementsByClassName(
        'mj-wrapper bb-selected'
      )[0];
      const activeMjWrapperUuid = Array.from(activeMjWrapper.classList).filter(
        (cl) => cl.indexOf('bb-uuid') > -1
      )[0];

      function deleteElementInner(t, q) {
        Object.keys(t).forEach((key) => {
          if (t[key] !== null && typeof t[key] === 'object') {
            if (
              Object.prototype.hasOwnProperty.call(t[key], 'attributes') &&
              Object.prototype.hasOwnProperty.call(
                t[key].attributes,
                'css-class'
              ) &&
              t[key].attributes['css-class'].indexOf(q) > -1
            ) {
              t.splice(key, 1);
            } else {
              deleteElementInner(t[key], q);
            }
          }
        });

        return t;
      }

      this.currentElement = null;
      this.email = {
        ...this.email,
        body: deleteElementInner(this.email.body, activeMjWrapperUuid),
      };

      // Clean toolbars
      Array.from(document.getElementsByClassName('mjWrapper-toolbar'), (el) =>
        el.remove()
      );

      this.refreshPreview();

      this.$message({ type: 'success', message: 'Section deleted' });
    },
    moveElementUp() {
      const mainWrapper = this.email.body.children[1].children[0];
      const activeMjWrapper = document.getElementsByClassName(
        'mj-wrapper bb-selected'
      )[0];
      const activeMjWrapperUuid = Array.from(activeMjWrapper.classList).filter(
        (cl) => cl.indexOf('bb-uuid') > -1
      )[0];

      // We only allow moving up in the footer if the element before has a bb-footer class
      // If not, we cancel the event
      // Works also if only element
      mainWrapper.children.forEach((child, index) => {
        if (child.attributes['css-class'].indexOf(activeMjWrapperUuid) > -1) {
          if (activeMjWrapper.classList.contains('bb-footer')) {
            // Footer element
            if (
              mainWrapper.children[index - 1] &&
              mainWrapper.children[index - 1].attributes['css-class'].indexOf(
                'bb-footer'
              ) > -1
            ) {
              // Move element up
              mainWrapper.children.splice(
                index - 1 < 0 ? 0 : index - 1,
                0,
                mainWrapper.children.splice(index, 1)[0]
              );

              this.refreshPreview();
            }
          } else {
            // Not in footer
            // Move element up
            mainWrapper.children.splice(
              index - 1 < 0 ? 0 : index - 1,
              0,
              mainWrapper.children.splice(index, 1)[0]
            );

            this.refreshPreview();
          }
        }
      });
    },
    moveElementDown() {
      const mainWrapper = this.email.body.children[1].children[0];
      const activeMjWrapper = document.getElementsByClassName(
        'mj-wrapper bb-selected'
      )[0];
      const activeMjWrapperUuid = Array.from(activeMjWrapper.classList).filter(
        (cl) => cl.indexOf('bb-uuid') > -1
      )[0];

      let moved;
      mainWrapper.children.forEach((child, index) => {
        if (child.attributes['css-class'].indexOf(activeMjWrapperUuid) > -1) {
          if (activeMjWrapper.classList.contains('bb-footer')) {
            // Move element down
            // We need to keep track of moving
            // because the moving direction is the same as array walk :)
            if (
              !moved &&
              mainWrapper.children[index + 1] &&
              mainWrapper.children[index + 1].attributes['css-class'].indexOf(
                'bb-footer'
              ) > -1
            ) {
              mainWrapper.children.splice(
                index + 1,
                0,
                mainWrapper.children.splice(index, 1)[0]
              );

              this.refreshPreview();
            }
          } else {
            // eslint-disable-next-line
            if (
              !moved &&
              mainWrapper.children[index + 1] &&
              mainWrapper.children[index + 1].attributes['css-class'].indexOf(
                'bb-footer'
              ) === -1
            ) {
              mainWrapper.children.splice(
                index + 1,
                0,
                mainWrapper.children.splice(index, 1)[0]
              );

              this.refreshPreview();
            }
          }

          moved = true;
        }
      });
    },
    copyElement() {
      const mainWrapper = this.email.body.children[1].children[0];
      const activeMjWrapper = document.getElementsByClassName(
        'mj-wrapper bb-selected'
      )[0];
      const activeMjWrapperUuid = Array.from(activeMjWrapper.classList).filter(
        (cl) => cl.indexOf('bb-uuid') > -1
      )[0];

      // Find the json object of element to be copied
      let objectToCopy;
      mainWrapper.children.forEach((child) => {
        if (child.attributes['css-class'].indexOf(activeMjWrapperUuid) > -1) {
          if (!objectToCopy) {
            objectToCopy = child;
          }
        }
      });

      this.insertElement(
        'after',
        activeMjWrapperUuid,
        seedUuids(JSON.stringify(objectToCopy))
      );

      this.$message({ type: 'success', message: 'Section copied!' });
    },
    changeBackgroundColor() {
      const mainWrapper = this.email.body.children[1].children[0];
      const activeMjWrapper = document.getElementsByClassName(
        'mj-wrapper bb-selected'
      )[0];
      const activeMjWrapperUuid = Array.from(activeMjWrapper.classList).filter(
        (cl) => cl.indexOf('bb-uuid') > -1
      )[0];

      let mjWrapperObject;
      mainWrapper.children.forEach((child) => {
        if (child.attributes['css-class'].indexOf(activeMjWrapperUuid) > -1) {
          if (!mjWrapperObject) {
            mjWrapperObject = child;
          }
        }
      });

      this.currentElement = mjWrapperObject;
    },
    changeContainerBackgroundColor: _.debounce(function customFunction(data) {
      const containerElement = this.email.body.children[1].children[0];
      containerElement.attributes['background-color'] = data.hex;

      this.refreshPreview();
      this.show_container_bg_color_picker = false;
    }, 300),
    insertElement(position, siblingUuid, element) {
      const mainWrapper = this.email.body.children[1].children[0];

      let inserted;
      mainWrapper.children.forEach((child, index) => {
        if (child.attributes['css-class'].indexOf(siblingUuid) > -1) {
          // Insert at found position of mj-wrapper, before or after depending on what user intends
          if (!inserted) {
            mainWrapper.children.splice(
              position === 'before' ? index : index + 1,
              0,
              element
            );
          }
          inserted = true;
        }
      });

      this.refreshPreview();
    },
    sanitizeMjImageHrefs(node) {
      if (!node || typeof node !== 'object') {
        return;
      }
      if (node.tagName === 'mj-image' && node.attributes) {
        const href = node.attributes.href;
        if (href == null) {
          delete node.attributes.href;
        } else {
          const s = String(href).trim();
          if (!s || s.toLowerCase() === 'null') {
            delete node.attributes.href;
          }
        }
      }
      if (Array.isArray(node.children)) {
        node.children.forEach((child) => this.sanitizeMjImageHrefs(child));
      }
    },
    async refreshPreview() {
      this.loading = true;
      if (this.email.body) {
        this.sanitizeMjImageHrefs(this.email.body);
        Object.keys(this.email.body).forEach((key) => {
          if (this.email.body[key] == null) {
            delete this.email.body[key];
          }
        });

        const payload = {
          payload: JSON.stringify(this.email.body),
        };

        try {
          const response = await api.getPreview(payload);
          this.email_preview = response.html;
        } catch (err) {
          this.$message({ type: 'error', message: err });
        }
        this.loading = false;
      }
    },
    initTinyMCE() {
      window.tinymce.init({
        menubar: false,
        toolbar:
          'fontsizeselect | bold italic underline removeformat | link | numlist bullist | forecolor',
        fontsize_formats: '8pt 10pt 12pt 14pt 18pt 24pt',
        target: this.$refs.body,
        browser_spellcheck: true,
        branding: false,
        theme: 'modern',
        skin_url: '/static/skins/lightgray',
        plugins: ['link', 'autoresize', 'textcolor', 'paste', 'lists'],
        autoresize_bottom_margin: 8,
        paste_as_text: true,
        statusbar: false,
        min_height: 1000,
        init_instance_callback: (editor) => {
          editor.on('KeyUp', () => {
            this.body = editor.getContent();
          });
          editor.on('Change', () => {
            this.body = editor.getContent();
          });

          this.body = this.email.body;
          editor.setContent(this.body);
        },
      });
    },
    fetchVerifiedEmails() {
      api
        .getVerifiedEmails()
        .then((response) => {
          this.verified_emails = response.emails;
          this.from_address = response.emails.filter(
            (e) => e.email === this.email.from_address
          )[0];
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    async closeEdit() {
      // Persist the details (including recipient-list removals) before saving
      // the body. saveBody(true) emits the close event that makes the parent
      // screen refetch and re-render; if the details save has not finished --
      // or failed -- the refetch can read stale recipient lists. Only proceed
      // once the details save has actually persisted. See XPL-1348.
      const detailsSaved = await this.saveDetails();
      if (!detailsSaved) {
        return;
      }
      this.saveBody(true);
    },
    closeEditAndQueue() {
      if (this.scheduledEmail && !this.saveValidator) {
        this.$message({
          type: 'error',
          message:
            'You cannot schedule an email that has no recipients or subject line.',
        });
        return;
      }

      this.saving = true;
      const payload = {
        pre_header: this.email.pre_header,
      };
      if (this.email.type === 'rich') {
        payload.body = this.body;
      } else {
        this.sanitizeMjImageHrefs(this.email.body);
        // Remove elements with 'bb-footer' from saving with body
        const body = JSON.parse(JSON.stringify(this.email.body));
        body.children[1].children[0].children =
          body.children[1].children[0].children.filter(
            (el) => el.attributes['css-class'].indexOf('bb-footer') === -1
          );

        payload.body = body;
      }

      api
        .putEmail(this.email.id, payload)
        .then((response) => {
          this.saving = false;
          this.email.updated_at = response.updated_at;

          // Save Details and mark as ready to send
          // Closing happens in next function
          this.saveDetails(null, true);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    closeFooterEdit() {
      this.saveFooter();
    },
    saveDetails(_, queue = false) {
      const payload = {
        scheduled: queue,
        subject: this.email.subject,
        pre_header: this.email.pre_header,
        from_name: this.email.from_name,
        from_address: this.from_address?.id,
        replyto_address: this.email.replyto_address,
        recipients_lists: this.email.recipients_lists.length
          ? this.email.recipients_lists
          : null,
        exclusions_lists: this.email.exclusions_lists.length
          ? this.email.exclusions_lists
          : null,
      };

      if (queue) {
        payload.scheduled = true;
      }

      const loading = this.$loading({
        lock: true,
        text: 'Loading',
        spinner: 'xpl-skeleton',
      });

      return api
        .putEmail(this.email.id, payload)
        .then((response) => {
          this.edit_details = false;
          this.email.from_address = response.payload.from_address;
          this.email.from_name = response.payload.from_name;

          if (queue) {
            EventBus.$emit('scheduled_item.email.edit.close');
            EventBus.$emit('campaign_item.edit_status.false');
          }
          return true;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          return false;
        })
        .finally(() => {
          loading.close();
        });
    },
    saveBody(close = false) {
      this.saving = true;
      const payload = {};
      if (this.email.type === 'rich') {
        payload.body = this.body;
      } else {
        this.sanitizeMjImageHrefs(this.email.body);
        // Remove elements with 'bb-footer' from saving with body
        const body = JSON.parse(JSON.stringify(this.email.body));
        body.children[1].children[0].children =
          body.children[1].children[0].children.filter(
            (el) => el.attributes['css-class'].indexOf('bb-footer') === -1
          );

        payload.body = body;
      }

      api
        .putEmail(this.email.id, payload)
        .then((response) => {
          this.saving = false;
          this.email.updated_at = response.updated_at;

          if (close) {
            this.$message({ type: 'success', message: response.message });
            EventBus.$emit('scheduled_item.email.edit.close');
            EventBus.$emit('campaign_item.edit_status.false');
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveFooter(closeEditFooter = true) {
      // We are actually sending a stringified JSON

      this.sanitizeMjImageHrefs(this.email.body);
      // Let's copy the bag of data to a new const
      const emailBodyChildren = JSON.parse(JSON.stringify(this.email.body));
      const payload = {
        footer: emailBodyChildren.children[1].children[0].children.filter(
          (el) => el.attributes['css-class'].indexOf('bb-footer') > -1
        ),
      };

      api
        .saveFooter(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          if (closeEditFooter) {
            this.editingFooter = false;
            this.confirmEditingFooter = false;
            this.currentElement = null;
            this.currentSection = null;
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    copyPersonalization(personalization, fallback = 'Fallback') {
      this.$copyText(`[%${personalization} | ${fallback}%]`).then(
        () => {
          this.$message({ type: 'success', message: 'Copied!' });
        },
        () => {
          this.$message({
            type: 'error',
            message: 'Something wrong happened while trying to copy...',
          });
        }
      );
    },
    customLabel({ name, subscribed }) {
      if (subscribed !== undefined) {
        return `${name} (${this.$filters.prettyNumber(subscribed)})`;
      }

      return `${name}`;
    },

    async fetchGroupContactListIds(groupId) {
      if (this.groupContactListCache.has(groupId)) {
        return this.groupContactListCache.get(groupId);
      }

      try {
        const res = await api.getContactLists(0, groupId, '', '', '', true);
        const ids = (res.contact_lists || []).map((list) => list.id);
        this.groupContactListCache.set(groupId, ids);
        return ids;
      } catch {
        this.$message({
          type: 'error',
          message:
            'Could not load contact lists for this group. Segment count may be incomplete.',
        });
        return [];
      }
    },

    async calculateSegmentCounts(recipientsLists = []) {
      if (recipientsLists.length === 0) {
        this.totalSegmentCount = 0;
        return;
      }

      this.segmentCountLoading = true;

      try {
        const segmentIdPromises = recipientsLists.map((item) =>
          item.type === 'group'
            ? this.fetchGroupContactListIds(item.id)
            : Promise.resolve([item.id])
        );

        const segmentIdArrays = await Promise.all(segmentIdPromises);
        const uniqueSegmentIds = [
          ...new Set(segmentIdArrays.flat().filter(Boolean)),
        ];

        if (uniqueSegmentIds.length > 0) {
          const response =
            await api.getListForEmailsSubscribedCount(uniqueSegmentIds);
          this.totalSegmentCount = response.total_count || 0;
        } else {
          this.totalSegmentCount = 0;
        }
      } catch {
        this.$message({
          type: 'error',
          message: 'Error calculating segment counts',
        });
        this.totalSegmentCount = 0;
      } finally {
        this.segmentCountLoading = false;
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.vc-sketch {
  position: absolute;
  z-index: 100;
}

.email-preview {
  font-family: initial !important;
  font-size: initial !important;
  font-weight: initial !important;
  color: initial !important;
}

.container {
  padding-right: 0;
  padding-left: 0;
  max-width: none;
}

.container .sidebar {
  min-width: 26rem;
  max-width: 26rem;
  width: 26rem;
  background-color: #fff;
  position: fixed;
  z-index: 1;
  right: 0;
  top: 0;
  height: calc(100vh - 3rem);
  overflow-y: scroll;
  margin-top: 3rem;
  border-left: 1px solid #d9e7f0;
  &.growth-hub-active {
    margin-top: 60px;
  }
}

.container .sidebar.rich {
  padding: 2rem;
}

.container .content {
  padding-top: 2rem;
  padding-left: 2rem;
  padding-right: calc(26rem + 2rem);
  /*overflow-y: scroll;*/
  height: calc(100vh - 3rem);
}

.personalizations {
  margin-top: 0.875rem;
}

.personalization {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
  color: rgb(29, 54, 75);
  line-height: 1.25rem;
  margin-top: 1rem;
}

.personalizations .personalization:first-child {
  margin-top: 0;
}

.personalization a {
  color: rgb(46, 68, 87);
  text-decoration: underline;
}

.personalization a:hover {
  text-decoration: none;
}

.email-body {
  border: none;
}

.email-body .card-body {
  padding: 0;
  min-height: 16rem;
  margin: 0;
}

.card-header-secondary a {
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1rem;
  color: rgb(29, 54, 75);
  text-decoration: none;
  margin-right: 0.75rem;
}

small.updated {
  color: #8b9bac;
  margin-left: 1rem;
}

.bb-card .bb-row {
  line-height: 1.25rem;
  color: rgb(29, 54, 75);
  margin-top: 1rem;
  font-size: 0.875rem;
}

.bb-card .bb-row:first-child {
  margin-top: 0;
}

.bb-card .label {
  font-weight: 700;
}

.building-blocks {
  padding-top: 1rem;
  padding-left: 1rem;
  padding-right: 1rem;
  height: calc(100vh - 4rem);
  overflow: hidden;
  overflow-y: scroll;
}

.building-blocks .block {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  border-radius: 6px;
  background-color: rgb(255, 255, 255);
  // box-shadow: 0 1px 1px 0 rgba(205, 215, 226, 0.35);
  border: solid 1px rgb(205, 215, 226);
  padding: 1rem;
  margin-bottom: 0.5rem;
}

.building-blocks .block :deep(xpl-icon[icon='chevron-right']) {
  margin-left: auto;
  color: #617080;
}

.building-blocks .block:last-child {
  margin-bottom: 0;
}

.building-blocks a.block {
  font-size: 0.875rem;
  font-weight: 700;
  color: rgb(29, 54, 75);
  text-decoration: none;
  transition: all 150ms ease-in-out;
}

a.block:hover {
  text-decoration: none;
  background-color: var(--xpl-color-background-lm);
  // box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.15);
  border: solid 1px var(--xpl-color-secondary-lm);
}

.building-blocks .block img {
  margin-right: 1rem;
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  flex-grow: 0;
}

.container-bg-edit {
  cursor: pointer;
  display: inline-flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 0.75rem;
  line-height: 1rem;
  color: rgb(46, 68, 87);
}

.container-bg-edit .button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 6px;
  background-color: rgb(205, 215, 226);
  margin-right: 0.5rem;
}

div.small.text-muted {
  margin-top: 0.25rem;
}

.email-details-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 1rem;
}

.rich-email-card {
  margin: 4rem 0;
  .title-text {
    margin-bottom: 1rem;
  }
}

.full-email-preview {
  margin: 4rem 0;
}

.option__title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 350px;
  display: inline-block;
}
.custom-alert--warning {
  margin-top: 0.5rem;
}

.segment-count-badge {
  margin-top: 0.5rem;
  display: block;
}
</style>
