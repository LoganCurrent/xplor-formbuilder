# Remove Stale Feature Flags - Examples

## Example 1: Simple Boolean Flag (ON for all)

**Flag**: `newCampaignTemplates`  
**State**: `defaultValue: true`, no targeting rules

### Before

```vue
<!-- Campaign.vue -->
<template>
  <div>
    <div v-if="$store.getters.featureFlags.newCampaignTemplates">
      <NewTemplateSelector />
    </div>
    <div v-else>
      <OldTemplateSelector />
    </div>
  </div>
</template>

<script>
export default {
  methods: {
    loadTemplates() {
      if (this.$store.getters.featureFlags.newCampaignTemplates) {
        return this.fetchNewTemplates();
      }
      return this.fetchOldTemplates();
    }
  }
}
</script>
```

### After

```vue
<!-- Campaign.vue -->
<template>
  <div>
    <NewTemplateSelector />
  </div>
</template>

<script>
export default {
  methods: {
    loadTemplates() {
      return this.fetchNewTemplates();
    }
  }
}
</script>
```

### Test Updates

```javascript
// Before
describe('Campaign templates', () => {
  it('shows new templates when flag is enabled', () => {
    wrapper.vm.$store.getters.featureFlags.newCampaignTemplates = true;
    expect(wrapper.find('.new-selector').exists()).toBe(true);
  });
  
  it('shows old templates when flag is disabled', () => {
    wrapper.vm.$store.getters.featureFlags.newCampaignTemplates = false;
    expect(wrapper.find('.old-selector').exists()).toBe(true);
  });
});

// After
describe('Campaign templates', () => {
  it('shows new templates', () => {
    expect(wrapper.find('.new-selector').exists()).toBe(true);
  });
});
```

---

## Example 2: Simple Boolean Flag (OFF for all)

**Flag**: `oldSegmentBuilder`  
**State**: `defaultValue: false`, no targeting rules

### Before

```vue
<!-- SegmentBuilder.vue -->
<template>
  <div>
    <div v-if="!$store.getters.featureFlags.oldSegmentBuilder">
      <NewSegmentBuilder />
    </div>
    <div v-else>
      <OldSegmentBuilder />
    </div>
  </div>
</template>
```

### After

```vue
<!-- SegmentBuilder.vue -->
<template>
  <div>
    <OldSegmentBuilder />
  </div>
</template>
```

---

## Example 3: Complex Conditional Logic

**Flag**: `enableMergeTagsInFormsAndWaivers`  
**State**: ON for all users

### Before

```vue
<!-- WaiverAdvancedMT.vue -->
<template>
  <div>
    <div v-if="!$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers">
      <OldMergeTagInput />
    </div>
    <div v-if="$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers">
      <NewMergeTagInput />
      <MergeTagHelper />
    </div>
  </div>
</template>

<script>
export default {
  methods: {
    handleMergeTag() {
      if (this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        return this.processNewMergeTag();
      }
      return this.processOldMergeTag();
    },
    
    validateForm() {
      if (this.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers) {
        return this.validateNewFormat();
      }
      return this.validateOldFormat();
    }
  }
}
</script>
```

### After

```vue
<!-- WaiverAdvancedMT.vue -->
<template>
  <div>
    <NewMergeTagInput />
    <MergeTagHelper />
  </div>
</template>

<script>
export default {
  methods: {
    handleMergeTag() {
      return this.processNewMergeTag();
    },
    
    validateForm() {
      return this.validateNewFormat();
    }
  }
}
</script>
```

---

## Example 4: Store State Cleanup

### Before

```javascript
// src/store/index.js
const state = {
  featureFlags: {
    newCampaignTemplates: null,
    oldSegmentBuilder: null,
    enableMergeTagsInFormsAndWaivers: null,
    // ... other flags
  }
};
```

### After (removing `newCampaignTemplates`)

```javascript
// src/store/index.js
const state = {
  featureFlags: {
    oldSegmentBuilder: null,
    enableMergeTagsInFormsAndWaivers: null,
    // ... other flags
    // newCampaignTemplates removed
  }
};
```

### Test Helper Cleanup

```javascript
// tests/test-helpers.js
// Before
export const DEFAULT_FEATURE_FLAGS = {
  newCampaignTemplates: false,
  campaignPageV2: false,
  // ...
};

// After (removing newCampaignTemplates)
export const DEFAULT_FEATURE_FLAGS = {
  campaignPageV2: false,
  // ...
};
```

---

## Example 5: Nested Conditionals

**Flag**: `apolloRadio` (ON for all)

### Before

```vue
<!-- ApolloChoicelist.vue -->
<template>
  <div>
    <ApolloRadio
      v-if="$store.getters.featureFlags.apolloRadio || !useElementUIFallback"
    />
    <ElementUIRadio
      v-else
    />
  </div>
</template>
```

