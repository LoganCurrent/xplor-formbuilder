<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="spacing">
      <YesNoComponent
        :id="1"
        :selection="hasSubscription"
        @update:selection="hasSubscription = $event"
        :currentlyOpen="currentlyOpen"
        :notEditState="!editedRule"
        :title="'Has or Does Not Have a Vimeo Subscription?'"
        :yesCopy="'Has'"
        :noCopy="'Has Not'"
        :descLabel="''"
        :yesSummary="'Has a Vimeo Subscription'"
        :noSummary="'Does not have a Vimeo Subcription'"
        :showLabel="false"
        :initiatesDropDown="false"
      />
      <TimeComponent
        :id="2"
        :currentlyOpen="currentlyOpen"
        :notEditState="!editedRule"
        :title="'When Did This Subscription Start?'"
        :futureLabel="'days'"
        :pastLabel="'days ago'"
        :absLabel="'days'"
        :showAbs="true"
        :showPast="true"
        :inDropDown="false"
        :selectedOption="timeframeComparison"
        @update:selectedOption="timeframeComparison = $event"
        :valueOne="timeframeValue"
        @update:valueOne="timeframeValue = $event"
        :goalList="goalList"
      />
      <div class="card-condition-border" @click="handleCurrentlyOpen(3)">
        <div
          :class="[
            'card-condition',
            currentlyOpen === 3 ? 'disable-hover-bg' : '',
          ]"
        >
          <div class="bb-row">
            <div class="bb-col" style="width: 50%">
              Which Product(s) is this Subscription for?
            </div>
            <div class="bb-col" v-if="currentlyOpen !== 3" style="width: 50%">
              <div v-if="specificProducts === 'any'">All products</div>
              <div
                v-if="
                  specificProducts === 'specific' &&
                  productExclusionOption === 'any' &&
                  selectedProducts.length
                "
              >
                Any of the following
              </div>
              <div
                v-if="
                  specificProducts === 'specific' &&
                  productExclusionOption === 'except' &&
                  selectedProducts.length
                "
              >
                Any products except the following
              </div>
              <template v-if="specificProducts === 'specific'">
                <div
                  v-for="result in productsFiltered"
                  :key="result.id"
                  class="result"
                >
                  {{ result.name }}
                </div>
              </template>
              <a
                v-if="selectedProducts.length > 2 && !expandedProducts"
                class="view-more-summary"
                @click.stop="expandedProducts = true"
                >View more</a
              >
              <a
                class="view-more-summary"
                @click.stop="expandedProducts = false"
                v-if="expandedProducts"
                >Collapse</a
              >
            </div>
          </div>
          <div class="option-body" v-if="currentlyOpen === 3" @click.stop>
            <ApolloChoicelist
              v-model="specificProducts"
              name="specific_products"
              :choices="[
                { label: 'Any products', value: 'any' },
                { label: 'Specific product(s)', value: 'specific' },
              ]"
            />
            <div class="desc-container" v-if="specificProducts === 'specific'">
              <SelectionOption
                :descLabel="'Any of the following products'"
                :filterOption="productExclusionOption"
                @update:filterOption="productExclusionOption = $event"
                :choice="selectedProducts"
                @update:choice="selectedProducts = $event"
                :options="products"
                :selectKey="'id'"
              />
            </div>
          </div>
        </div>
      </div>
      <div class="card-condition-border" @click="handleCurrentlyOpen(4)">
        <div
          :class="[
            'card-condition',
            currentlyOpen === 4 ? 'disable-hover-bg' : '',
          ]"
        >
          <div class="bb-row">
            <div class="bb-col" style="width: 50%">Which Statuse(s)?</div>
            <div class="bb-col" v-if="currentlyOpen !== 4" style="width: 50%">
              <div v-if="specificStatuses === 'any'">All statuses</div>
              <div
                v-if="
                  specificStatuses === 'specific' &&
                  statusExclusionOption === 'any' &&
                  selectedStatuses.length
                "
              >
                Any of the following
              </div>
              <div
                v-if="
                  specificStatuses === 'specific' &&
                  statusExclusionOption === 'except' &&
                  selectedStatuses.length
                "
              >
                Any statuses except the following
              </div>
              <template v-if="specificStatuses === 'specific'">
                <div
                  v-for="result in statusFiltered"
                  :key="result.id"
                  class="result"
                >
                  {{ result.name }}
                </div>
              </template>
              <a
                v-if="selectedStatuses.length > 2 && !expandedStatuses"
                class="view-more-summary"
                @click.stop="expandedStatuses = true"
                >View more</a
              >
              <a
                class="view-more-summary"
                @click.stop="expandedStatuses = false"
                v-if="expandedStatuses"
                >Collapse</a
              >
            </div>
          </div>
          <div class="option-body" v-if="currentlyOpen === 4" @click.stop>
            <ApolloChoicelist
              v-model="specificStatuses"
              name="specific_statuses"
              :choices="[
                { label: 'Any status', value: 'any' },
                { label: 'Specific statuse(s)', value: 'specific' },
              ]"
            />
            <div class="desc-container" v-if="specificStatuses === 'specific'">
              <SelectionOption
                :descLabel="'Any of the following statuses'"
                :filterOption="statusExclusionOption"
                @update:filterOption="statusExclusionOption = $event"
                :choice="selectedStatuses"
                @update:choice="selectedStatuses = $event"
                :options="statuses"
                :selectKey="'id'"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && !!cancelProps
      "
    />
    <div class="save-condition-container" v-else-if="showSaveButton">
      <span class="save-condition-btn bb-inline-block">
        <ApolloButton variant="primary" @click="commitCondition"
          >Save</ApolloButton
        ></span
      >
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import YesNoComponent from '../MarianaTek/Components/YesNoComponent.vue';
import TimeComponent from '../MarianaTek/Components/TimeComponent.vue';
import SelectionOption from '../MarianaTek/Components/SelectionOption.vue';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'goalList', 'cancelProps'],
  components: {
    YesNoComponent,
    TimeComponent,
    SelectionOption,
    SidebarFooter,
  },
  data() {
    return {
      currentlyOpen: this.editedRule ? null : 1,
      options: [],
      hasSubscription: true,
      firstPass: true,
      timeframeComparison: 'allTime',
      timeframeValue: 1,
      productExclusionOption: 'any',
      specificProducts: 'any',
      products: [],
      statusExclusionOption: 'any',
      selectedProducts: [],
      expandedProducts: false,
      specificStatuses: 'any',
      statuses: [],
      selectedStatuses: [],
      expandedStatuses: false,
      completedSteps: this.editedRule
        ? { 1: true, 2: true, 3: true, 4: true }
        : { 1: true, 2: false, 3: false, 4: false },
    };
  },
  mounted() {
    EventBus.$on('update:currentlyOpen', (id) => {
      this.handleCurrentlyOpen(id);
    });
  },
  created() {
    this.fetchVimeoProducts();
    this.fetchVimeoStatuses();

    if (this.editedRule) {
      this.firstPass = false;
      this.currentlyOpen = null;

      this.timeframeComparison =
        this.editedRule.subscription_creation_comparison;
      this.timeframeValue = this.editedRule.subscription_creation_value;
      this.hasSubscription = this.editedRule.has_subscription;

      this.specificProducts = this.editedRule.specific_products;
      this.productExclusionOption = this.editedRule.product_exclusion_option;
      this.selectedProducts = this.editedRule.selected_products;

      this.specificStatuses = this.editedRule.specific_statuses;
      this.statusExclusionOption = this.editedRule.status_exclusion_option;
      this.selectedStatuses = this.editedRule.selected_statuses;
    }
  },
  beforeUnmount() {
    EventBus.$off('update:currentlyOpen');
  },
  computed: {
    productsFiltered() {
      if (!this.expandedProducts) {
        return this.selectedProducts.slice(0, 2);
      }

      return this.selectedProducts;
    },
    statusFiltered() {
      if (!this.expandedStatuses) {
        return this.selectedStatuses.slice(0, 2);
      }

      return this.selectedStatuses;
    },
    showSaveButton() {
      if (!this.timeframeComparison) {
        return false;
      }

      return true;
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.showSaveButton,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    fetchVimeoProducts() {
      api
        .getVimeoProducts()
        .then((response) => {
          this.products = response.products;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchVimeoStatuses() {
      api
        .getVimeoStatuses()
        .then((response) => {
          this.statuses = response.statuses;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    handleCurrentlyOpen(id) {
      this.currentlyOpen = this.currentlyOpen === id ? id + 1 : id;
      if (!this.completedSteps[this.currentlyOpen]) {
        this.completedSteps[this.currentlyOpen] = true;
      }
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        subscription_creation_comparison: this.timeframeComparison,
        subscription_creation_value: this.timeframeValue,
        has_subscription: this.hasSubscription,

        specific_products: this.specificProducts,
        product_exclusion_option: this.productExclusionOption,
        selected_products: this.selectedProducts,

        specific_statuses: this.specificStatuses,
        status_exclusion_option: this.statusExclusionOption,
        selected_statuses: this.selectedStatuses,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  height: 100%;
  position: relative;
  padding-top: 0;
  background-color: #f2f4f6;
}
</style>
