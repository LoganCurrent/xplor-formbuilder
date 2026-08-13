<template>
  <div class="container-fluid details-container" v-if="contact">
    <div class="sidebar xpl-secondary-nav details-sidebar">
      <xpl-button
        variant="subtle"
        size="default"
        state="neutral"
        @click="navigateToContacts"
        class="contacts-btn"
      >
        <ApolloIcon icon="chevron-left" :size="32" />
        All Contacts
      </xpl-button>

      <div class="card contact-card">
        <div class="card-body">
          <h6 v-if="!contact.hide_email">{{ contact.email }}</h6>
          <h6 v-if="contact.hide_email && contact.first_name">
            {{ contact.first_name }} {{ contact.last_name }}
          </h6>
          <h6 v-if="contact.hide_email && !contact.first_name">
            No Email Found
          </h6>
          <div class="dropdown">
            <button
              :class="{
                'xpl-button xpl-button--secondary': true,
                active: optionsDropdown,
                'xpl-button--sm mt-2': true,
              }"
              @click.stop="optionsDropdown = !optionsDropdown"
              v-click-away.stop="away"
            >
              Options
            </button>
            <div :class="['dropdown-menu', optionsDropdown ? 'show' : '']">
              <a
                class="dropdown-item"
                href="#"
                @click.stop="optinEmail"
                v-loading="loading_optin"
                v-if="showCommunicationEmailBtn"
                >Send Communication Preferences Email</a
              >
              <a
                class="dropdown-item"
                href="#"
                v-if="!contact.unsubscribed_at"
                @click.stop="unsubscribeContact"
                >Unsubscribe from Email</a
              >
              <a
                class="dropdown-item"
                href="#"
                v-if="!contact.unsubscribed_sms_at"
                @click.stop="unsubscribeContactSMS"
                >Unsubscribe from SMS</a
              >
              <a
                class="dropdown-item"
                v-if="contact.unsubscribed_at"
                href="#"
                @click.stop="subscribeContact"
                >Subscribe to Email</a
              >
              <a
                class="dropdown-item"
                v-if="showSubscribeSMS"
                href="#"
                @click.stop="subscribeContactSMS"
                >Subscribe to SMS</a
              >
              <a
                class="dropdown-item"
                href="#"
                @click.prevent="validatePhone"
                v-if="contact.mobile_phone"
                >Validate Phone Number</a
              >
              <a
                class="dropdown-item"
                href="#"
                @click="switchTab('settings_tab')"
                v-if="
                  $store.getters.contextAccount.active_vendors.indexOf(
                    'pike13'
                  ) > -1
                "
                >Settings</a
              >
              <a
                href="#"
                class="dropdown-item text-danger"
                @click.stop="deleteContact"
                >{{ contactActionLabel }}</a
              >
            </div>
          </div>
        </div>
      </div>
      <xpl-divider tier="3"></xpl-divider>
      <div class="card contact-card">
        <div class="card-header card-header-merged card-header-white">
          Contact Details
          <a href="#" @click.prevent="toggleState" v-if="state === 'view'"
            >Edit</a
          >
          <button
            type="button"
            class="xpl-button xpl-button--primary"
            @click.prevent="toggleState"
            v-if="state === 'edit'"
          >
            Save
          </button>
        </div>
        <div class="card-body">
          <div class="contact-detail">
            <div class="label">First Name</div>
            <div v-if="state === 'view'">
              <div class="data" v-if="contact.first_name">
                {{ contact.first_name }}
              </div>
              <div class="data" v-if="!contact.first_name">&mdash;</div>
            </div>
            <div v-else>
              <input
                type="text"
                name="first_name"
                v-model="contact.first_name"
                class="form-control"
              />
            </div>
          </div>
          <div class="contact-detail">
            <div class="label">Last Name</div>
            <div v-if="state === 'view'">
              <div class="data" v-if="contact.last_name">
                {{ contact.last_name }}
              </div>
              <div class="data" v-if="!contact.last_name">&mdash;</div>
            </div>
            <div v-else>
              <input
                type="text"
                name="last_name"
                v-model="contact.last_name"
                class="form-control"
              />
            </div>
          </div>
          <div class="contact-detail">
            <div class="label">Subscriptions</div>
            <div class="subscriptions">
              <div class="sub-status">
                <ApolloIcon
                  v-if="!contact.unsubscribed_at"
                  icon="circle-check-1"
                  :size="16"
                  class="check-icon"
                />
                <ApolloIcon
                  v-else
                  icon="circle-xmark"
                  :size="16"
                  class="cancel-icon"
                />
                <span>Email</span>
              </div>
              <div class="sub-status">
                <ApolloIcon
                  v-if="!contact.unsubscribed_sms_at"
                  icon="circle-check-1"
                  :size="16"
                  class="check-icon"
                />
                <ApolloIcon
                  v-else
                  icon="circle-xmark"
                  :size="16"
                  class="cancel-icon"
                />
                <span>SMS</span>
              </div>
            </div>
          </div>
          <div v-if="expand_details">
            <div class="contact-detail">
              <div class="label">Associated Segments</div>
              <div class="data pills" v-if="contact.contact_lists.length">
                <span
                  class="pill pill-default"
                  v-for="list in contact.contact_lists"
                  :key="list.name"
                  >{{ list.name }}</span
                >
              </div>
              <div class="data" v-if="!contact.contact_lists.length">-</div>
            </div>
            <div class="contact-detail">
              <div class="label">Phone Number</div>
              <div v-if="state === 'view'" v-loading="loading_phone">
                <div class="data phone-data" v-if="contact.mobile_phone">
                  {{ contact.brandbot_phone || contact.mobile_phone }}
                  <ApolloBadge :variant="enhancedPhoneStatus.variant">{{
                    enhancedPhoneStatus.text
                  }}</ApolloBadge>
                </div>
                <div class="data phone-data" v-if="!contact.mobile_phone">
                  <ApolloBadge variant="inactive"
                    >No phone provided</ApolloBadge
                  >
                </div>
              </div>
              <div v-else>
                <input
                  type="text"
                  name="mobile_phone"
                  v-model="contact.mobile_phone"
                  class="form-control"
                />
              </div>
            </div>
            <div class="contact-detail">
              <div class="label">Contact Created On</div>
              <div class="data" v-if="contact.created_at">
                {{ $filters.humanDate(contact.created_at) }}
              </div>
              <div class="data" v-if="!contact.created_at">-</div>
            </div>
            <div class="contact-detail">
              <div class="label">Birthdate</div>
              <div v-if="state === 'view'">
                <div class="data" v-if="contact.birthdate">
                  {{ humanBirthdate(contact.birthdate) }}
                </div>
                <div class="data" v-if="!contact.birthdate">-</div>
              </div>
              <div v-else>
                <!-- put dropdown here please -->
              </div>
            </div>
            <div class="contact-detail">
              <div class="label">Gender</div>
              <div v-if="state === 'view'">
                <div
                  class="data text-capitalize"
                  v-if="contact.gender && contact.gender.value"
                >
                  {{
                    contact.gender.value === 'other'
                      ? 'Non-Binary'
                      : contact.gender.value
                  }}
                </div>
                <div
                  class="data"
                  v-if="!contact.gender || !contact.gender.value"
                >
                  -
                </div>
              </div>
              <div v-else>
                <ApolloSelect
                  v-model="contact.gender"
                  :choices="genderChoices"
                  value-key="value"
                />
              </div>
            </div>
            <div class="contact-detail" v-if="contact.address_1">
              <div class="label">Address</div>
              <div class="data">{{ contact.address_1 }}</div>
            </div>
            <div class="contact-detail" v-if="contact.city">
              <div class="label">City</div>
              <div class="data">{{ contact.city }}</div>
            </div>
            <div class="contact-detail" v-if="contact.zipcode">
              <div class="label">Zipcode / Postal Code</div>
              <div class="data">{{ contact.zipcode }}</div>
            </div>
            <div class="contact-detail" v-if="contact.country">
              <div class="label">Country</div>
              <div class="data">{{ contact.country }}</div>
            </div>
          </div>
          <xpl-button
            v-if="expand_details"
            @click.prevent="expand_details = false"
            variant="secondary"
            size="sm"
            state="neutral"
            icon="trailing"
          >
            Hide contact details
            <ApolloIcon icon="chevron-up" :size="20" />
          </xpl-button>
          <xpl-button
            v-if="!expand_details"
            @click.prevent="expand_details = true"
            variant="secondary"
            size="sm"
            state="neutral"
            icon="trailing"
          >
            Show contact details
            <ApolloIcon icon="chevron-down" :size="20" />
          </xpl-button>
        </div>
      </div>
      <xpl-divider tier="3"></xpl-divider>
      <div class="card contact-card">
        <div class="card-header card-header-merged card-header-white">
          Tags
          <a href="/account/tags" target="_blank">Manage tags</a>
        </div>
        <div class="card-body">
          <ApolloFilterableSelect
            v-model="new_tag"
            :choices="tagChoices"
            placeholder="Search tags"
            value-key="id"
            creatable
            create-label="Create tag"
            @create="createTag"
            @input="onTagInput"
          />
          <div class="data pills mt-3" v-if="manualTags(contact.tags).length">
            <span
              class="pill pill-secondary"
              v-for="tag in manualTags(contact.tags)"
              :key="tag.id"
            >
              {{ tag.name }}
              <ApolloIcon icon="xmark" @click.stop="removeTag(tag)" />
            </span>
          </div>
        </div>
      </div>
      <xpl-divider v-if="contact.guardian" tier="3"></xpl-divider>
      <div class="card contact-card" v-if="contact.guardian">
        <div class="card-header card-header-merged card-header-white">
          Guardians
        </div>
        <div class="card-body" style="padding-top: 0">
          <div
            class="data"
            style="margin-bottom: 0"
            v-if="contact.guardian.first_name"
          >
            {{ contact.guardian.first_name }} {{ contact.guardian.last_name }}
          </div>
          <a :href="'/contacts/' + contact.guardian.uuid" target="_blank">{{
            contact.guardian.email
          }}</a>
        </div>
      </div>
      <xpl-divider
        v-if="
          contact.parent_contacts !== null || contact.child_contacts !== null
        "
        tier="3"
      ></xpl-divider>
      <div
        class="card contact-card"
        v-if="
          contact.parent_contacts !== null || contact.child_contacts !== null
        "
      >
        <div class="card-header card-header-merged card-header-white">
          {{
            contact.parent_contacts !== null
              ? contact.parent_contacts_label
              : contact.child_contacts_label
          }}
        </div>
        <div class="card-body" style="padding-top: 0">
          <div
            style="margin-bottom: 12px"
            v-for="parent in contact.parent_contacts"
            :key="parent.id"
          >
            <div class="data" style="margin-bottom: 0" v-if="parent.first_name">
              {{ parent.first_name }} {{ parent.last_name }}
            </div>
            <a :href="'/contacts/' + parent.uuid" target="_blank">{{
              parent.email
            }}</a>
          </div>
          <div
            style="margin-bottom: 12px"
            v-for="child in contact.child_contacts"
            :key="child.id"
          >
            <div class="data" style="margin-bottom: 0" v-if="child.first_name">
              {{ child.first_name }} {{ child.last_name }}
            </div>
            <a :href="'/contacts/' + child.uuid" target="_blank">{{
              child.email
            }}</a>
          </div>
        </div>
      </div>
      <xpl-divider
        v-if="contact.custom_fields && contact.custom_fields.length"
        tier="3"
      ></xpl-divider>
      <div
        class="card contact-card"
        v-if="contact.custom_fields && contact.custom_fields.length"
      >
        <div class="card-header card-header-merged card-header-white">
          Custom Fields
        </div>
        <div class="card-body">
          <div
            class="contact-detail"
            v-for="field in contact.custom_fields"
            :key="field.id"
          >
            <div class="label">{{ field.name }}</div>
            <div class="data">
              {{ field.value }}
            </div>
          </div>
        </div>
      </div>
      <xpl-divider
        v-if="contact.mindbody_client_ids && contact.mindbody_client_ids.length"
        tier="3"
      ></xpl-divider>
      <div
        class="card contact-card"
        v-if="contact.mindbody_client_ids && contact.mindbody_client_ids.length"
      >
        <div class="card-header card-header-merged card-header-white">
          MINDBODY Details
        </div>
        <div class="card-body">
          <div class="contact-detail">
            <div class="label">Joined at Date</div>
            <div class="data" v-if="contact.joined_at">
              {{ $filters.humanDate(contact.joined_at, false) }}
            </div>
            <div class="data" v-if="!contact.joined_at">-</div>
          </div>
          <div class="contact-detail">
            <div class="label">All Time Visits</div>
            <div class="data" v-if="contact.visits_all">
              {{ contact.visits_all }}
            </div>
            <div class="data" v-if="!contact.visits_all">-</div>
          </div>
          <div class="contact-detail">
            <div class="label">Last Visit Date</div>
            <div
              class="data"
              v-if="
                contact.last_visit_at && contact.last_visit_at !== '1969-01-01'
              "
            >
              {{ $filters.humanDate(contact.last_visit_at, false) }}
            </div>
            <div
              class="data"
              v-if="
                !contact.last_visit_at || contact.last_visit_at === '1969-01-01'
              "
            >
              -
            </div>
          </div>
          <div class="contact-detail">
            <div class="label">Associated Index Values</div>
            <div class="data pills" v-if="indexTags(contact.tags).length">
              <span
                class="pill pill-secondary"
                v-for="tag in indexTags(contact.tags)"
                :key="tag.id"
              >
                {{ tag.name }} - {{ tag.value }}
              </span>
            </div>
            <div class="data" v-if="!indexTags(contact.tags).length">-</div>
          </div>
          <div class="powered">
            <img
              src="https://assets.brandbot.com/public/partners/MB-powered-by.svg"
              class="img-fluid"
              alt="Powered by MINDBODY"
            />
          </div>
        </div>
      </div>
      <xpl-divider
        v-if="contact.mindbody_client_ids && contact.mindbody_client_ids.length"
        tier="3"
      ></xpl-divider>
      <div
        class="card mindbody"
        v-if="contact.mindbody_client_ids && contact.mindbody_client_ids.length"
      >
        <div class="card-header card-header-merged card-header-white">
          Subscription Sync with MINDBODY
        </div>
        <div class="card-body">
          <div
            class="contact-detail"
            v-if="
              contact.source === 'mindbody' &&
              contact.unsubscribed_reason !== 'brandbot'
            "
          >
            <div>
              <ApolloIcon icon="arrow-rotate-anticlockwise-1" />
            </div>
            <div>
              <div class="title">
                Email Subscription preferences actively synced with MINDBODY
              </div>
              <div class="label">
                Last updated {{ $filters.humanDateTime(contact.updated_at) }}.
              </div>
            </div>
          </div>
          <div
            class="contact-detail"
            v-if="
              contact.source === 'brandbot' ||
              contact.unsubscribed_reason === 'brandbot'
            "
          >
            <div>
              <ApolloIcon icon="refresh-clockwise-slash" />
            </div>
            <div>
              <div class="title">
                Email Subscription preferences not synced with MINDBODY
              </div>
              <div class="label">
                Last updated {{ $filters.humanDateTime(contact.updated_at) }}.
              </div>
              <div class="label">
                This contact's subscription preferences were changed through
                {{ $store.getters.brandName }} and therefore we stopped looking
                at MINDBODY's preferences.
              </div>
            </div>
          </div>
          <div
            class="contact-detail"
            v-if="
              false &&
              contact.source === 'mindbody' &&
              contact.unsubscribed_reason !== 'brandbot'
            "
          >
            <div>
              <ApolloIcon icon="arrow-rotate-anticlockwise-1" />
            </div>
            <div>
              <div class="title">
                SMS Subscription preferences actively synced with MINDBODY
              </div>
              <div class="label">
                Last updated {{ $filters.humanDateTime(contact.updated_at) }}.
              </div>
            </div>
          </div>
          <div
            class="contact-detail"
            v-if="
              (false && contact.source === 'brandbot') ||
              contact.unsubscribed_reason === 'brandbot'
            "
          >
            <div>
              <ApolloIcon icon="refresh-clockwise-slash" />
            </div>
            <div>
              <div class="title">
                SMS Subscription preferences not synced with MINDBODY
              </div>
              <div class="label">
                Last updated {{ $filters.humanDateTime(contact.updated_at) }}.
              </div>
              <div class="label">
                This contact's subscription preferences were changed through
                {{ $store.getters.brandName }} and therefore we stopped looking
                at MINDBODY's preferences.
              </div>
            </div>
          </div>
          <div
            class="contact-detail"
            v-if="contact.mindbody_client_ids.length > 1"
          >
            <div>
              <ApolloIcon icon="triangle-warning" />
            </div>
            <div>
              <div class="title">
                Multiple contact IDs were found for this email address
              </div>
              <div class="label">
                The following contact IDs were found with this email address
                which may cause problems with profile data being synced
                properly:
              </div>
              <div
                class="label"
                v-for="client_id in contact.mindbody_client_ids"
                :key="client_id.id"
              >
                {{ client_id }}
              </div>
            </div>
          </div>
          <div class="contact-detail" v-if="contact.mindbody_client_ids.length">
            <a
              :href="
                'https://clients.mindbodyonline.com/asp/adm/adm_clt_ph.asp?fcltid=' +
                contact.mindbody_client_ids[0]
              "
              class="xpl-button xpl-button--secondary"
              target="_blank"
              >Go to MINDBODY Profile</a
            >
          </div>
        </div>
      </div>
    </div>

    <div class="timeline contact-timeline">
      <div
        class="header"
        :class="[
          $store.getters.featureFlags
            .hideContactProfileActionsBehindCreateButton
            ? 'create-button-spacing'
            : null,
        ]"
      >
        <div class="tab-buttons">
          <button
            v-for="tab in visibleTabs"
            :key="tab.id"
            @click="switchTab(tab.id)"
            :class="['tab-button', { active: activeTab === tab.id }]"
          >
            {{ tab.name }}
          </button>
        </div>
        <div class="container-create">
          <button
            v-if="
              $store.getters.featureFlags
                .hideContactProfileActionsBehindCreateButton
            "
            @click="showMenu = !showMenu"
            ref="createDropdownMenu"
            class="xpl-button create-button"
          >
            <div>
              <ApolloIcon icon="plus" />
            </div>
            Create
          </button>
          <div
            v-if="
              !$store.getters.featureFlags
                .hideContactProfileActionsBehindCreateButton || showMenu
            "
            class="actions"
            :class="[
              $store.getters.featureFlags
                .hideContactProfileActionsBehindCreateButton
                ? 'dropdown-menu'
                : '',
            ]"
          >
            <button
              v-if="
                $store.getters.featureFlags
                  .disableEmailOptionForUnsubscribedContacts
              "
              data-testid="email-button"
              :class="[
                $store.getters.featureFlags
                  .hideContactProfileActionsBehindCreateButton
                  ? 'dropdown-item'
                  : `xpl-button xpl-button--secondary ${
                      send_email ? 'active' : ''
                    }`,
              ]"
              :disabled="contact.unsubscribed_at"
              @click="send_email = !send_email"
            >
              {{ `Email ${contact.unsubscribed_at ? '(Unsubscribed)' : ''}` }}
            </button>

            <button
              v-else
              :class="[
                $store.getters.featureFlags
                  .hideContactProfileActionsBehindCreateButton
                  ? 'dropdown-item'
                  : `xpl-button xpl-button--secondary ${
                      send_email ? 'active' : ''
                    }`,
              ]"
              @click="send_email = !send_email"
            >
              Email
            </button>
            <button
              :class="[
                $store.getters.featureFlags
                  .hideContactProfileActionsBehindCreateButton
                  ? 'dropdown-item'
                  : `xpl-button xpl-button--secondary ${
                      add_note ? 'active' : ''
                    }`,
              ]"
              @click="add_note = !add_note"
            >
              Note
            </button>
            <button
              :class="[
                $store.getters.featureFlags
                  .hideContactProfileActionsBehindCreateButton
                  ? 'dropdown-item'
                  : `xpl-button xpl-button--secondary ${
                      show_tasks_sidebar ? 'active' : ''
                    }`,
              ]"
              @click="
                associatedContact = contact;
                show_tasks_sidebar = !show_tasks_sidebar;
              "
            >
              Task
            </button>
            <button
              :class="[
                $store.getters.featureFlags
                  .hideContactProfileActionsBehindCreateButton
                  ? 'dropdown-item'
                  : `xpl-button xpl-button--secondary ${
                      show_calls_sidebar ? 'active' : ''
                    }`,
              ]"
              @click="
                associatedContact = contact;
                show_calls_sidebar = !show_calls_sidebar;
              "
            >
              Call Reminder
            </button>
            <button
              :class="[
                $store.getters.featureFlags
                  .hideContactProfileActionsBehindCreateButton
                  ? 'dropdown-item'
                  : `xpl-button xpl-button--secondary`,
              ]"
              @click="show_debug = !show_debug"
              v-if="$store.getters.isBrandBotAdmin"
            >
              {{ show_debug ? 'Hide' : 'Show' }} Data
            </button>
          </div>
        </div>
      </div>
      <SendEmail :to="contact.email" :to_id="contact.id" v-if="send_email" />
      <div style="padding: 1.5rem" v-if="settings_tab">
        <ContactSettings
          :contactId="contact.id"
          :childBehavior="contact.child_behavior"
        />
      </div>
      <div style="padding: 1.5rem" v-if="funnel_tab">
        <AddToFunnel :contactId="contact.id" />
      </div>
      <div v-loading="loadingEvents" class="timeline-days" v-if="timeline_tab">
        <span class="section-title">Timeline</span>
        <TimelineFilters
          v-if="$store.getters.currentUserActiveVendor === 'marianatek'"
          :selectedFilters="selectedFilters"
          :hasEvents="Object.keys(timelineEvents).length"
          :clearFilters="clearFilters"
          :toggleFilter="toggleFilter"
        />
        <div class="timeline-day" style="margin-top: 2rem">
          <template v-for="item in contact.scheduled">
            <div
              class="card"
              v-if="item.metadata.status === 'scheduled'"
              :key="item.id"
            >
              <div class="card-body">
                <div class="item-header">
                  <img
                    src="https://assets.brandbot.com/public/icons/timeline/waiting-on.svg"
                  />
                  <div>
                    Scheduled <strong>{{ item.campaign_item_name }}</strong>
                    <div class="small text-muted">
                      {{
                        $filters.humanDate(item.metadata.scheduled_at, false)
                      }}
                      &middot; {{ item.campaign_name }}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>
        <div class="no-timeline" v-if="!Object.keys(timelineEvents).length">
          <img
            src="https://assets.brandbot.com/public/empty-states/contact-timeline.svg"
          />
          <div v-if="selectedFilters.length">
            No logged activity for applied filters.
          </div>
          <div v-else>This contact doesn't have any logged activity.</div>
        </div>

        <div
          class="timeline-day"
          v-for="(events, day) in timelineEvents"
          :key="events.__id"
        >
          <div v-if="events.length > 0" class="day">
            {{ $filters.humanDate(day, false) }}
          </div>
          <div
            :class="[
              'card',
              item.type === 'campaign' && item.metadata.status === 'created'
                ? 'hoverable'
                : '',
            ]"
            v-for="(item, index) in events"
            :key="`${item.name}-${index}`"
          >
            <div class="card-body" v-if="item.vendor === 'marianatek'">
              <div class="item-header" v-if="item.type === 'reservation'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/signed-in.svg"
                  v-if="item.status === 'check in'"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/reserved.svg"
                  v-if="item.status === 'pending'"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/late-cancel-absent.svg"
                  v-if="
                    item.status === 'class cancelled' ||
                    item.status === 'graced cancel' ||
                    item.status === 'graced no show' ||
                    item.status === 'penalty cancel' ||
                    item.status === 'penalty no show' ||
                    item.status === 'removed' ||
                    item.status === 'standard cancel'
                  "
                />
                <div>
                  Marked {{ item.status }} for <strong>{{ item.name }}</strong
                  >.
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'order'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/purchase.svg"
                />
                <div>Purchased {{ item.title }}.</div>
              </div>
              <div
                class="item-header"
                v-if="item.type === 'credit_transaction'"
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/purchase.svg"
                />
                <div>
                  Used a Credit <strong>{{ item.name }}</strong>
                </div>
              </div>
              <div
                class="item-header"
                v-if="item.type === 'membership_instance'"
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/joined-membership.svg"
                />
                <div>
                  Started the Membership <strong>{{ item.name }}</strong>
                </div>
              </div>
            </div>
            <div class="card-body" v-if="item.vendor === 'pike13'">
              <div class="item-header" v-if="item.type === 'visit'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/signed-in.svg"
                  v-if="item.state === 'completed'"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/reserved.svg"
                  v-if="
                    item.state === 'registered' ||
                    item.state === 'waiting' ||
                    item.state === 'reserved'
                  "
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/late-cancel-absent.svg"
                  v-if="
                    item.state === 'late_canceled' ||
                    item.state === 'expired' ||
                    item.state === 'removed' ||
                    item.state === 'noshowed'
                  "
                />
                <div>
                  Marked {{ pikeState(item.state) }} for
                  <strong>{{ item.service_name }}</strong
                  ><span v-if="item.instructor_names"
                    >&nbsp;with {{ item.instructor_names }}.</span
                  ><span v-if="!item.instructor_names">.</span>
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'purchase'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/purchase.svg"
                />
                <div>
                  Purchased product <strong>{{ item.product_name }}</strong
                  >.
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'plan'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/joined-membership.svg"
                />
                <div>
                  Started plan <strong>{{ item.plan_name }}</strong
                  >.
                </div>
              </div>
              <div class="item-arrow" @click="toggleDrawer(item)">
                <ApolloIcon
                  :icon="item.drawer ? 'chevron-up' : 'chevron-down'"
                />
              </div>
            </div>
            <div
              class="card-body"
              v-if="
                !item.hasOwnProperty('vendor') ||
                (item.vendor !== 'pike13' && item.vendor !== 'marianatek')
              "
            >
              <div class="item-header" v-if="item.type === 'form'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/entered-form.svg"
                />
                <div>
                  Joined through the Sign Up Form
                  <strong>{{ item.form_name }}</strong
                  >.
                  <div class="small text-muted">
                    {{ $filters.humanDateTime(item.created_at) }}
                  </div>
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'note'">
                <div>
                  <ApolloIcon icon="clipboard" />
                </div>
                <div style="width: 100%">
                  <div
                    style="
                      width: 100%;
                      display: flex;
                      justify-content: space-between;
                      align-items: flex-start;
                    "
                  >
                    <div>
                      {{
                        item.note_creator_first_name
                          ? item.note_creator_first_name
                          : item.note_creator_email
                      }}
                      created a note
                      <div
                        data-testid="note-created-at"
                        class="small text-muted"
                      >
                        Created on
                        {{ $filters.humanDateTime(item.created_at, false) }}
                        <!-- converted on backend -->
                      </div>
                    </div>
                    <a
                      href="#"
                      class="text-muted"
                      v-if="!item.edit"
                      @click.stop="toggleEditNote(item)"
                      >Edit</a
                    >
                  </div>
                  <div style="margin-top: 1rem" v-if="!item.edit">
                    {{ item.note }}
                  </div>
                  <form
                    style="margin-top: 1rem"
                    @submit.prevent
                    v-if="item.edit"
                  >
                    <div class="form-group">
                      <textarea
                        class="form-control"
                        v-model="item.note"
                      ></textarea>
                    </div>
                    <div class="form-group">
                      <button
                        type="button"
                        class="xpl-button xpl-button--primary"
                        @click.stop="editNote(item)"
                      >
                        Save
                      </button>
                      <a
                        href="#"
                        class="text-danger"
                        @click.stop="deleteNote(item)"
                        style="margin-left: 0.5rem"
                        >Delete</a
                      >
                    </div>
                  </form>
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'email'">
                <ApolloIcon icon="envelope" />
                <div>
                  <span v-if="item.sent_auto_emails_name">{{
                    item.sent_auto_emails_name
                  }}</span>
                  <span v-if="item.scheduled_email_name">{{
                    item.scheduled_email_name
                  }}</span>
                  <div
                    class="small text-muted"
                    v-if="item.scheduled_email_name"
                  >
                    Scheduled Email
                  </div>
                  <div
                    class="small text-muted"
                    v-if="item.sent_auto_emails_name"
                  >
                    Auto-Campaign Email &middot;
                    {{ item.sent_auto_emails_campaigns_name }}
                  </div>
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'one_off'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/personal-email.svg"
                />
                <div>
                  Personal email from {{ item.metadata.sender_email }}
                  <div class="small text-muted">
                    {{ $filters.humanDateTime(item.created_at, false) }}
                  </div>
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'visit' &&
                  item.metadata &&
                  item.metadata.hasOwnProperty('status')
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/signed-in.svg"
                  v-if="
                    item.metadata.status === 'Signed-In' ||
                    item.metadata.status === 'Completed' ||
                    item.metadata.status === 'Made-Up'
                  "
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/reserved.svg"
                  v-if="
                    item.metadata.status === 'Reserved' ||
                    item.metadata.status === 'Booked' ||
                    item.metadata.status === 'Confirmed'
                  "
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/late-cancel-absent.svg"
                  v-if="
                    item.metadata.status === 'Absent' ||
                    item.metadata.status === 'Late Cancel' ||
                    item.metadata.status === 'No Show'
                  "
                />
                <div>
                  Marked {{ item.metadata.status }} for
                  {{ item.metadata.description
                  }}<span
                    v-if="
                      item.metadata.staff_first_name &&
                      item.metadata.staff_last_name
                    "
                    >&nbsp;with {{ item.metadata.staff_first_name }}
                    {{ item.metadata.staff_last_name }}.</span
                  ><span
                    v-if="
                      !item.metadata.staff_first_name &&
                      !item.metadata.staff_last_name
                    "
                    >.</span
                  >
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'visit' &&
                  item.metadata &&
                  item.metadata.hasOwnProperty('state')
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/signed-in.svg"
                  v-if="item.metadata.state === 'completed'"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/reserved.svg"
                  v-if="
                    item.metadata.state === 'registered' ||
                    item.metadata.state === 'reserved'
                  "
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/late-cancel-absent.svg"
                  v-if="
                    item.metadata.state === 'expired' ||
                    item.metadata.state === 'late_canceled' ||
                    item.metadata.state === 'noshowed'
                  "
                />
                <div>
                  Marked {{ item.metadata.state }} for
                  {{ item.metadata.serviceName
                  }}<span v-if="item.metadata.instructorNames"
                    >&nbsp;with {{ item.metadata.instructorNames }}</span
                  >.
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'purchase' &&
                  item.metadata.hasOwnProperty('pricing_option_name')
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/purchase.svg"
                />
                Purchased pricing option&nbsp;<strong>{{
                  item.metadata.pricing_option_name
                }}</strong
                >&nbsp;in MINDBODY.
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'purchase' &&
                  item.metadata.hasOwnProperty('productName')
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/purchase.svg"
                />
                Purchased product&nbsp;<strong>{{
                  item.metadata.productName
                }}</strong
                >&nbsp;in Pike13.
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'unsubscribe' &&
                  item.metadata.action === 'subscribe'
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/subscribe-email.svg"
                />
                <div v-if="item.metadata.reason === 'mindbody'">
                  Marked as subscribed to emails in MINDBODY.
                </div>
                <div v-else-if="item.metadata.reason === 'pike13'">
                  Marked as subscribed to emails in Pike13.
                </div>
                <div v-else>Marked as subscribed to emails.</div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'unsubscribe' &&
                  item.metadata.action === 'unsubscribe'
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/unsubscribe-email.svg"
                />
                <div v-if="item.metadata.reason === 'mindbody'">
                  Marked as unsubscribed from emails in MINDBODY.
                </div>
                <div v-else-if="item.metadata.reason === 'pike13'">
                  Marked as unsubscribed from emails in Pike13.
                </div>
                <div v-else>Marked as unsubscribed from emails.</div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'unsubscribe' &&
                  item.metadata.action === 'subscribe-sms'
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/subscribe-sms.svg"
                />
                <div v-if="item.metadata.reason === 'mindbody'">
                  Marked as subscribed to SMS in MINDBODY.
                </div>
                <div v-else-if="item.metadata.reason === 'pike13'">
                  Marked as subscribed to SMS in Pike13.
                </div>
                <div v-else>Marked as subscribed to SMS.</div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'unsubscribe' &&
                  item.metadata.action === 'subscribe-email'
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/subscribe-email.svg"
                />
                <div v-if="item.metadata.reason === 'mindbody'">
                  Marked as subscribed to emails in MINDBODY.
                </div>
                <div v-else-if="item.metadata.reason === 'pike13'">
                  Marked as subscribed to emails in Pike13.
                </div>
                <div v-else>Marked as subscribed to emails.</div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'unsubscribe' &&
                  item.metadata.action !== 'subscribe' &&
                  item.metadata.action !== 'subscribe-sms' &&
                  item.metadata.action !== 'subscribe-email'
                "
              >
                <img
                  :src="
                    item.metadata.action === 'unsubscribe-sms'
                      ? 'https://assets.brandbot.com/public/icons/timeline/unsubscribe-sms.svg'
                      : 'https://assets.brandbot.com/public/icons/timeline/unsubscribe-email.svg'
                  "
                />
                <div v-if="item.metadata.reason === 'mindbody'">
                  Marked as unsubscribed from
                  {{
                    item.metadata.action === 'unsubscribe-sms'
                      ? 'SMS'
                      : 'emails'
                  }}
                  in MINDBODY.
                </div>
                <div v-else-if="item.metadata.reason === 'pike13'">
                  Marked as unsubscribed from
                  {{
                    item.metadata.action === 'unsubscribe-sms'
                      ? 'SMS'
                      : 'emails'
                  }}
                  in Pike13.
                </div>
                <div v-else>
                  Marked as unsubscribed from
                  {{
                    item.metadata.action === 'unsubscribe-sms'
                      ? 'SMS'
                      : 'emails'
                  }}.
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'activation' &&
                  item.md_activations_purchase_metadata
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/purchase-visit.svg"
                />
                Visited for the first time with a pricing option&nbsp;<strong>{{
                  item.md_activations_purchase_metadata.pricing_option_name
                }}</strong>
              </div>
              <div
                class="item-header"
                v-if="item.type === 'checkout' && item.metadata.status"
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/landed.svg"
                  v-if="item.metadata.status === 'landed'"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/abandon.svg"
                  v-if="item.metadata.status === 'abandon'"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/finished.svg"
                  v-if="item.metadata.status === 'finished'"
                />
                <div v-if="item.metadata.status === 'landed'">
                  Started the Landing Page
                  <a
                    :href="
                      'https://clients.brandbot.com/apps/landing-pages/' +
                      item.checkoutflow_uuid
                    "
                    target="_blank"
                    style="text-decoration: underline"
                    >{{ item.checkoutflow_name }}</a
                  >
                </div>
                <div v-if="item.metadata.status === 'abandon'">
                  Abandoned the Landing Page
                  <a
                    :href="
                      'https://clients.brandbot.com/apps/landing-pages/' +
                      item.checkoutflow_uuid
                    "
                    target="_blank"
                    style="text-decoration: underline"
                    >{{ item.checkoutflow_name }}</a
                  >
                </div>
                <div v-if="item.metadata.status === 'finished'">
                  Purchased from the Landing Page
                  <a
                    :href="
                      'https://clients.brandbot.com/apps/landing-pages/' +
                      item.checkoutflow_uuid
                    "
                    target="_blank"
                    style="text-decoration: underline"
                    >{{ item.checkoutflow_name }}</a
                  >
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'membership' &&
                  item.metadata.hasOwnProperty('membership_type')
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/joined-membership.svg"
                />
                <div>
                  Assigned a membership
                  <div class="small text-muted">
                    {{ item.metadata.membership_type }}
                  </div>
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'membership' &&
                  item.metadata.hasOwnProperty('productName')
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/joined-membership.svg"
                />
                <div>
                  Started a plan
                  <div class="small text-muted">
                    {{ item.metadata.productName }}
                  </div>
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'index'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/client-index.svg"
                />
                <div>
                  Assigned a MINDBODY Index
                  <div class="small text-muted">
                    {{ $filters.humanDateTime(item.metadata.assigned_at) }}
                    &middot; {{ item.index_value }}
                  </div>
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'campaign' &&
                  item.metadata.status === 'not-sent-no-phone'
                "
              >
                <div>
                  Was not sent the scheduled SMS because there is no valid phone
                  number on file.
                  <div class="small text-muted">
                    {{ $filters.humanDate(item.created_at) }} &middot;
                    {{ item.campaign_name }}
                  </div>
                </div>
              </div>
              <div
                class="item-header"
                v-if="item.type === 'sms' && item.metadata.type === 'auto'"
              >
                <div>
                  <ApolloIcon icon="message-writing" />
                </div>
                <div>
                  Sent an Automated SMS from an Auto-Campaign
                  <div class="small text-muted">
                    {{ $filters.humanDate(item.created_at) }} &middot;
                    {{ item.sent_auto_emails_campaigns_name }}
                  </div>
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'remail'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/guardian-email.svg"
                />
                <div v-if="item.metadata.guardian_uuid">
                  <span v-if="item.campaign_item_name && item.metadata.copy">
                    A copy of the Auto-Email
                    <strong>{{ item.campaign_item_name }}</strong> was sent to
                    the guardian
                    <a :href="'/contacts/' + item.metadata.guardian_uuid">{{
                      item.metadata.guardian_first_name
                    }}</a>
                  </span>
                  <span v-if="item.campaign_item_name && !item.metadata.copy">
                    The Auto-Email
                    <strong>{{ item.campaign_item_name }}</strong> was sent to
                    the guardian
                    <a :href="'/contacts/' + item.metadata.guardian_uuid">{{
                      item.metadata.guardian_first_name
                    }}</a>
                    instead
                  </span>
                  <span v-if="item.scheduled_email_name && item.metadata.copy">
                    A copy of the Scheduled Email
                    <strong>{{ item.scheduled_email_name }}</strong> was sent to
                    the guardian
                    <a :href="'/contacts/' + item.metadata.guardian_uuid">{{
                      item.metadata.guardian_first_name
                    }}</a>
                  </span>
                  <span v-if="item.scheduled_email_name && !item.metadata.copy">
                    The Scheduled Email
                    <strong>{{ item.scheduled_email_name }}</strong> was sent to
                    the guardian
                    <a :href="'/contacts/' + item.metadata.guardian_uuid">{{
                      item.metadata.guardian_first_name
                    }}</a>
                    instead
                  </span>
                  <div class="small text-muted" v-if="item.campaign_item_name">
                    Auto-Campaign Email &middot; {{ item.campaign_item_name }}
                  </div>
                  <div
                    class="small text-muted"
                    v-if="item.scheduled_email_name"
                  >
                    Scheduled Email &middot; {{ item.scheduled_email_name }}
                  </div>
                </div>
                <div v-if="item.metadata.child_email">
                  <span v-if="item.campaign_item_name && item.metadata.copy">
                    A copy of the Auto-Email
                    <strong>{{ item.campaign_item_name }}</strong> was sent to
                    this account from dependent
                    <a :href="'/contacts/' + item.metadata.child_uuid">{{
                      item.metadata.child_first_name
                    }}</a>
                  </span>
                  <span v-if="item.campaign_item_name && !item.metadata.copy">
                    The Auto-Email
                    <strong>{{ item.campaign_item_name }}</strong> was sent to
                    this account instead of sending it to
                    <a :href="'/contacts/' + item.metadata.child_uuid">{{
                      item.metadata.child_first_name
                    }}</a>
                  </span>
                  <span v-if="item.scheduled_email_name && item.metadata.copy">
                    A copy of the Scheduled Email
                    <strong>{{ item.scheduled_email_name }}</strong> was sent to
                    this account from dependent
                    <a :href="'/contacts/' + item.metadata.child_uuid">{{
                      item.metadata.child_first_name
                    }}</a>
                  </span>
                  <span v-if="item.scheduled_email_name && !item.metadata.copy">
                    The Scheduled Email
                    <strong>{{ item.scheduled_email_name }}</strong> was sent to
                    this account instead of sending it to
                    <a :href="'/contacts/' + item.metadata.child_uuid">{{
                      item.metadata.child_first_name
                    }}</a>
                  </span>
                  <div class="small text-muted" v-if="item.campaign_item_name">
                    Auto-Campaign Email &middot; {{ item.campaign_item_name }}
                  </div>
                  <div
                    class="small text-muted"
                    v-if="item.scheduled_email_name"
                  >
                    Scheduled Email &middot; {{ item.scheduled_email_name }}
                  </div>
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'campaign' &&
                  item.metadata.status === 'hit-goal'
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/goal.svg"
                />
                <div>
                  Hit Goal <strong>{{ item.metadata.goal_name }}</strong>
                  <div class="small text-muted">{{ item.campaign_name }}</div>
                </div>
              </div>
              <div class="item-header" v-if="item.type === 'webhook'">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/entered-form.svg"
                />
                <div>
                  Event Name <strong>{{ item.metadata.event_name }}</strong>
                </div>
              </div>
              <div class="item-header task" v-if="isDNDEvent(item)">
                <img
                  :src="`https://assets.brandbot.com/public/icons/apps/${
                    item.metadata.status === 'DND.off' ? 'repeat' : 'dnd'
                  }.svg`"
                  v-if="item.metadata.action === 'do_not_disturb'"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/exit-campaign.svg"
                  v-if="item.metadata.action === 'removed'"
                />
                <div>
                  <span data-testid="dnd-timeline-message">{{
                    getTimelineMessage(item)
                  }}</span>
                  <div class="small text-muted">
                    {{ $filters.humanDate(item.metadata.set_at) }} &middot;
                    {{ item.campaign_name }} &middot;
                    <span
                      v-if="
                        item.metadata.status === 'DND.on' &&
                        !item.metadata.dnd_until &&
                        item.metadata.action === 'do_not_disturb'
                      "
                    >
                      Do not Disturb indefinitely
                    </span>
                    <span v-if="item.metadata.dnd_until">
                      Do not Disturb until
                      {{ ' ' + $filters.humanDate(item.metadata.dnd_until) }}
                    </span>
                  </div>
                </div>
              </div>
              <div
                class="item-header"
                v-if="
                  item.type === 'campaign' &&
                  (item.metadata.status === 'enrollment' ||
                    item.metadata.status === 'exit')
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/enter-campaign.svg"
                  v-if="item.metadata.status === 'enrollment'"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/exit-campaign.svg"
                  v-if="item.metadata.status === 'exit'"
                />
                <div v-if="item.metadata.status === 'enrollment'">
                  <span>Enrolled in automation</span>
                  <div class="small text-muted">
                    {{ $filters.humanDate(item.metadata.enrolled_at) }} &middot;
                    {{ item.campaign_name }}
                  </div>
                </div>

                <span v-if="item.metadata.status === 'exit'"
                  >Exited the campaign "{{ item.campaign_name }}" on
                  {{ $filters.humanDateTime(item.metadata.exited_at) }} through
                  the exit settings.</span
                >
              </div>
              <div
                class="item-header task"
                v-if="item.type === 'scheduled_task'"
                @click="
                  toggleSidebar(
                    null,
                    item.scheduled_task_id,
                    item.task_phone_call === 1 ? 'phone_call' : 'task'
                  )
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/scheduled-items/empty.svg"
                  v-if="item.scheduled_task_complete === 0"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/scheduled-items/complete.svg"
                  v-if="item.scheduled_task_complete === 1"
                />
                <ApolloIcon
                  :icon="item.task_phone_call === 0 ? 'clipboard' : 'phone'"
                />
                <div>
                  <div>{{ item.task_name }}</div>
                  <div class="small text-muted">
                    {{ $filters.humanDate(item.created_at, false) }}
                  </div>
                </div>
                <div
                  class="assignee"
                  v-if="
                    item.task_assigned_user_first_name ||
                    item.task_assigned_user_email
                  "
                >
                  <BBAvatar
                    :username="
                      item.task_assigned_user_first_name
                        ? item.task_assigned_user_first_name +
                          ' ' +
                          item.task_assigned_user_last_name
                        : item.task_assigned_user_email
                    "
                  />
                </div>
              </div>
              <div
                class="item-header task"
                v-if="
                  item.type === 'campaign' && item.metadata.status === 'created'
                "
                @click="
                  toggleSidebar(
                    null,
                    item.scheduled_task_id,
                    item.task_phone_call === 1 ? 'phone_call' : 'task'
                  )
                "
              >
                <img
                  src="https://assets.brandbot.com/public/icons/scheduled-items/empty.svg"
                  v-if="item.scheduled_task_complete === 0"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/scheduled-items/complete.svg"
                  v-if="item.scheduled_task_complete === 1"
                />
                <ApolloIcon
                  :icon="item.task_phone_call === 0 ? 'clipboard' : 'phone'"
                />
                <div>
                  <div>{{ item.task_name }}</div>
                  <div class="small text-muted">
                    {{ $filters.humanDate(item.created_at, false) }} &middot;
                    {{ item.campaign_name }}
                  </div>
                </div>
                <div
                  class="assignee"
                  v-if="
                    item.task_assigned_user_first_name ||
                    item.task_assigned_user_email
                  "
                >
                  <BBAvatar
                    :username="
                      item.task_assigned_user_first_name
                        ? item.task_assigned_user_first_name +
                          ' ' +
                          item.task_assigned_user_last_name
                        : item.task_assigned_user_email
                    "
                  />
                </div>
              </div>
              <div
                class="item-arrow"
                @click="toggleDrawer(item)"
                v-if="
                  item.type !== 'campaign' &&
                  item.type !== 'unsubscribe' &&
                  item.type !== 'purchase' &&
                  item.type !== 'form' &&
                  item.type !== 'note' &&
                  item.type !== 'sms' &&
                  item.type !== 'scheduled_task' &&
                  item.type !== 'remail' &&
                  item.type !== 'reservation' &&
                  item.type !== 'order' &&
                  item.type !== 'credit_transaction' &&
                  item.type !== 'membership_instance'
                "
              >
                <ApolloIcon
                  :icon="item.drawer ? 'chevron-up' : 'chevron-down'"
                />
              </div>
            </div>
            <div
              class="card-footer"
              v-if="
                item.drawer && item.vendor === 'pike13' && item.type === 'visit'
              "
            >
              <div class="row">
                <div class="title">Time:</div>
                <div>{{ $filters.humanDateTime(item.start_at, false) }}</div>
              </div>
              <div class="row">
                <div class="title">Paid With:</div>
                <div>{{ item.paid_with }}</div>
              </div>
              <div class="row">
                <div class="title">First Visit:</div>
                <div>{{ item.first_visit ? 'Yes' : 'No' }}</div>
              </div>
            </div>
            <div
              class="card-footer"
              v-if="
                item.drawer && item.vendor === 'pike13' && item.type === 'plan'
              "
            >
              <div class="row">
                <div class="title">Rev. Category:</div>
                <div>{{ item.revenue_category }}</div>
              </div>
              <div class="row">
                <div class="title">Plan Type:</div>
                <div>{{ item.plan_type }}</div>
              </div>
              <div class="row">
                <div class="title">Grants Membership:</div>
                <div>{{ item.grants_membership ? 'Yes' : 'No' }}</div>
              </div>
            </div>
            <div
              class="card-footer"
              v-if="
                item.drawer &&
                item.vendor === 'pike13' &&
                item.type === 'purchase'
              "
            >
              <div class="row">
                <div class="title">Rev. Category:</div>
                <div>{{ item.revenue_category }}</div>
              </div>
              <div class="row">
                <div class="title">Product Type:</div>
                <div>{{ item.revenue_category }}</div>
              </div>
            </div>
            <div
              class="card-footer"
              v-if="item.drawer && item.type === 'checkout'"
            >
              <div class="row">
                <div class="title">Time:</div>
                <div>{{ $filters.humanDateTime(item.created_at, false) }}</div>
              </div>
              <div class="row">
                <div class="title">URL:</div>
                <div>
                  <a
                    :href="
                      'https://' +
                      subdomain +
                      '.brandbot-checkout.com/' +
                      item.vanity +
                      '.html'
                    "
                    target="_blank"
                    >https://{{ subdomain }}.brandbot-checkout.com/{{
                      item.vanity
                    }}.html</a
                  >
                </div>
              </div>
            </div>
            <div
              class="card-footer"
              v-if="
                item.drawer && item.vendor !== 'pike13' && item.type === 'visit'
              "
            >
              <div class="row">
                <div class="title">Status:</div>
                <div>{{ item.metadata.status || item.metadata.state }}</div>
              </div>
              <div class="row">
                <div class="title">Class Name:</div>
                <div>
                  {{ item.metadata.description || item.metadata.serviceName }}
                </div>
              </div>
              <div class="row">
                <div class="title">Start Time:</div>
                <div>
                  {{ item.metadata.start_time || item.metadata.serviceTime }}
                </div>
              </div>
              <div class="row" v-if="item.metadata.end_time">
                <div class="title">End Time:</div>
                <div>{{ item.metadata.end_time }}</div>
              </div>
              <div
                class="row"
                v-if="
                  $store.getters.contextAccount.active_vendors.indexOf(
                    'pike13'
                  ) === -1
                "
              >
                <div class="title">Pricing Option:</div>
                <div>
                  {{
                    item.metadata.pricing_option_desc || item.metadata.paidWith
                  }}
                </div>
              </div>
              <div
                class="row"
                v-if="
                  item.metadata.staff_first_name &&
                  item.metadata.staff_last_name
                "
              >
                <div class="title">Instructor:</div>
                <div>
                  {{ item.metadata.staff_first_name }}
                  {{ item.metadata.staff_last_name }}
                </div>
              </div>
              <div class="row" v-if="item.metadata.instructorNames">
                <div class="title">Instructor(s):</div>
                <div>{{ item.metadata.instructorNames }}</div>
              </div>
            </div>
            <div
              class="card-footer"
              v-if="item.drawer && item.type === 'activation'"
            >
              <div class="row">
                <div class="title">Status:</div>
                <div>{{ item.md_activations_visit_metadata.status }}</div>
              </div>
              <div class="row">
                <div class="title">Class Name:</div>
                <div>{{ item.md_activations_visit_metadata.description }}</div>
              </div>
              <div class="row">
                <div class="title">Start Time:</div>
                <div>{{ item.md_activations_visit_metadata.start_time }}</div>
              </div>
              <div class="row">
                <div class="title">End Time:</div>
                <div>{{ item.md_activations_visit_metadata.end_time }}</div>
              </div>
              <div class="row">
                <div class="title">Pricing Option:</div>
                <div>
                  {{ item.md_activations_visit_metadata.pricing_option_desc }}
                </div>
              </div>
              <div
                class="row"
                v-if="
                  item.md_activations_visit_metadata.staff_first_name &&
                  item.md_activations_visit_metadata.staff_last_name
                "
              >
                <div class="title">Instructor:</div>
                <div>
                  {{ item.md_activations_visit_metadata.staff_first_name }}
                  {{ item.md_activations_visit_metadata.staff_last_name }}
                </div>
              </div>
            </div>
            <div
              class="card-footer"
              v-if="item.drawer && item.type === 'membership'"
            >
              <div class="row">
                <div class="title">Payment Date:</div>
                <div>
                  {{
                    $filters.humanDate(
                      item.metadata.payment_date ||
                        item.metadata.latestInvoiceDueDate
                    )
                  }}
                </div>
              </div>
              <div class="row">
                <div class="title">Start Date:</div>
                <div>
                  {{
                    $filters.humanDate(
                      item.metadata.membership_start_date ||
                        item.metadata.startDate
                    )
                  }}
                </div>
              </div>
              <div class="row">
                <div class="title">End Date:</div>
                <div>
                  {{
                    $filters.humanDate(
                      item.metadata.membership_end_date || item.metadata.endDate
                    )
                  }}
                </div>
              </div>
            </div>
            <div
              class="card-footer one-off"
              v-if="
                item.drawer &&
                (item.type === 'one_off' || item.type === 'email')
              "
            >
              <div class="metric" v-if="item.drawer_bag.stats.delivered_at">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/email-sent.svg"
                />
                Delivered on
                {{ $filters.humanDateTime(item.drawer_bag.stats.delivered_at) }}
              </div>
              <div class="metric" v-if="!item.drawer_bag.stats.delivered_at">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/email-sent.svg"
                />
                Sent on {{ $filters.humanDateTime(item.created_at, false) }}
              </div>
              <div class="metric" v-if="item.drawer_bag.stats.first_open">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/email-open.svg"
                />
                First Opened
                {{ $filters.humanDateTime(item.drawer_bag.stats.first_open) }}
              </div>
              <div class="metric" v-if="item.drawer_bag.stats.unsubscribed">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/email-unsub.svg"
                />
                Unsubscribed on
                {{ $filters.humanDateTime(item.drawer_bag.stats.unsubscribed) }}
              </div>
              <div class="metric" v-if="item.drawer_bag.stats.bounced">
                <img
                  src="https://assets.brandbot.com/public/icons/timeline/email-bounce.svg"
                />
                Bounced on
                {{ $filters.humanDateTime(item.drawer_bag.stats.bounced) }}
              </div>
              <div
                class="metric"
                v-if="
                  item.drawer_bag.stats.clicks_unique_link &&
                  item.drawer_bag.stats.clicks_unique_link.length
                "
              >
                <div
                  v-for="click in item.drawer_bag.stats.clicks_unique_link"
                  :key="click.__id"
                >
                  <img
                    src="https://assets.brandbot.com/public/icons/timeline/email-click.svg"
                  />
                  Clicked {{ click.url }} on
                  {{ $filters.humanDateTime(click.timestamp) }}
                </div>
              </div>
            </div>
            <div
              class="card-footer"
              style="background-color: white"
              v-if="item.drawer && item.type === 'one_off'"
            >
              <div class="one-off">
                <h6>{{ item.metadata.subject }}</h6>
                <div v-html="item.metadata.body"></div>
              </div>
            </div>
            <div
              class="card-footer"
              v-if="item.drawer && item.type === 'index'"
            >
              <div class="row">
                <div class="title">Name:</div>
                <div>{{ item.index_name }}</div>
              </div>
              <div class="row">
                <div class="title">Value:</div>
                <div>{{ item.index_value }}</div>
              </div>
            </div>
            <div
              class="card-footer"
              v-if="
                [
                  2, 6, 7, 445, 7763, 9304, 8235, 6082, 7145, 9748, 10131,
                  10132, 10587,
                ].indexOf($store.state.user.id) > -1 && show_debug
              "
            >
              <pre class="small">{{ item }}</pre>
            </div>
          </div>
        </div>

        <div
          class="text-center"
          style="margin-top: 2rem"
          v-if="Object.keys(timelineEvents).length"
        >
          <button
            type="button"
            class="xpl-button xpl-button--secondary"
            @click="loadMore"
          >
            Load more
          </button>
        </div>
      </div>

      <SMSChat
        :contactId="contact.id"
        v-if="sms_tab"
        :unsubscribedSMS="contact.unsubscribed_sms_at"
      />
      <Documents :contactId="contact.id" v-if="documents_tab" />
      <ActiveAutomations
        :contactUuid="contact.uuid"
        v-if="automations_tab"
        :contactId="contact.id"
      />
    </div>
    <TasksSidebar
      v-if="show_tasks_sidebar"
      :scheduledTaskId="scheduled_task_id"
      :associatedContact="associatedContact"
    />
    <PhoneCallsSidebar
      v-if="show_calls_sidebar"
      :scheduledTaskId="scheduled_task_id"
      :associatedContact="associatedContact"
    />
    <AddNote v-if="add_note" :contactId="contact.id" />
  </div>
</template>
<script>
import * as api from '@/api';
import BBAvatar from '@/components/BBAvatar.vue';
import PhoneCallsSidebar from '@/components/Tasks/PhoneCallsSidebar.vue';
import TasksSidebar from '@/components/Tasks/TasksSidebar.vue';
import EventBus from '@/event-bus';
import { buildAccountScopedHref } from '@/utils/router';
import { accountIds } from '@/values/accountIdValues';
import moment from 'moment';
import ActiveAutomations from './ActiveAutomations.vue';
import AddNote from './AddNote.vue';
import AddToFunnel from './AddToFunnel.vue';
import SendEmail from './ContactDetail/SendEmail.vue';
import TimelineFilters from './ContactDetail/TimelineFilters.vue';
import ContactSettings from './ContactSettings.vue';
import Documents from './Documents.vue';
import SMSChat from './SMSChat.vue';

export default {
  props: ['uuid'],
  components: {
    BBAvatar,
    ContactSettings,
    AddToFunnel,
    SendEmail,
    TasksSidebar,
    PhoneCallsSidebar,
    AddNote,
    SMSChat,
    Documents,
    TimelineFilters,
    ActiveAutomations,
  },
  data() {
    return {
      loading_optin: false,
      loading_phone: false,
      loadingEvents: false,
      show_settings: false,
      show_debug: false,
      tags: [],
      new_tag: null,
      show_tasks_sidebar: false,
      show_calls_sidebar: false,
      scheduled_task_id: null,
      offset: 50,
      query: '',
      contact: null,
      state: 'view',
      send_email: false,
      add_note: false,
      tags_modal: false,
      optionsDropdown: false,
      expand_details: false,
      associatedContact: null,
      showMenu: false,
      genders: [
        { label: 'Male', value: 'male' },
        { label: 'Female', value: 'female' },
        { label: 'Non-Binary', value: 'other' },
      ],
      filteredEvents: [],
      selectedFilters: [],
      timeline_tab: true,
      sms_tab: false,
      documents_tab: false,
      funnel_tab: false,
      settings_tab: false,
      automations_tab: false,
      activeTab: 'timeline_tab',
    };
  },
  created() {
    this.fetchContact();
    this.fetchTags();
  },
  mounted() {
    EventBus.$on('calendar.task_sidebar.close', () => {
      this.scheduled_task_id = null;
      this.associatedContact = null;
      this.show_tasks_sidebar = false;
      this.show_calls_sidebar = false;
    });
    EventBus.$on('contact_detail.send_email.close', this.closeSendEmail);
    EventBus.$on('contact_details.tags.close', this.closeTags);
    EventBus.$on('add_note.close', this.handleAddNoteClose);
    document.addEventListener('click', this.handleClickOutside);
  },
  beforeUnmount() {
    EventBus.$off('calendar.task_sidebar.close');
    EventBus.$off('cotact_detail.send_email.close');
    EventBus.$off('contact_details.tags.close');
    EventBus.$off('add_note.close', this.handleAddNoteClose);
    document.title = this.$store.getters.brandName;
    document.removeEventListener('click', this.handleClickOutside);
  },
  computed: {
    genderChoices() {
      return this.genders.map((g) => ({ label: g.label, value: g }));
    },
    tagChoices() {
      return this.tags.map((t) => ({ label: t.name, value: t }));
    },
    showCommunicationEmailBtn() {
      const isTots = accountIds.aquaTots.includes(this.contact.account_id);
      const isBaseCamp = accountIds.baseCamp.includes(this.contact.account_id);

      if (isTots || isBaseCamp) {
        return true;
      }
      return false;
    },
    enhancedPhoneStatus() {
      if (this.contact?.brandbot_phone) {
        return { text: 'Valid', variant: 'success' };
      }

      if (this.contact?.phone_not_valid === true) {
        return { text: 'Invalid', variant: 'error' };
      }

      return { text: 'Unverified', variant: 'warning' };
    },
    showSubscribeSMS() {
      // BBE-2168
      // if (!this.$store.getters.isStaff &&
      //     accountIds.aquaTots.indexOf(this.contact.account_id) > -1) {
      //   return false;
      // }

      if (this.contact.unsubscribed_sms_at) {
        return true;
      }

      return false;
    },
    subdomain() {
      const metadata = JSON.parse(this.$store.getters.contextAccount.metadata);

      return metadata.subdomain;
    },
    scheduledEvents() {
      if (!this.filteredEvents) {
        return [];
      }

      const bag = [];

      // eslint-disable-next-line
      for (const day in this.filteredEvents) {
        // eslint-disable-next-line
        for (const i in this.filteredEvents[day]) {
          const event = this.filteredEvents[day][i];
          if (
            event.type === 'campaign' &&
            ['enrollment', 'exit', 'sent'].indexOf(event.metadata.status) === -1
          ) {
            bag.push(event);
          }
        }
      }

      // eslint-disable-next-line
      return bag;
    },
    timelineEvents() {
      if (!this.filteredEvents) {
        return {};
      }

      const bag = {};
      const hiddenEventStatuses = [
        'waiting-behavior',
        'waiting-both',
        'not-scheduled-unsub',
        'not-sent-unsub',
        'not-waiting-behavior-unsub',
        'too-late',
        'sent',
        'not-sent-dnd',
      ];

      // eslint-disable-next-line
      for (const day in this.filteredEvents) {
        // eslint-disable-next-line
        for (const i in this.filteredEvents[day]) {
          const event = this.filteredEvents[day][i];
          if (
            (event.metadata &&
              hiddenEventStatuses.indexOf(event.metadata.status) === -1) ||
            event.note ||
            event.type === 'scheduled_task' ||
            event.vendor === 'pike13' ||
            event.vendor === 'marianatek'
          ) {
            if (Object.prototype.hasOwnProperty.call(bag, day)) {
              bag[day].push(event);
            } else {
              bag[day] = [];
              bag[day].push(event);
            }
          }
        }
      }

      return bag;
    },
    tabs() {
      const currentAccount = this.$store.getters.contextAccount || {};
      const hasBrandbotPhone = !!this.contact?.brandbot_phone;
      const smsEnabled = !!currentAccount.sms_enabled;

      return [
        { name: 'Timeline', shown: true, id: 'timeline_tab' },
        {
          name: 'SMS Chat',
          shown: hasBrandbotPhone && smsEnabled,
          id: 'sms_tab',
        },
        { name: 'Documents', shown: true, id: 'documents_tab' },
        {
          name: 'Automations',
          shown: true,
          id: 'automations_tab',
        },
        {
          name: 'Funnel',
          shown: !!currentAccount.funnel_enabled,
          id: 'funnel_tab',
        },
      ];
    },
    visibleTabs() {
      return this.tabs.filter((tab) => tab?.shown);
    },
    contactActionLabel() {
      return 'Archive Contact';
    },
  },
  methods: {
    handleAddNoteClose() {
      this.add_note = false;
      this.fetchContact();
    },
    isDNDEvent(item) {
      return (
        item &&
        (item?.metadata?.action === 'do_not_disturb' ||
          item?.metadata?.action === 'removed')
      );
    },
    getTimelineMessage(item) {
      const { action, status, updated_by } = item.metadata || {};
      let eventUpdatedBy = '';

      if (updated_by) {
        const hasFullName =
          updated_by.first_name?.trim() && updated_by.last_name?.trim();
        const displayName = hasFullName
          ? `${updated_by.first_name} ${updated_by.last_name}`
          : updated_by.email;

        eventUpdatedBy = ` by ${displayName}`;
      }

      if (action === 'removed') {
        const reentryPermitted = status === 'removed.permanently' ? ' not' : '';
        return `Removed from Automation${eventUpdatedBy} - Reentry${reentryPermitted} permitted`;
      }

      if (action === 'do_not_disturb') {
        const dndStatus = status === 'DND.on' ? 'enabled' : 'turned off';
        return `DND ${dndStatus}${eventUpdatedBy}`;
      }

      return '';
    },
    optinEmail() {
      this.loading_optin = true;
      api
        .sendOptinEmail(this.contact.id)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.loading_optin = false;
        })
        .catch((err) => {
          this.loading_optin = false;
          this.$message({ type: 'error', message: err });
        });
    },
    validatePhone() {
      this.expand_details = true;
      this.loading_phone = true;
      api
        .validatePhoneNumber(this.contact.id)
        .then((response) => {
          this.loading_phone = false;
          this.$message({ type: 'success', message: response });
          this.fetchContact();
        })
        .catch((err) => {
          this.loading_phone = false;
          this.$message({ type: 'error', message: err });
        });
    },
    toggleSidebar(associatedContact, scheduledTaskId, type) {
      this.associatedContact = associatedContact;
      this.scheduled_task_id = scheduledTaskId;
      if (type === 'phone_call') {
        this.show_calls_sidebar = true;
      } else {
        this.show_tasks_sidebar = true;
      }
    },
    updateEventItem(item, updates) {
      const key = (e) =>
        e?.metadata?.note_id ??
        e?.metadata?.uuid ??
        e?.scheduled_email_uuid ??
        e?.metadata?.id ??
        e?.id;
      const itemKey = key(item);
      const matches = (e) =>
        itemKey != null ? key(e) === itemKey : e === item;

      for (const day of Object.keys(this.filteredEvents)) {
        const idx = this.filteredEvents[day].findIndex(matches);
        if (idx !== -1) {
          this.filteredEvents = {
            ...this.filteredEvents,
            [day]: this.filteredEvents[day].map((e, i) =>
              i === idx ? { ...e, ...updates } : e
            ),
          };
          return;
        }
      }
    },
    toggleEditNote(item) {
      const hasEdit = Object.prototype.hasOwnProperty.call(item, 'edit');
      this.updateEventItem(item, { edit: hasEdit ? !item.edit : true });
    },
    editNote(item) {
      const payload = {
        note_id: item.metadata.note_id,
        contact_id: this.contact.id,
        note: item.note,
      };

      api
        .editContactNote(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.updateEventItem(item, { edit: false });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    deleteNote(item) {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to delete this note?')) {
        return;
      }

      api
        .deleteContactNote(item.metadata.note_id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.updateEventItem(item, { edit: false });
          this.fetchContact();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    away() {
      this.optionsDropdown = false;
    },
    switchTab(tab) {
      this.timeline_tab = false;
      this.sms_tab = false;
      this.funnel_tab = false;
      this.settings_tab = false;
      this.documents_tab = false;
      this.automations_tab = false;
      this[tab] = true;
      this.activeTab = tab;
    },
    createTag(tag) {
      const payload = {
        type: 'brandbot',
        name: tag,
        id: Math.floor(Math.random() * 10000000),
      };

      api
        .addCustomTag(payload)
        .then((response) => {
          this.chooseTag(response.tag);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    onTagInput(val) {
      if (val) {
        this.chooseTag(val);
        this.new_tag = null;
      }
    },
    chooseTag(tag) {
      this.contact.tags.push(tag);
      const payload = {
        contact_id: this.contact.id,
        tag_id: tag.id,
      };
      api
        .addContactCustomTag(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.contact.tags = response.tags;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchTags() {
      api
        .getCustomTags()
        .then((response) => {
          this.tags = response.tags;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchContact() {
      const allFilterTypes = Array.from(
        new Set(this.selectedFilters?.flatMap((filter) => filter.types || []))
      );
      this.loadingEvents = true;
      api
        .getContact(this.uuid, 50, allFilterTypes)
        .then((response) => {
          response.contact.gender = {
            label: response.contact.gender,
            value: response.contact.gender,
          };
          this.contact = response.contact;
          if (this.contact.first_name && this.contact.last_name) {
            document.title = `${this.contact.first_name} ${this.contact.last_name} | ${this.$store.getters.brandName}`;
          }
          this.filteredEvents = response.contact.events;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loadingEvents = false;
        });
    },
    loadMore() {
      const allFilterTypes = Array.from(
        new Set(this.selectedFilters.flatMap((filter) => filter.types || []))
      );
      api
        .getContact(this.contact.uuid, this.offset + 50, allFilterTypes)
        .then((response) => {
          this.contact = {
            ...this.contact,
            events: response.contact.events,
          };
          this.offset = this.offset + 50;
          this.filteredEvents = response.contact.events;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    toggleDrawer(item) {
      if (
        (item.type === 'one_off' || item.type === 'email') &&
        !Object.prototype.hasOwnProperty.call(item, 'drawer')
      ) {
        api
          .contactEmailPerformance(
            this.contact.uuid,
            item.metadata.uuid || item.scheduled_email_uuid || item.metadata.id
          )
          .then((response) => {
            this.updateEventItem(item, {
              drawer: true,
              drawer_bag: { ...(item.drawer_bag || {}), stats: response.stats },
            });
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      } else {
        this.updateEventItem(item, { drawer: !item.drawer });
      }
    },
    closeSendEmail() {
      this.send_email = false;
    },
    unsubscribeContactSMS() {
      // eslint-disable-next-line
      if (!confirm(`Are you sure you want to unsubscribe this contact?`)) {
        return;
      }

      const payload = {
        contact_ids: this.contact.id,
        type: 'sms',
      };

      api
        .unsubscribeContacts(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.contact.unsubscribed_sms_at = new Date();
          this.fetchContact();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    unsubscribeContact() {
      // eslint-disable-next-line
      if (!confirm(`Are you sure you want to unsubscribe this contact?`)) {
        return;
      }

      const payload = {
        contact_ids: this.contact.id,
      };

      api
        .unsubscribeContacts(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.contact.unsubscribed_at = new Date();
          this.fetchContact();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    subscribeContactSMS() {
      // eslint-disable-next-line
      if (!confirm(`Are you sure you want to subscribe this contact?`)) {
        return;
      }

      const payload = {
        contact_ids: this.contact.id,
        type: 'sms',
      };

      api
        .subscribeContacts(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.contact.unsubscribed_sms_at = null;
          this.fetchContact();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    subscribeContact() {
      // eslint-disable-next-line
      if (!confirm(`Are you sure you want to subscribe this contact?`)) {
        return;
      }

      const payload = {
        contact_ids: this.contact.id,
      };

      api
        .subscribeContacts(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.contact.unsubscribed_at = null;
          this.fetchContact();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    removeTag(contactTag) {
      // eslint-disable-next-line
      if (confirm('Are you sure you want to delete this Tag?')) {
        api
          .removeContactCustomTag(contactTag)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.contact.tags = this.contact.tags.filter(
              (t) => t.uuid !== contactTag.uuid
            );
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    deleteContact() {
      const actionType = 'archive';

      // eslint-disable-next-line
      if (confirm(`Are you sure you want to ${actionType} this Contact?`)) {
        api
          .deleteContact(this.contact.uuid)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.$router.push('/contacts');
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    humanBirthdate(date) {
      return moment(date).format('MMM Do YYYY');
    },
    indexTags(tags) {
      return tags.filter((tag) => tag.type === 'index');
    },
    manualTags(tags) {
      return tags.filter((tag) => tag.type !== 'index');
    },
    toggleState() {
      if (this.contact.source === 'mindbody') {
        this.$message({
          type: 'error',
          message:
            'This Contact is synced from MINDBODY. You cannot edit it in BrandBot.',
        });
        return;
      }

      if (this.state === 'edit') {
        this.save();
        this.state = 'view';
      } else {
        this.state = 'edit';
      }
    },
    save() {
      const contact = {
        ...this.contact,
      };
      if (contact.gender && contact.gender.value) {
        contact.gender = contact.gender.value;
      } else {
        delete contact.gender;
      }
      api
        .editContact(this.contact.id, contact)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    pikeState(state) {
      if (!state) {
        return '';
      }

      if (state === 'late_canceled') {
        return 'Late Canceled';
      }

      if (state === 'noshowed') {
        return 'No Showed';
      }

      return state.charAt(0).toUpperCase() + state.slice(1);
    },
    toggleFilter(option) {
      if (this.selectedFilters.includes(option)) {
        this.selectedFilters = this.selectedFilters.filter((o) => o !== option);
      } else {
        this.selectedFilters.push(option);
      }
      this.fetchContact();
    },
    clearFilters() {
      this.selectedFilters = [];
      this.fetchContact();
    },
    handleClickOutside(event) {
      if (
        this.$refs.createDropdownMenu &&
        !this.$refs.createDropdownMenu.contains(event.target)
      ) {
        this.showMenu = false;
      }
    },
    navigateToContacts() {
      window.location.href = buildAccountScopedHref(`/contacts`);
    },
  },
};
</script>

<style lang="scss" scoped>
.container-fluid {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  flex-grow: 0;
  flex-shrink: 0;
  width: 100%;
  padding-top: 0;
  padding-left: 2rem;
  padding-right: 0;
  padding-bottom: 0;
}

.details-container {
  padding: 0;
}

.sidebar {
  padding-top: 1.25rem;
  position: fixed;
  height: calc(100vh - 4rem);
  overflow-y: scroll;
  max-width: 19.625rem;
  min-width: 19.625rem;
  width: 19.625rem;
  padding-bottom: 2rem;
}

.sidebar::-webkit-scrollbar {
  display: none;
}

.sidebar .go-back {
  display: block;
  margin-bottom: 1.5rem;
}

.contacts-btn {
  border: none;
  :hover {
    background-color: transparent;
    border: none;
    box-shadow: none;
    transition: none;
  }
}

.details-sidebar {
  padding: 24px;
  padding-bottom: 80px;
  border-right: 1px solid #e1e2e8;
}

.contact-detail .data.pills {
  padding-top: 0.5rem;
}

.contact-detail .data.pills .pill-default {
  font-size: 0.75rem;
  line-height: 1.43;
  color: #1d364b;
  background-color: #f3f7f9;
}

.pill.pill-secondary {
  padding-left: 0.75rem;
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
  border-radius: 6px;
  background-color: rgb(217, 231, 240);
  font-size: 0.875rem;
  line-height: 1.43;
  color: rgb(28, 44, 56);
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  flex-grow: 0;
  flex-shrink: 0;
  margin-bottom: 0.5rem;
}

.pill.pill-secondary :deep(xpl-icon) {
  margin-left: 0.75rem;
  cursor: pointer;
}

.contact-detail .datepicker {
  display: block;
}

.contact-detail .datepicker:before {
  content: none;
}

.contact-detail .datepicker > input.focus {
  border: 2px solid #6923f4;
}

.powered img {
  width: 40%;
}

.timeline {
  max-height: calc(100vh - 3rem);
  height: calc(100vh - 3rem);
  min-height: calc(100vh - 3rem);
  margin-left: 22.125rem;
  width: 100%;
  min-width: 544px;
  background-color: var(--xpl-color-background-lm);

  .growth-hub-active & {
    max-height: calc(100vh - 7rem);
    height: calc(100vh - 7rem);
    min-height: calc(100vh - 7rem);
  }
}

.contact-timeline {
  margin-left: 19.625rem;
  .header {
    border-bottom: 1px solid #e1e2e8;
  }
}

.timeline-days {
  min-height: calc(100% - 3.625rem);
  height: calc(100% - 3.625rem);
  max-height: calc(100% - 3.625rem);
  padding-left: 2rem;
  padding-right: 2rem;
  padding-bottom: 2rem;
  overflow-y: scroll;
}

.timeline .header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: rgb(255, 255, 255);
  padding-left: 1.5rem;
  padding-right: 1rem;
}

.timeline .header.create-button-spacing {
  padding-right: 2rem;
}

.timeline .header .tabs {
  display: flex;
  justify-content: flex-start;
  align-items: center;
}

.timeline .header .tabs .tab {
  font-weight: 700;
  color: rgb(139, 155, 172);
  border-bottom: 2px solid transparent;
  transition: all 300ms ease-in-out;
  margin-left: 1.75rem;
  padding-bottom: 1rem;
  padding-top: 1rem;
}

.timeline .header .tabs .tab:first-child {
  margin-left: 0;
}

.timeline .header .tabs .tab.active,
.timeline .header .tabs .tab:hover {
  text-decoration: none;
  color: rgb(46, 68, 87);
}

.timeline .header .tabs .tab.active {
  border-color: var(--xpl-color-secondary-lm);
}

.timeline h4 {
  font-size: 1.25rem;
  line-height: 1.75rem;
  color: #2e4457;
  font-weight: 300;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #cdd7e2;
}

.timeline .timeline-day .day {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1rem;
  color: #697c86;
  margin-bottom: 1rem;
  margin-top: 1.5rem;
}

.timeline .timeline-day .card {
  margin-bottom: 0.75rem;
  word-break: break-word;
  // box-shadow: 0 2px 5px 0 rgba(217, 231, 240, 0.5);
}

.timeline .timeline-day .card.hoverable {
  cursor: pointer;
}

.timeline .timeline-day .card .card-body {
  padding: 1rem;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
}

.timeline .timeline-day .card .card-footer .one-off {
  font-size: 0.75rem;
  line-height: 1.67;
  color: rgb(29, 54, 75);
}

.timeline .timeline-day .card .card-footer.one-off {
  padding: 0;
}

.timeline .timeline-day .card .card-footer .one-off h6 {
  font-size: 0.875rem;
  font-weight: bold;
  color: rgb(29, 54, 75);
  margin-bottom: 0.75rem;
}

.timeline .timeline-day .card .card-footer .metric {
  padding-left: 3rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  color: rgb(61, 71, 82);
  border-bottom: 1px solid white;
}

.timeline .timeline-day .card .card-footer .metric:last-child {
  border-bottom: none;
}

.timeline .timeline-day .card .card-footer .metric img {
  width: 1.125rem;
  height: 1.125rem;
  flex-shrink: 0;
  flex-grow: 0;
  margin-right: 0.5rem;
}

.timeline .timeline-day .card .card-body .item-header {
  width: 100%;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  font-size: 0.875rem;
  line-height: 1rem;
  color: rgb(29, 54, 75);
}

.timeline .timeline-day .card .card-body .item-header.task {
  cursor: pointer;
}

.timeline .timeline-day .card .card-body .item-header .small.text-muted {
  margin-top: 0.25rem;
}

.timeline .timeline-day .card .card-body .item-header .assignee {
  margin-left: auto;
}

.timeline .timeline-day .card .card-body .item-header :deep(xpl-icon) {
  margin-right: 1rem;
  color: rgb(217, 231, 240);
}

.timeline .timeline-day .card .card-body .item-header img {
  width: 1rem;
  height: 1rem;
  flex-grow: 0;
  flex-shrink: 0;
  margin-right: 1rem;
  display: block;
}

.timeline .timeline-day .card .card-body .item-arrow {
  margin-left: auto;
}

.timeline .timeline-day .card .card-body .item-arrow :deep(xpl-icon) {
  display: block;
  color: rgb(205, 215, 226);
  cursor: pointer;
}

.timeline .timeline-day .card .card-body + .card-footer {
  border-top: none;
}

.timeline .timeline-day .card .card-footer {
  padding: 0;
  padding-top: 0.875rem;
  padding-left: 3rem;
  background-color: var(--xpl-color-background-lm);
  font-size: 0.75rem;
  color: rgb(97, 112, 128);
}

.timeline .timeline-day .card .card-footer .row {
  margin: 0;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  line-height: 1.25rem;
  margin-bottom: 0.25rem;
}

.timeline .timeline-day .card .card-footer .row .title {
  font-weight: 700;
  color: #617080;
  min-width: 6rem;
  width: 6rem;
  margin-right: 0.5rem;
}

.search-bar {
  position: relative;
  width: 100%;
  margin-bottom: 1.5rem;
}

.search-bar input {
  width: 100%;
  padding: 0.75rem;
  padding-left: 2.25rem;
  border: 1px solid #e9f1f6;
  background-color: rgba(255, 255, 255, 0.5);
}

.search-bar :deep(xpl-icon) {
  position: absolute;
  color: #8b9bac;
  top: 0.8125rem;
  left: 0.75rem;
}

.search-bar input::-webkit-input-placeholder {
  color: #617080;
}
.search-bar input::-moz-placeholder {
  color: #617080;
}
.search-bar input:-ms-input-placeholder {
  color: #617080;
}
.search-bar input:-moz-placeholder {
  color: #617080;
}

.no-timeline {
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  font-size: 0.875rem;
  color: #617080;
  text-align: center;
}

.no-timeline img {
  width: 15rem;
  display: block;
  margin-bottom: 0.5rem;
}

.card {
  // box-shadow: 0 1px 0 0 rgba(217, 231, 240, 0.5);
  background-color: rgb(255, 255, 255);
  border: solid 1px rgb(217, 231, 240);
  margin-bottom: 1.5rem;
}

.card .card-header a {
  font-size: 0.875rem;
  color: rgb(46, 68, 87);
}

.card .card-body h6 {
  font-size: 1.125rem;
  color: rgb(46, 68, 87);
}

.card .card-body .dropdown {
  margin-top: 6px;
}

.card .card-body .label {
  font-size: 0.75rem;
  color: rgb(97, 112, 128);
  margin-bottom: 0.25rem;
}

.card .card-body .data {
  font-size: 0.875rem;
  color: rgb(0, 21, 42);
  margin-bottom: 0.875rem;
}

.card .card-body .data.phone-data {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.card .card-body .title {
  font-size: 0.75rem;
  font-weight: bold;
  color: rgb(61, 71, 82);
  margin-bottom: 0.625rem;
  margin-top: 1.5rem;
}

.card.mindbody .title {
  margin-top: 0;
}

.card.mindbody .card-body .contact-detail {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  margin-top: 1.5rem;
}

.card.mindbody .card-body .contact-detail:first-child {
  margin-top: 0;
}

.card {
  &.contact-card {
    margin-bottom: 0.5rem;
  }
}

.contact-card {
  border: none;
  h6 {
    color: #302d3b !important;
    font-size: 20px !important;
    font-weight: 600 !important;
  }
  .card-header {
    font-weight: 600 !important;
    color: #302d3b !important;
    font-size: 20px !important;
    padding-bottom: 0 !important;
    a {
      font-weight: 400;
    }
  }
  .check-icon {
    color: #24785d;
    width: 16px;
  }
  .cancel-icon {
    color: #c2210f;
    width: 16px;
  }
  .data {
    font-size: 1rem;
    color: rgb(0, 21, 42);
    font-weight: 500;
    margin-bottom: 1rem;
  }
}

.sidebar .card .card-body {
  padding-left: 1rem;
  padding-right: 1rem;
}

.container-create {
  position: relative;
}

.container-create .actions.dropdown-menu {
  display: flex;
  flex-direction: column;
  right: 0;
  left: unset;
}

.container-create .actions.dropdown-menu .dropdown-item[disabled] {
  color: var(--xpl-color-gray-600);
  background: white;
  cursor: not-allowed;
}

.container-create .actions.dropdown-menu .dropdown-item {
  cursor: pointer;
}

.create-button {
  padding: 0.625rem;
}

.create-button div {
  width: 1.25rem;
  height: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 0.25rem;
  font-size: 1rem;
}

.subscriptions {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  .sub-status {
    display: flex;
    align-items: center;
    gap: 4px;
    span {
      font-weight: 500;
      font-size: 14px;
    }
  }
}

.tab-buttons {
  display: flex;
  gap: 8px;
  border: 1px solid #e1e2e8;
  border-radius: 100px;
  padding: 8px;
  margin-top: 20px;
  margin-bottom: 20px;
}

.tab-button {
  min-width: 120px;
  border: none;
  border-radius: 9999px;
  padding: 0.5rem 1.25rem;
  background-color: white;
  color: #302d3b;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.3s,
    color 0.3s;
}

.tab-button.active {
  background-color: #6923f4;
  color: white;
}

.section-title {
  position: relative;
  float: left;
  font-size: 20px;
  font-weight: 600;
  color: #302d3b;
  margin-top: 1.5rem;
}

.icon {
  color: #000;
  width: 1rem;
  height: 1rem;
}
</style>