### After

```vue
<!-- ApolloChoicelist.vue -->
<template>
  <div>
    <ApolloRadio />
  </div>
</template>
```

**Note**: The `|| !useElementUIFallback` fallback logic should be evaluated - if `useElementUIFallback` is always false or the fallback is no longer needed, remove it entirely. Otherwise, simplify to just check `useElementUIFallback`.

---

## Example 6: Complex Flag State (Manual Review)

**Flag**: `customAutomationSegment`  
**State**: Has targeting rules with user attributes

### Flag Analysis Output

```markdown
## Flag State Analysis: customAutomationSegment

**Status**: Complex configuration - manual review required

**Current Configuration:**
- Default Value: false
- Targeting Rules: 2 rule(s)
- Percentage Evaluation: No

**Rule Details:**
- Rule 1: If user.custom.account_id equals "12345" → true
- Rule 2: If user.custom.vendor equals "marianatek" → true

**Recommendation**: 
This flag has user-specific targeting rules. The flag is enabled for:
- Specific account ID: 12345
- All users with vendor: marianatek

Before removing code, coordinate with the team to:
1. Verify these accounts no longer need the feature
2. Consider migrating these users to the new implementation
3. Or simplify the flag to be on/off for all users first
```

**Action**: Do not make any code changes. Present this analysis to the user.

---

## Example 7: Code Used Elsewhere

**Scenario**: Flag is ON, but the "old" code path contains a utility function used elsewhere.

### Before

```javascript
// utils/helpers.js
export function oldHelperFunction(data) {
  // This is used in the old code path
  return processData(data);
}

// Component.vue
<script>
import { oldHelperFunction } from '@/utils/helpers';

export default {
  methods: {
    processData() {
      if (this.$store.getters.featureFlags.newFeature) {
        return this.newMethod();
      }
      return oldHelperFunction(this.data); // Only used here with flag
    }
  }
}
</script>
```

### Investigation

```bash
# Check if oldHelperFunction is used elsewhere
grep -r "oldHelperFunction" src/
```

**If used elsewhere**: Keep the function, just remove the flag check:

```javascript
// After - keep function if used elsewhere
export default {
  methods: {
    processData() {
      return this.newMethod();
    }
  }
}
```

**If NOT used elsewhere**: Remove both the function and its usage:

```javascript
// utils/helpers.js - remove oldHelperFunction entirely

// Component.vue
export default {
  methods: {
    processData() {
      return this.newMethod();
    }
  }
}
```

---

## Example 8: Multiple Flag Checks in One Component

**Flags**: `flagA` (ON), `flagB` (OFF)

### Before

```vue
<template>
  <div>
    <div v-if="$store.getters.featureFlags.flagA">
      <ComponentA />
    </div>
    <div v-else>
      <OldComponentA />
    </div>
    
    <div v-if="$store.getters.featureFlags.flagB">
      <ComponentB />
    </div>
    <div v-else>
      <OldComponentB />
    </div>
  </div>
</template>
```

### After

```vue
<template>
  <div>
    <ComponentA />
    <OldComponentB />
  </div>
</template>
```

**Note**: Handle each flag independently based on its own state.

---

## Example 9: Test Mock Cleanup

### Before

```javascript
// Component.spec.js
describe('Component', () => {
  it('works with flag enabled', () => {
    const mocks = {
      $store: {
        getters: {
          featureFlags: {
            newFeature: true
          }
        }
      }
    };
    const wrapper = mount(Component, { mocks });
    // test assertions
  });
  
  it('works with flag disabled', () => {
    const mocks = {
      $store: {
        getters: {
          featureFlags: {
            newFeature: false
          }
        }
      }
    };
    const wrapper = mount(Component, { mocks });
    // test assertions
  });
});
```

### After (flag ON)

```javascript
// Component.spec.js
describe('Component', () => {
  it('works correctly', () => {
    const wrapper = mount(Component);
    // test assertions (no flag mock needed)
  });
});
```

---

## Example 10: Import Cleanup

### Before

```javascript
// Component.vue
<script>
import OldComponent from './OldComponent.vue';
import NewComponent from './NewComponent.vue';

export default {
  components: {
    OldComponent,
    NewComponent
  },
  computed: {
    activeComponent() {
      return this.$store.getters.featureFlags.newFeature
        ? 'NewComponent'
        : 'OldComponent';
    }
  }
}
</script>
```

### After (flag ON)

```javascript
// Component.vue
<script>
import NewComponent from './NewComponent.vue';

export default {
  components: {
    NewComponent
  }
}
</script>
```

**Note**: Also delete `OldComponent.vue` if it's not used elsewhere.
