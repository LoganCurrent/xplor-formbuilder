<template>
  <!--  <div class="row">-->
  <!--    <span class="title">{{ step.name }}</span>-->
  <!--    <div>-->
  <!--      <div class="disable-caps">-->
  <!--        {{ step.default.option | countComponent(step.default.value) }}-->
  <!--      </div>-->
  <!--    </div>-->
  <!--  </div>-->
  <div>
    <!-- Has A Membership MT -->
    <div
      v-if="condition.condition.uuid === '0567f82c-bd39-4850-b4f0-715fe8c8009d'"
    >
      <div class="row">
        <span class="title">Customers Who Have / Do Not Have?</span>
        <div class="disable-caps" v-if="condition.has_memberships">
          Have the following
        </div>
        <div class="disable-caps" v-if="!condition.has_memberships">
          Does not have the following
        </div>
      </div>
      <div class="row">
        <span class="title">Which Memberships?</span>
        <div class="disable-caps" v-if="condition.all_memberships">
          All Membership(s)
        </div>
        <div class="disable-caps" v-if="!condition.all_memberships">
          Specific Membership(s)
        </div>
      </div>
      <div v-if="!condition.all_memberships" class="row">
        <span class="title">Which Membership Types?</span>
        <div
          class="disable-caps"
          v-if="condition.membership_type_option === 'any'"
        >
          All membership types
        </div>
        <div v-if="condition.membership_type_option === 'specific'">
          <div
            v-if="condition.membership_type_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.membership_type_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="membership in condition.membership_types"
            :key="membership.id"
          >
            <div class="disable-caps">
              {{ membership.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_memberships" class="row">
        <span class="title disable-caps">Which Membership Status(es)?</span>
        <div
          class="disable-caps"
          v-if="condition.membership_status_option === 'any'"
        >
          All membership statuses
        </div>
        <div v-if="condition.membership_status_option === 'specific'">
          <div
            v-if="condition.membership_status_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.membership_status_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="status in condition.membership_statuses" :key="status.id">
            <div class="disable-caps">{{ status.name }}</div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_memberships" class="row">
        <span class="title">When Did They Start Their Membership?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.membership_start_filter,
              condition.membership_start_value
            )
          }}
        </div>
      </div>
      <div v-if="!condition.all_memberships" class="row">
        <span class="title disable-caps">Membership Purchase Location</span>
        <div
          class="disable-caps"
          v-if="
            condition.selected_purchase_location_option === 'any' ||
            !condition.selected_purchase_location_option
          "
        >
          Any location in my account
        </div>
        <div v-if="condition.selected_purchase_location_option === 'specific'">
          <div
            v-if="condition.selected_purchase_location_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.selected_purchase_location_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="location in condition.selected_purchase_locations"
            :key="location.id"
          >
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- Home Location MT -->
    <div
      v-else-if="
        condition.condition.uuid === 'e3d9c44d-a03c-4979-8a35-89c8003b2fb8'
      "
    >
      <div class="row">
        <span class="title">Which Home Location?</span>
        <div>
          <div v-if="condition.exclusion === 'any'" class="disable-caps">
            Any of the following:
          </div>
          <div v-if="condition.exclusion === 'except'" class="disable-caps">
            Any except the following:
          </div>
          <div v-for="location in condition.locations" :key="location.id">
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- Milestone Visits MT -->
    <div
      v-else-if="
        condition.condition.uuid === '5005b33e-6ea6-45fc-affd-4b2f184efebf'
      "
    >
      <div class="row">
        <span class="title">How Many Visits?</span>
        <div class="disable-caps">
          {{
            countComponent(
              condition.comparison,
              condition.first_bound,
              condition.second_bound,
              'visits'
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title disable-caps">At Which Location(s)?</span>
        <div class="disable-caps" v-if="condition.option === 'any'">
          Any location in my account
        </div>
        <div v-if="condition.option === 'specific'">
          <div v-if="condition.exclusion === 'any'" class="disable-caps">
            Any of the following:
          </div>
          <div v-if="condition.exclusion === 'except'" class="disable-caps">
            Any except the following:
          </div>
          <div v-for="location in condition.locations" :key="location.id">
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
      <div class="row">
        <span class="title">What Is Their Home Location?</span>
        <div class="disable-caps" v-if="condition.home_option === 'any'">
          Any location in my account
        </div>
        <div v-if="condition.home_option === 'specific'">
          <div v-if="condition.home_exclusion === 'any'" class="disable-caps">
            Any of the following:
          </div>
          <div
            v-if="condition.home_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="location in condition.home_locations" :key="location.id">
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- Number Of Visits MT -->
    <div
      v-else-if="
        condition.condition.uuid === '6696ed9d-bacc-445e-a8fa-0866201ad53f'
      "
    >
      <div class="row">
        <span class="title">How Many Visits?</span>
        <div class="disable-caps">
          {{
            countComponent(
              condition.count_comparison,
              condition.first_bound,
              condition.second_bound,
              'visits'
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title">When Did These Visits Occur?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.first_visit_comparison,
              condition.first_visit_value,
              (hasSinceEntering = true)
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title">What Types Of Visits Does This Count?</span>
        <div class="disable-caps" v-if="condition.all_first_visits">
          All visits
        </div>
        <div class="disable-caps" v-if="!condition.all_first_visits">
          Specific visits
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Name(s)?</span>
        <div class="disable-caps" v-if="condition.class_name_option === 'any'">
          All class names
        </div>
        <div v-if="condition.class_name_option === 'specific'">
          <div
            v-if="condition.class_name_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_name_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="class_name in condition.class_names" :key="class_name.id">
            <div class="disable-caps">
              {{ class_name.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Payment Option(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.payment_option_option === 'any'"
        >
          All payment options
        </div>
        <div v-if="condition.payment_option_option === 'specific'">
          <div
            v-if="
              condition.membership_option_exclusion === 'any' &&
              condition.membership_types_checked
            "
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="
              condition.membership_option_exclusion === 'except' &&
              condition.membership_types_checked
            "
            class="disable-caps"
          >
            Any except the following:
          </div>
          <template v-if="condition.membership_types_checked">
            <div
              v-for="membership in condition.membership_options"
              :key="membership.id"
            >
              <div class="disable-caps">
                {{ membership.name }}
              </div>
            </div>
          </template>
          <div
            v-if="
              condition.credit_option_exclusion === 'any' &&
              condition.credit_types_checked
            "
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="
              condition.credit_option_exclusion === 'except' &&
              condition.credit_types_checked
            "
            class="disable-caps"
          >
            Any except the following:
          </div>
          <template v-if="condition.credit_types_checked">
            <div v-for="credit in condition.credit_options" :key="credit.id">
              <div class="disable-caps">{{ credit.name }}</div>
            </div>
          </template>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Instructor(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.class_instructor_option === 'any'"
        >
          All class instructors
        </div>
        <div v-if="condition.class_instructor_option === 'specific'">
          <div
            v-if="condition.class_instructor_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_instructor_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="instructor in condition.class_instructors"
            :key="instructor.id"
          >
            <div class="disable-caps">
              {{ instructor.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Time(s)?</span>
        <div class="disable-caps" v-if="condition.class_time_option === 'any'">
          All class times
        </div>
        <div v-if="condition.class_time_option === 'specific'">
          <div
            v-if="condition.class_time_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_time_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="class_time in condition.class_times" :key="class_time.id">
            <div class="disable-caps">
              {{ formatMTClassTime(class_time.name) }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Visit Status(es)?</span>
        <div
          class="disable-caps"
          v-if="condition.visit_status_option === 'any'"
        >
          All visit statuses
        </div>
        <div v-if="condition.visit_status_option === 'specific'">
          <div
            v-if="condition.visit_status_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.visit_status_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="status in condition.visit_statuses" :key="status.id">
            <div class="disable-caps">{{ status.name }}</div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Visit Location(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.visit_location_option === 'any'"
        >
          Any location in my account
        </div>
        <div v-if="condition.visit_location_option === 'specific'">
          <div
            v-if="condition.visit_location_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.visit_location_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="location in condition.visit_locations" :key="location.id">
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- Last Visit MT -->
    <div
      v-else-if="
        condition.condition.uuid === 'a037768c-a9cd-4250-abbe-062d27e1b78c'
      "
    >
      <div class="row">
        <span class="title">What Are You Looking For?</span>
        <div class="disable-caps" v-if="condition.visit_only">
          Last Visit Only
        </div>
        <div class="disable-caps" v-if="!condition.visit_only">
          Last Interaction (Visit or Purchase)
        </div>
      </div>
      <div class="row">
        <span class="title">When Was Their Last Visit Or Interaction?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.timeframe_comparison,
              condition.timeframe_value
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title"
          >Was Their Last Visit Any Type Or A Specific Type?</span
        >
        <div class="disable-caps" v-if="condition.include_all_visits">
          All visit types
        </div>
        <div class="disable-caps" v-if="!condition.include_all_visits">
          Specific type of visits
        </div>
      </div>
      <div v-if="!condition.include_all_visits" class="row">
        <span class="title disable-caps">Which Payment Option(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.payment_option_option === 'any'"
        >
          All payment options
        </div>
        <div v-if="condition.payment_option_option === 'specific'">
          <div
            v-if="
              condition.membership_option_exclusion === 'any' &&
              condition.membership_types_checked
            "
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="
              condition.membership_option_exclusion === 'except' &&
              condition.membership_types_checked
            "
            class="disable-caps"
          >
            Any except the following:
          </div>
          <template v-if="condition.membership_types_checked">
            <div
              v-for="membership in condition.membership_options"
              :key="membership.id"
            >
              <div class="disable-caps">
                {{ membership.name }}
              </div>
            </div>
          </template>
          <div
            v-if="
              condition.credit_option_exclusion === 'any' &&
              condition.credit_types_checked
            "
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="
              condition.credit_option_exclusion === 'except' &&
              condition.credit_types_checked
            "
            class="disable-caps"
          >
            Any except the following:
          </div>
          <template v-if="condition.credit_types_checked">
            <div v-for="credit in condition.credit_options" :key="credit.id">
              <div class="disable-caps">{{ credit.name }}</div>
            </div>
          </template>
        </div>
      </div>
      <div v-if="!condition.include_all_visits" class="row">
        <span class="title">Where Was Their Last Visit Or Interaction?</span>
        <div
          class="disable-caps"
          v-if="condition.selected_home_option === 'any'"
        >
          Any location in my account
        </div>
        <div v-if="condition.selected_home_option === 'specific'">
          <div
            v-if="condition.selected_home_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.selected_home_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="location in condition.selected_home_locations"
            :key="location.id"
          >
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- Visits Remaining MT -->
    <div
      v-else-if="
        condition.condition.uuid === '744156da-5aed-409d-a2cb-6436ae3a6e04'
      "
    >
      <div class="row">
        <span class="title">Customers Who Have / Do Not Have?</span>
        <div v-if="condition.hasOwnProperty('has_visits_remaining')">
          <div class="disable-caps" v-if="condition.has_visits_remaining">
            Has visits remaining
          </div>
          <div class="disable-caps" v-if="!condition.has_visits_remaining">
            Does not have visits remaining
          </div>
        </div>
        <div v-else>
          <div class="disable-caps">Has visits remaining</div>
        </div>
      </div>
      <div class="row">
        <span class="title">How Many Visits Remaining?</span>
        <div class="disable-caps">
          {{
            countComponent(
              condition.comparison,
              condition.first_bound,
              condition.second_bound,
              'visits'
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title">Which Credit Packages?</span>
        <div class="disable-caps" v-if="condition.all_credit_packages">
          All credit packages
        </div>
        <div class="disable-caps" v-if="!condition.all_credit_packages">
          Specific credit package
        </div>
      </div>
      <div v-if="!condition.all_credit_packages" class="row">
        <span class="title disable-caps">Which Credit Package Type(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.credit_package_option === 'any'"
        >
          All credit packages
        </div>
        <div v-if="condition.credit_package_option === 'specific'">
          <div
            v-if="condition.credit_package_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.credit_package_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="credit_package in condition.credit_packages"
            :key="credit_package.id"
          >
            <div class="disable-caps">
              {{ credit_package.name }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- Finished A Credit Package MT -->
    <div
      v-else-if="
        condition.condition.uuid === '78b51a87-ca35-4132-8342-ae145b067fc3'
      "
    >
      <div class="row">
        <span class="title">When Did They Finish?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.finished_time_comparison,
              condition.finished_time_value
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title">Which Type Of Credit Package?</span>
        <div class="disable-caps" v-if="condition.all_credit_packages">
          All credit packages
        </div>
        <div class="disable-caps" v-if="!condition.all_credit_packages">
          Specific credit package
        </div>
      </div>
      <div v-if="!condition.all_credit_packages" class="row">
        <span class="title disable-caps">Which Credit Package?</span>
        <div
          class="disable-caps"
          v-if="condition.credit_package_option === 'any'"
        >
          All credit packages
        </div>
        <div v-if="condition.credit_package_option === 'specific'">
          <div
            v-if="condition.credit_package_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.credit_package_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="credit_package in condition.credit_packages"
            :key="credit_package.id"
          >
            <div class="disable-caps">
              {{ credit_package.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_credit_packages" class="row">
        <span class="title">How Long Did It Take Them To Finish?</span>
        <div class="disable-caps">
          {{
            countComponent(
              condition.finish_comparison,
              condition.finish_first_bound,
              condition.finish_second_bound,
              'days'
            )
          }}
        </div>
      </div>
      <div v-if="!condition.all_credit_packages" class="row">
        <span class="title disable-caps">Credit Package Purchase Location</span>
        <div
          class="disable-caps"
          v-if="
            condition.selected_purchase_location_option === 'any' ||
            !condition.selected_purchase_location_option
          "
        >
          Any location in my account
        </div>
        <div v-if="condition.selected_purchase_location_option === 'specific'">
          <div
            v-if="condition.selected_purchase_location_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.selected_purchase_location_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="location in condition.selected_purchase_locations"
            :key="location.id"
          >
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- Starts A Credit Package MT -->
    <div
      v-else-if="
        condition.condition.uuid === '928debf9-8856-41bf-8251-fbcb2776dd3c'
      "
    >
      <div class="row">
        <span class="title">When Did The Credit Package Start?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.credit_package_comparison,
              condition.credit_package_value
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title">Which Type Of Credit Package(s)?</span>
        <div class="disable-caps" v-if="condition.all_credit_packages">
          All credit packages
        </div>
        <div class="disable-caps" v-if="!condition.all_credit_packages">
          Specific credit package
        </div>
      </div>
      <div v-if="!condition.all_credit_packages" class="row">
        <span class="title disable-caps">Which Credit Package?</span>
        <div
          class="disable-caps"
          v-if="condition.credit_package_option === 'any'"
        >
          All credit packages
        </div>
        <div v-if="condition.credit_package_option === 'specific'">
          <div
            v-if="condition.credit_package_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.credit_package_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="credit_package in condition.credit_packages"
            :key="credit_package.id"
          >
            <div class="disable-caps">
              {{ credit_package.name }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- Has A Tag MT -->
    <div
      v-else-if="
        condition.condition.uuid === '4d0702b6-53b4-4e51-ade3-dc9983c635ab'
      "
    >
      <div class="row">
        <span class="title">Customers Who Have / Do Not Have?</span>
        <div class="disable-caps" v-if="condition.have_tags">
          Have the following
        </div>
        <div class="disable-caps" v-if="!condition.have_tags">
          Does not have the following
        </div>
      </div>
      <div class="row">
        <span class="title disable-caps">Which Tag?</span>
        <div v-if="condition.tag_option === 'specific'">
          <div v-if="condition.tag_exclusion === 'any'" class="disable-caps">
            Any of the following:
          </div>
          <div v-if="condition.tag_exclusion === 'except'" class="disable-caps">
            Any except the following:
          </div>
          <div v-for="tag in condition.tags" :key="tag.id">
            <div class="disable-caps">{{ tag.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- Membership Cancelled MT -->
    <div
      v-else-if="
        condition.condition.uuid === 'af56f4ee-3104-4e12-9ef4-00b0cda467cd'
      "
    >
      <div class="row">
        <span class="title">When Was The Membership Cancelled?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.cancellation_comparison,
              condition.cancellation_value,
              (hasSinceEntering = true)
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title">Which Memberships?</span>
        <div class="disable-caps" v-if="condition.all_memberships">
          All Membership(s)
        </div>
        <div class="disable-caps" v-if="!condition.all_memberships">
          Specific Membership(s)
        </div>
      </div>
      <div v-if="!condition.all_memberships" class="row">
        <span class="title">Which Membership Types?</span>
        <div
          class="disable-caps"
          v-if="condition.membership_type_option === 'any'"
        >
          All membership types
        </div>
        <div v-if="condition.membership_type_option === 'specific'">
          <div
            v-if="condition.membership_type_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.membership_type_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="membership in condition.membership_types"
            :key="membership.id"
          >
            <div class="disable-caps">
              {{ membership.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_memberships" class="row">
        <span class="title disable-caps">Which Membership Status(es)?</span>
        <div
          class="disable-caps"
          v-if="condition.membership_status_option === 'any'"
        >
          All membership statuses
        </div>
        <div v-if="condition.membership_status_option === 'specific'">
          <div
            v-if="condition.membership_status_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.membership_status_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="status in condition.membership_statuses" :key="status.id">
            <div class="disable-caps">{{ status.name }}</div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_memberships" class="row">
        <span class="title">When Did They Start Their Membership?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.membership_start_comparison,
              condition.membership_start_value,
              (hasSinceEntering = true)
            )
          }}
        </div>
      </div>
    </div>
    <!-- First Visit MT -->
    <div
      v-else-if="
        condition.condition.uuid === '5898fb00-771c-44b8-b8f0-0a0f7da1fbc6'
      "
    >
      <div class="row">
        <span class="title">When Did The Visit Occur?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.first_visit_comparison,
              condition.first_visit_value
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title">Which Visits?</span>
        <div class="disable-caps" v-if="condition.all_first_visits">
          All visits
        </div>
        <div class="disable-caps" v-if="!condition.all_first_visits">
          Specific visits
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Name(s)?</span>
        <div class="disable-caps" v-if="condition.class_name_option === 'any'">
          All class names
        </div>
        <div v-if="condition.class_name_option === 'specific'">
          <div
            v-if="condition.class_name_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_name_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="class_name in condition.class_names" :key="class_name.id">
            <div class="disable-caps">
              {{ class_name.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Payment Option(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.payment_option_option === 'any'"
        >
          All payment options
        </div>
        <div v-if="condition.payment_option_option === 'specific'">
          <div
            v-if="
              condition.membership_option_exclusion === 'any' &&
              condition.membership_types_checked
            "
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="
              condition.membership_option_exclusion === 'except' &&
              condition.membership_types_checked
            "
            class="disable-caps"
          >
            Any except the following:
          </div>
          <template v-if="condition.membership_types_checked">
            <div
              v-for="membership in condition.membership_options"
              :key="membership.id"
            >
              <div class="disable-caps">
                {{ membership.name }}
              </div>
            </div>
          </template>
          <div
            v-if="
              condition.credit_option_exclusion === 'any' &&
              condition.credit_types_checked
            "
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="
              condition.credit_option_exclusion === 'except' &&
              condition.credit_types_checked
            "
            class="disable-caps"
          >
            Any except the following:
          </div>
          <template v-if="condition.credit_types_checked">
            <div v-for="credit in condition.credit_options" :key="credit.id">
              <div class="disable-caps">{{ credit.name }}</div>
            </div>
          </template>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Instructor(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.class_instructor_option === 'any'"
        >
          All class instructors
        </div>
        <div v-if="condition.class_instructor_option === 'specific'">
          <div
            v-if="condition.class_instructor_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_instructor_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="instructor in condition.class_instructors"
            :key="instructor.id"
          >
            <div class="disable-caps">
              {{ instructor.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Time(s)?</span>
        <div class="disable-caps" v-if="condition.class_time_option === 'any'">
          All class times
        </div>
        <div v-if="condition.class_time_option === 'specific'">
          <div
            v-if="condition.class_time_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_time_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="class_time in condition.class_times" :key="class_time.id">
            <div class="disable-caps">
              {{ formatMTClassTime(class_time.name) }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- New Profile in MarianaTek MT -->
    <div
      v-else-if="
        condition.condition.uuid === 'a59c23dc-9207-4690-887e-563af43188e8'
      "
    >
      <div class="row">
        <span class="title">When Was The Profile Created?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.profile_creation_comparison,
              condition.profile_creation_value
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title disable-caps">What Is Their Home Location?</span>
        <div class="disable-caps" v-if="condition.home_option === 'any'">
          Any location in my account
        </div>
        <div v-if="condition.home_option === 'specific'">
          <div v-if="condition.home_exclusion === 'any'" class="disable-caps">
            Any of the following:
          </div>
          <div
            v-if="condition.home_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="location in condition.home_locations" :key="location.id">
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- Credit Package Expiration MT -->
    <div
      v-else-if="
        condition.condition.uuid === 'ce919016-7dd9-4c50-97d4-64fe6d03f9d2'
      "
    >
      <div class="row">
        <span class="title">When Was The Expiration Date?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.expiration_comparison,
              condition.expiration_value
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title disable-caps">Which Credit Package(s)?</span>
        <div class="disable-caps" v-if="condition.all_credit_packages">
          All credit packages
        </div>
        <div class="disable-caps" v-if="!condition.all_credit_packages">
          Specific credit package
        </div>
      </div>
      <div v-if="!condition.all_credit_packages" class="row">
        <span class="title disable-caps">Which Credit Package?</span>
        <div
          class="disable-caps"
          v-if="condition.credit_package_option === 'any'"
        >
          All credit packages
        </div>
        <div v-if="condition.credit_package_option === 'specific'">
          <div
            v-if="condition.credit_package_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.credit_package_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="credit_package in condition.credit_packages"
            :key="credit_package.id"
          >
            <div class="disable-caps">
              {{ credit_package.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_credit_packages" class="row">
        <span class="title">How Many Classes Were Left When It Expired?</span>
        <div class="disable-caps">
          {{
            countComponent(
              condition.finish_comparison,
              condition.finish_first_bound,
              condition.finish_second_bound,
              'classes'
            )
          }}
        </div>
      </div>
    </div>
    <!-- Membership Expiration MT -->
    <div
      v-else-if="
        condition.condition.uuid === '253360f9-ec87-4ee4-8067-1b3f75007acf'
      "
    >
      <div class="row">
        <span class="title">When Was The Expiration Date?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.expiration_comparison,
              condition.expiration_value,
              (hasSinceEntering = true)
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title disable-caps">Which Membership(s)?</span>
        <div class="disable-caps" v-if="condition.all_memberships">
          All memberships
        </div>
        <div class="disable-caps" v-if="!condition.all_memberships">
          Specific membership(s)
        </div>
      </div>
      <div v-if="!condition.all_memberships" class="row">
        <span class="title disable-caps">Which Type Of Membership?</span>
        <div
          class="disable-caps"
          v-if="condition.membership_type_option === 'any'"
        >
          All memberships
        </div>
        <div v-if="condition.membership_type_option === 'specific'">
          <div
            v-if="condition.membership_type_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.membership_type_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="membership in condition.membership_types"
            :key="membership.id"
          >
            <div class="disable-caps">
              {{ membership.name }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- Future Reservation MT -->
    <div
      v-else-if="
        condition.condition.uuid === '88d36c7a-5151-4e3d-9528-13007b0c5d4e'
      "
    >
      <div class="row">
        <span class="title">Customers Who Have / Do Not Have?</span>
        <div v-if="condition.hasOwnProperty('has_future_reservation')">
          <div class="disable-caps" v-if="condition.has_future_reservation">
            Has a future visit
          </div>
          <div class="disable-caps" v-if="!condition.has_future_reservation">
            Does not have a future visit
          </div>
        </div>
        <div v-else>
          <div class="disable-caps">Has a future visit</div>
        </div>
      </div>
      <div class="row">
        <span class="title">What Are You Looking For?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.first_visit_comparison,
              condition.first_visit_value,
              (hasSinceEntering = true)
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title disable-caps">Which Visit(s)?</span>
        <div class="disable-caps" v-if="condition.all_first_visits">
          All visits
        </div>
        <div class="disable-caps" v-if="!condition.all_first_visits">
          Specific visits
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Name(s)?</span>
        <div class="disable-caps" v-if="condition.class_name_option === 'any'">
          All class names
        </div>
        <div v-if="condition.class_name_option === 'specific'">
          <div
            v-if="condition.class_name_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_name_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="class_name in condition.class_names" :key="class_name.id">
            <div class="disable-caps">
              {{ class_name.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Payment Option(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.payment_option_option === 'any'"
        >
          All payment options
        </div>
        <div v-if="condition.payment_option_option === 'specific'">
          <div
            v-if="
              condition.membership_option_exclusion === 'any' &&
              condition.membership_types_checked
            "
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="
              condition.membership_option_exclusion === 'except' &&
              condition.membership_types_checked
            "
            class="disable-caps"
          >
            Any except the following:
          </div>
          <template v-if="condition.membership_types_checked">
            <div
              v-for="membership in condition.membership_options"
              :key="membership.id"
            >
              <div class="disable-caps">
                {{ membership.name }}
              </div>
            </div>
          </template>
          <div
            v-if="
              condition.credit_option_exclusion === 'any' &&
              condition.credit_types_checked
            "
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="
              condition.credit_option_exclusion === 'except' &&
              condition.credit_types_checked
            "
            class="disable-caps"
          >
            Any except the following:
          </div>
          <template v-if="condition.credit_types_checked">
            <div v-for="credit in condition.credit_options" :key="credit.id">
              <div class="disable-caps">{{ credit.name }}</div>
            </div>
          </template>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Instructor(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.class_instructor_option === 'any'"
        >
          All class instructors
        </div>
        <div v-if="condition.class_instructor_option === 'specific'">
          <div
            v-if="condition.class_instructor_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_instructor_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="instructor in condition.class_instructors"
            :key="instructor.id"
          >
            <div class="disable-caps">
              {{ instructor.name }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Class Time(s)?</span>
        <div class="disable-caps" v-if="condition.class_time_option === 'any'">
          All class times
        </div>
        <div v-if="condition.class_time_option === 'specific'">
          <div
            v-if="condition.class_time_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.class_time_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="class_time in condition.class_times" :key="class_time.id">
            <div class="disable-caps">
              {{ formatMTClassTime(class_time.name) }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps">Which Visit Location(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.visit_location_option === 'any'"
        >
          Any location in my account
        </div>
        <div v-if="condition.visit_location_option === 'specific'">
          <div
            v-if="condition.visit_location_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.visit_location_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="location in condition.visit_locations" :key="location.id">
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_first_visits" class="row">
        <span class="title disable-caps"
          >Only Include First Reservation Ever?</span
        >
        <div class="disable-caps" v-if="condition.first_visit_option">Yes</div>
        <div class="disable-caps" v-if="!condition.first_visit_option">No</div>
      </div>
    </div>
    <!-- Made A Purchase MT -->
    <div
      v-else-if="
        condition.condition.uuid === '37a361cc-ded7-48b6-9d70-1c4b7aa08284'
      "
    >
      <div class="row">
        <span class="title">Customers Who Purchased / Did Not Purchase?</span>
        <div class="disable-caps" v-if="condition.all_made_purchase">
          Purchased the following
        </div>
        <div class="disable-caps" v-if="!condition.all_made_purchase">
          Did not purchase the following
        </div>
      </div>
      <div class="row">
        <span class="title">When Was The Purchase Made?</span>
        <div class="disable-caps">
          {{
            timeComponent(
              condition.purchase_comparison,
              condition.purchase_value,
              (hasSinceEntering = true)
            )
          }}
        </div>
      </div>
      <div class="row">
        <span class="title disable-caps">Which Purchase(s)?</span>
        <div class="disable-caps" v-if="condition.all_purchase_types">
          All purchases
        </div>
        <div class="disable-caps" v-if="!condition.all_purchase_types">
          Specific purchases
        </div>
      </div>
      <div v-if="!condition.all_purchase_types" class="row">
        <span class="title disable-caps">Which Type Of Purchase?</span>
        <div class="disable-caps" v-if="condition.purchase_option === 'any'">
          All purchases
        </div>
        <div v-if="condition.purchase_option === 'specific'">
          <div
            v-if="condition.purchase_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.purchase_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div v-for="purchase in condition.purchases" :key="purchase.id">
            <div class="disable-caps">{{ purchase.name }}</div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_purchase_types" class="row">
        <span class="title disable-caps">Which Purchase Category?</span>
        <div
          class="disable-caps"
          v-if="condition.purchase_category_option === 'any'"
        >
          All categories
        </div>
        <div v-if="condition.purchase_category_option === 'specific'">
          <div
            v-if="condition.purchase_category_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.purchase_category_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="category in condition.purchase_categories"
            :key="category.id"
          >
            <div class="disable-caps">{{ category.name }}</div>
          </div>
        </div>
      </div>
      <div v-if="!condition.all_purchase_types" class="row">
        <span class="title disable-caps">Which Purchase Location(s)?</span>
        <div
          class="disable-caps"
          v-if="condition.purchase_location_option === 'any'"
        >
          Any location in my account
        </div>
        <div v-if="condition.purchase_location_option === 'specific'">
          <div
            v-if="condition.purchase_location_exclusion === 'any'"
            class="disable-caps"
          >
            Any of the following:
          </div>
          <div
            v-if="condition.purchase_location_exclusion === 'except'"
            class="disable-caps"
          >
            Any except the following:
          </div>
          <div
            v-for="location in condition.purchase_locations"
            :key="location.id"
          >
            <div class="disable-caps">{{ location.name }}</div>
          </div>
        </div>
      </div>
    </div>
    <!-- BB standard conditions -->
    <div
      class="row"
      v-else-if="
        condition.selected_genders && condition.selected_genders.length
      "
    >
      <span class="title">Genders:</span>
      <div>
        <div v-for="g in condition.selected_genders" :key="g.gender">
          {{ g.gender }}
        </div>
      </div>
    </div>
    <div class="row" v-else-if="condition.timeframe">
      <span class="title">Time Frame:</span>
      <div>
        <div class="disable-caps">
          <span v-if="condition.timeframe === 'all'">{{
            timeFrame(condition.timeframe)
          }}</span>
          <span v-if="condition.timeframe === 'relative_future'">
            {{
              condition.comparison === 'more'
                ? 'At least'
                : condition.comparison
            }}
            {{ condition.relative_days }} Days
            {{
              condition.comparison === 'more'
                ? 'from now'
                : timeFrame(condition.timeframe)
            }}
          </span>
          <span v-if="condition.timeframe === 'more'">
            Within the next {{ condition.relative_days }} day{{
              condition.relative_days > 1 ? 's' : ''
            }}
          </span>
          <span v-if="condition.timeframe === 'exactly'">
            Exactly {{ condition.relative_days }} day{{
              condition.relative_days > 1 ? 's' : ''
            }}
            from now
          </span>
          <span v-if="condition.timeframe === 'absolute'">
            {{ condition.comparison || condition.comparison_date }}
            <span v-if="condition.start_date">{{
              $filters.humanDate(condition.start_date, false)
            }}</span>
            <span v-if="condition.end_date">
              and {{ $filters.humanDate(condition.end_date, false) }}</span
            >
            <span v-if="condition.start_date_day && condition.start_date_month"
              >{{ condition.start_date_month }}
              {{ condition.start_date_day }}</span
            >
            <span v-if="condition.end_date_day && condition.end_date_month">
              and {{ condition.end_date_month }}
              {{ condition.end_date_day }}</span
            >
          </span>
          <span v-if="condition.timeframe === 'relative'">
            {{ condition.comparison }}
            <span v-if="condition.comparison === 'more'">than</span>
            <span v-if="condition.comparison === 'within'">the last</span>
            {{ condition.relative_days }} days
            <span v-if="condition.comparison !== 'within'">ago</span>
          </span>
          <span v-if="condition.timeframe === 'entering_campaign'">{{
            timeFrame(condition.timeframe)
          }}</span>
          <span v-if="condition.timeFrame === 'future'">In The Future</span>
        </div>
      </div>
    </div>

    <div class="row" v-else-if="condition.hasOwnProperty('is_unsubscribed')">
      <span class="title">Unsubscribed</span>
      <div>{{ condition.is_unsubscribed ? 'Yes' : 'No' }}</div>
    </div>

    <div v-else-if="condition.form">
      <div class="row">
        <span class="title">Form:</span>
        <div>{{ condition.form.name }}</div>
      </div>

      <div class="row" v-if="condition.field">
        <span class="title">Field:</span>
        <div>{{ condition.field.label }}</div>
      </div>
    </div>

    <div v-else-if="condition.hasOwnProperty('in_segment')">
      <div class="row">
        <span class="title">In Segments:</span>
        <div>{{ condition.in_segment ? 'Yes' : 'No' }}</div>
      </div>
      <div
        class="row"
        v-if="condition.selected_segments && condition.selected_segments.length"
      >
        <span class="title">Segments:</span>
        <div>
          <div v-for="s in condition.selected_segments" :key="s.id">
            {{ s.name }}
          </div>
        </div>
      </div>
    </div>

    <div
      v-else-if="
        condition.condition.uuid === '9ebf3698-2407-4d70-97f1-afa09adddac9'
      "
    >
      <div
        class="row"
        v-if="
          condition.condition.uuid === '9ebf3698-2407-4d70-97f1-afa09adddac9'
        "
      >
        <span class="title">Interaction</span>
        <div>
          {{ condition.interacted ? 'Has Interacted' : 'Has Not Interacted' }}
        </div>
      </div>
      <div
        class="row"
        v-if="
          condition.condition.uuid === '9ebf3698-2407-4d70-97f1-afa09adddac9' &&
          condition.action
        "
      >
        <span class="title">Action</span>
        <div>{{ condition.action }}</div>
      </div>
      <div
        class="row"
        v-if="
          condition.condition.uuid === '9ebf3698-2407-4d70-97f1-afa09adddac9' &&
          condition.filtering === 'all'
        "
      >
        <span class="title">Filtering</span>
        <div>All Emails</div>
      </div>
      <div
        class="row"
        v-if="
          condition.condition.uuid === '9ebf3698-2407-4d70-97f1-afa09adddac9' &&
          condition.filtering === 'specific'
        "
      >
        <span class="title">Filtered</span>
        <div>
          <div v-for="email in condition.emails" :key="email.uuid">
            {{ email.name }}
          </div>
        </div>
      </div>
    </div>
    <div v-else>(no summary yet)</div>
  </div>
</template>

<script>
import moment from 'moment';
import formatMTClassTime from '../../MarianaTek/utils/formatMTClassTime';

export default {
  name: 'BrandBotSummary',
  props: ['condition'],

  methods: {
    formatMTClassTime,
    timeFrame(value) {
      if (value === 'all') {
        return 'All Time';
      }

      if (value === 'entering_campaign') {
        return 'Since entering this campaign';
      }

      if (value === 'relative_future') {
        return 'From now';
      }

      return value;
    },
    countComponent(filter, boundOne, boundTwo, label) {
      if (filter === 'atLeast') {
        return `At least ${boundOne} ${label}`;
      }

      if (filter === 'lessThan') {
        return `Less than ${boundOne} ${label}`;
      }

      if (filter === 'exactly') {
        return `Exactly ${boundOne} ${label}`;
      }

      if (filter === 'between') {
        return `Between ${boundOne} and ${boundTwo} ${label}`;
      }

      return boundTwo;
    },
    timeComponent(option, value, hasSinceEntering) {
      if (option === 'withinTheNext') {
        return `Within the next ${value} days`;
      }

      if (option === 'atLeastFuture') {
        return `At least ${value} days in the future`;
      }

      if (option === 'exactlyFuture') {
        return `Exactly ${value} days in the future`;
      }

      if (option === 'sinceEntering' && hasSinceEntering) {
        return 'Since entering campaign';
      }

      if (option === 'withinTheLast') {
        return `Within the last ${value} days`;
      }

      if (option === 'atLeastPast') {
        return `At least ${value} days in the past`;
      }

      if (option === 'exactlyPast') {
        return `Exactly ${value} days in the past`;
      }

      if (option === 'before') {
        return `Before ${moment(value).format('MMM Do YYYY')}`;
      }

      if (option === 'after') {
        return `After ${moment(value).format('MMM Do YYYY')}`;
      }

      if (option === 'specificDate') {
        return `On ${moment(value).format('MMM Do YYYY')}`;
      }

      if (
        option === 'allTime' ||
        (option === 'sinceEntering' && !hasSinceEntering)
      ) {
        return 'All Time';
      }

      if (option === 'between') {
        return `From ${moment(value[0]).format('MMM Do YYYY')} to ${moment(value[1]).format('MMM Do YYYY')}`;
      }
      return option;
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'summary_item.scss';
</style>
