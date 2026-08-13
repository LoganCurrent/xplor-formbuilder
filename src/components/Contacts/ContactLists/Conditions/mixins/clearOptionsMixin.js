/**
 * Vue 3 component instances are Proxies; `this.hasOwnProperty` is not reliable.
 * @param {object} vm - component instance
 * @param {string} key - property name
 */
function hasOwn(vm, key) {
  return Object.prototype.hasOwnProperty.call(vm, key);
}

/**
 * Automatically clear related options when switching from 'specific' to 'any'
 * for various field types in condition components
 */
export default {
  data() {
    return {
      // Mapping of field types to their related properties that should be cleared
      fieldTypeMappings: {
        // Payment option related fields (FirstVisitMT, NumberOfVisitsMT, MTLastVisit, FutureReservationMT)
        paymentOptionType: {
          checkboxes: ['membershipTypeChecked', 'creditTypeChecked'],
          selectedArrays: [
            'selectedMembershipOptions',
            'selectedCreditOptions',
          ],
          exclusionOptions: [
            'membershipOptionExclusionOption',
            'creditOptionExclusionOption',
          ],
        },
        // Class name related fields
        classNameType: {
          selectedArrays: ['selectedClassNames'],
          exclusionOptions: ['classNameExclusionOption'],
        },
        // Class instructor related fields
        classInstructorType: {
          selectedArrays: ['selectedClassInstructors'],
          exclusionOptions: ['classInstructorExclusionOption'],
        },
        // Class time related fields
        classTimeType: {
          selectedArrays: ['selectedClassTimes'],
          exclusionOptions: ['classTimeExclusionOption'],
        },
        // Visit status related fields
        visitStatusType: {
          selectedArrays: ['selectedVisitStatuses'],
          exclusionOptions: ['visitStatusExclusionOption'],
        },
        // Visit location related fields
        selectedLocationOption: {
          selectedArrays: ['selectedLocations'],
          exclusionOptions: ['exclusionLocationOption'],
        },
        // Membership type related fields (HasAMembershipMT)
        specificMembershipTypes: {
          selectedArrays: ['selectedMemberships'],
          exclusionOptions: ['membershipTypeExclusionOption'],
        },
        // Has a Membership → "Which Memberships?" toggle (boolean All/Specific)
        allMembershipTypes: {
          selectedArrays: [
            'selectedMemberships',
            'selectedStatuses',
            'selectedPurchaseLocations',
          ],
          exclusionOptions: [
            'membershipTypeExclusionOption',
            'statusExclusionOption',
            'excludedPurchaseLocationOption',
          ],
          optionFields: [
            'specificMembershipTypes',
            'specificStatusTypes',
            'purchaseLocationOption',
          ],
          nullFields: ['timeframeComparison'],
          defaults: { timeframeValue: 1 },
          isBoolean: true,
        },
        // Membership status related fields (HasAMembershipMT)
        specificStatusTypes: {
          selectedArrays: ['selectedStatuses'],
          exclusionOptions: ['statusExclusionOption'],
        },
        // Purchase location related fields (HasAMembershipMT)
        purchaseLocationOption: {
          selectedArrays: ['selectedPurchaseLocations'],
          exclusionOptions: ['excludedPurchaseLocationOption'],
        },
        // Credit package related fields (StartsCreditPackageMT, FinishedACreditPackageMT, VisitsRemainingMT)
        selectionCredit: {
          selectedArrays: ['selectedPackages'],
          exclusionOptions: ['packageExclusionOption'],
          isBoolean: true,
        },
        // Visit selection related fields (FirstVisitMT, NumberOfVisitsMT, FutureReservationMT)
        selectionVisit: {
          selectedArrays: [
            'selectedClassNames',
            'selectedClassInstructors',
            'selectedClassTimes',
            'selectedMembershipOptions',
            'selectedCreditOptions',
            'selectedVisitStatuses',
            'selectedLocations',
          ],
          exclusionOptions: [
            'classNameExclusionOption',
            'classInstructorExclusionOption',
            'classTimeExclusionOption',
            'membershipOptionExclusionOption',
            'creditOptionExclusionOption',
            'visitStatusExclusionOption',
            'exclusionLocationOption',
          ],
          checkboxes: ['membershipTypeChecked', 'creditTypeChecked'],
          optionFields: [
            'classNameType',
            'classInstructorType',
            'classTimeType',
            'paymentOptionType',
            'visitStatusType',
            'selectedLocationOption',
          ],
          isBoolean: true,
        },
        lastVisit: {
          // Added for LastVisit
          selectedArrays: ['selected_pricing_options'],
          checkboxes: [],
          optionFields: [],
          nullFields: ['location'],
          isBoolean: true,
        },
        filterPricingOptions: {
          // Added for LastVisit
          selectedArrays: ['selected_pricing_options'],
          checkboxes: [],
          optionFields: [],
          isBoolean: true,
        },
        miscFiltering: {
          // Added for LastVisit
          nullFields: ['location'],
          isBoolean: true,
        },
        includeAllVisits: {
          // Added for MTLastVisit
          selectedArrays: [
            'selectedCreditOptions',
            'selectedMembershipOptions',
            'selectedHomeLocations',
          ],
          exclusionOptions: [
            'creditOptionExclusionOption',
            'membershipOptionExclusionOption',
            'exclusionHomeOption',
          ],
          checkboxes: ['creditTypeChecked', 'membershipTypeChecked'],
          optionFields: ['paymentOptionType', 'selectedHomeOption'],
          isBoolean: true,
        },
        selectedHomeOption: {
          // Added for NewProfileMT
          selectedArrays: ['selectedHomeLocations'],
          exclusionOptions: ['exclusionHomeOption'],
          optionFields: [],
          isBoolean: false,
        },
        // Membership type selection (MembershipCancelledMT, MembershipExpirationMT)
        selectionMembershipType: {
          selectedArrays: [
            'selectedMembershipTypes',
            'selectedMembershipStatuses',
            'selectedPurchaseLocations',
          ],
          exclusionOptions: [
            'membershipTypeExclusionOption',
            'membershipStatusExclusionOption',
            'excludedPurchaseLocationOption',
          ],
          optionFields: [
            'purchaseLocationOption',
            'membershipType',
            'membershipStatusType',
          ],
          nullFields: [
            'membershipStartTimeFrameComparison',
            'membershipStartTimeFrameValue',
          ],
          isBoolean: true, // This field is boolean (true = all memberships, false = specific)
        },
        // Purchase selection (MadeAPurchaseMT)
        selectionPurchase: {
          selectedArrays: [
            'selectedPurchases',
            'selectedCategories',
            'selectedLocations',
          ],
          exclusionOptions: [
            'purchaseExclusionOption',
            'categoryExclusionOption',
            'exclusionLocationOption',
          ],
          optionFields: [
            'purchaseType',
            'purchaseCategoryType',
            'selectedLocationOption',
          ],
          isBoolean: true,
        },
        // General selection field (various components)
        selection: {
          selectedArrays: ['selectedPackages'],
          exclusionOptions: ['packageExclusionOption'],
          isBoolean: true,
        },
        // Credit package option (StartsCreditPackageMT, FinishedACreditPackageMT)
        creditPackageOption: {
          selectedArrays: ['selectedPackages'],
          exclusionOptions: ['packageExclusionOption'],
        },
        // Specific credit packages (FinishedACreditPackageMT)
        specificCreditPackages: {
          selectedArrays: ['selectedPackages'],
          exclusionOptions: ['packageExclusionOption'],
        },
        // Purchase type related fields (legacy)
        purchaseTypeLegacy: {
          selectedArrays: ['selectedPricingOptions'],
          exclusionOptions: ['purchaseTypeExclusionOption'],
        },
        // Purchase category related fields (legacy)
        purchaseCategoryTypeLegacy: {
          selectedArrays: ['selectedPurchaseCategories'],
          exclusionOptions: ['purchaseCategoryExclusionOption'],
        },
        // MadeAPurchaseMT specific fields
        purchaseType: {
          selectedArrays: ['selectedPurchases'],
          exclusionOptions: ['purchaseExclusionOption'],
          isBoolean: false, // This is a string field ('any' vs 'specific')
        },
        purchaseCategoryType: {
          selectedArrays: ['selectedCategories'],
          exclusionOptions: ['categoryExclusionOption'],
          isBoolean: false, // This is a string field ('any' vs 'specific')
        },
        // MembershipExpirationMT specific fields
        membershipType: {
          selectedArrays: ['selectedMembershipTypes'],
          exclusionOptions: ['membershipTypeExclusionOption'],
          isBoolean: false, // This is a string field ('any' vs 'specific')
        },
        // AllTimeVisitsMT specific fields
        selectedOption: {
          selectedArrays: ['selectedLocations'],
          exclusionOptions: ['exclusionOption'],
          optionFields: [],
          isBoolean: false, // This is a string field ('any' vs 'specific')
        },
      },
    };
  },
  methods: {
    /**
     * Clear related options when a field type is switched to 'any'
     * @param {string} fieldType - The field type that was changed (e.g., 'paymentOptionType')
     * @param {string|boolean} newValue - The new value of the field
     */
    clearRelatedOptions(fieldType, newValue) {
      // Check if the feature flag is enabled
      if (!this.$store?.getters?.featureFlags?.autoClearConditionOptions) {
        return;
      }

      const mapping = this.fieldTypeMappings[fieldType];
      // No mapping found for this field type
      if (!mapping) {
        return;
      }

      // Handle boolean fields (true = all, false = specific)
      if (mapping.isBoolean) {
        // Only clear when switching to true (all)
        if (newValue !== true) {
          return;
        }
      } else {
        // Handle string fields (any/specific)
        // Only clear when switching to 'any'
        if (newValue !== 'any') {
          return;
        }
      }

      // Clear checkboxes
      if (mapping.checkboxes) {
        mapping.checkboxes.forEach((checkbox) => {
          if (hasOwn(this, checkbox)) {
            this[checkbox] = false;
          }
        });
      }

      // Clear selected arrays
      if (mapping.selectedArrays) {
        mapping.selectedArrays.forEach((array) => {
          if (hasOwn(this, array)) {
            this[array] = [];
          }
        });
      }

      // Reset exclusion options to 'any'
      if (mapping.exclusionOptions) {
        mapping.exclusionOptions.forEach((option) => {
          if (hasOwn(this, option)) {
            this[option] = 'any';
          }
        });
      }

      // Reset option fields (e.g., *_type variables) to 'any'
      if (mapping.optionFields) {
        mapping.optionFields.forEach((field) => {
          if (hasOwn(this, field)) {
            this[field] = 'any';
          }
        });
      }

      // Reset nullable fields to null
      if (mapping.nullFields) {
        mapping.nullFields.forEach((field) => {
          if (hasOwn(this, field)) {
            this[field] = null;
          }
        });
      }

      // Apply explicit default values
      if (mapping.defaults) {
        Object.keys(mapping.defaults).forEach((field) => {
          if (hasOwn(this, field)) {
            this[field] = mapping.defaults[field];
          }
        });
      }
    },

    /**
     * Create watchers for all field types that have mappings
     * This should be called in the component's created() lifecycle
     */
    setupFieldTypeWatchers() {
      // Check if the feature flag is enabled before setting up watchers
      if (!this.$store?.getters?.featureFlags?.autoClearConditionOptions) {
        return;
      }

      Object.keys(this.fieldTypeMappings).forEach((fieldType) => {
        if (hasOwn(this, fieldType)) {
          this.$watch(fieldType, (newValue) => {
            this.clearRelatedOptions(fieldType, newValue);
          });
        }
      });
    },
  },
};
