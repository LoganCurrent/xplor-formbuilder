---
name: remove-stale-feature-flags
description: Identifies stale feature flags in production and safely removes associated dead code. Uses ConfigCat MCP tools to evaluate flag state (on for all, off for all, or complex), removes unused code paths, updates tests, and creates PRs. Use when working with stale feature flags, removing dead code, or cleaning up feature flag implementations.
---

# Remove Stale Feature Flags

Safely identify and remove dead code associated with stale feature flags in production environments.

## Prerequisites

- ConfigCat MCP server configured (`user-ConfigCat`)
- Access to production environment ID

**Don't have ConfigCat MCP configured?** See the [ConfigCat MCP Server setup guide](https://configcat.com/docs/advanced/mcp-server/#prerequisites) for instructions on configuring it in Cursor.

## Workflow Overview

1. **Identify stale flag** - Get flag details from ConfigCat
2. **Evaluate flag state** - Check if it's on for all, off for all, or complex
3. **Analyze codebase** - Find all flag usages
4. **Remove dead code** - Safely remove unused code paths
5. **Update tests** - Clean up flag-related tests
6. **Verify & PR** - Run tests and create pull request

## Before You Start

Ask the user for the Jira ticket number associated with this work:

> "What is the Jira ticket number for this work? (e.g. XG-1234)"

You will use this ticket number throughout: in the branch name, commit message, PR title, and PR description.

## Step 1: Get Flag Information

Use ConfigCat MCP tools to get flag details:

```bash
# First, get the setting ID from the flag name
# Use get-setting or list-settings to find the settingId

# Then get production environment value
call_mcp_tool(
  server="user-ConfigCat",
  toolName="get-setting-value-v2",
  arguments={
    "environmentId": "<production-environment-id>",
    "settingId": <setting-id>
  }
)
```

**Key fields to analyze:**

- `defaultValue`: The value when no targeting rules match
- `targetingRules`: Array of targeting rules (ordered by evaluation)
- `percentageEvaluationAttribute`: Custom attribute for percentage evaluation
- `updatedAt`: Last time the flag value was modified in this environment
- `setting.createdAt`: When the flag was first created
- `setting.updatedAt`: Last time the flag metadata was modified (if available)

**Note**: For v1 configs, use `get-setting-value` instead of `get-setting-value-v2`. Also get setting metadata:

```bash
call_mcp_tool(
  server="user-ConfigCat",
  toolName="get-setting",
  arguments={"settingId": <setting-id>}
)
```

## Step 2: Evaluate Flag State

Analyze the flag configuration to determine complexity:

### Simple: On for All Users

- `defaultValue` is `true`
- No targeting rules OR all rules evaluate to `true`
- No percentage-based evaluation

### Simple: Off for All Users

- `defaultValue` is `false`
- No targeting rules OR all rules evaluate to `false`
- No percentage-based evaluation

### Complex: Requires Manual Review

- Has targeting rules with conditions
- Uses percentage-based evaluation
- Has rules that evaluate differently for different users
- **Action**: Summarize the state and STOP - do not make code changes

### Flag State Summary Format

When flag is complex, provide this summary:

```markdown
## Flag State Analysis: [flag-name]

**Status**: Complex configuration - manual review required

**Current Configuration:**

- Default Value: [true/false]
- Targeting Rules: [count] rule(s)
- Percentage Evaluation: [yes/no, attribute if applicable]
- Last Modified: [date from updatedAt field]

**Rule Details:**
[For each rule, describe:]

- Rule [N]: [condition description] → [result value]

**Recommendation**:
[Explain why this requires manual review and what should be considered]
```

## Step 3: Find Flag Usages

Search the codebase for all flag references:

```bash
# Search patterns:
grep -r "featureFlags\.<flag-name>" src/
grep -r "featureFlags\[.*<flag-name>" src/
grep -r "\$store\.getters\.featureFlags\.<flag-name>" src/
grep -r "store\.getters\.featureFlags\.<flag-name>" src/
grep -r "v-if.*featureFlags.*<flag-name>" src/
grep -r "v-show.*featureFlags.*<flag-name>" src/

# Also check test files
grep -r "featureFlags.*<flag-name>" tests/
```

**Common patterns to find:**

- `$store.getters.featureFlags.flagName`
- `store.getters.featureFlags.flagName`
- `featureFlags.flagName`
- `featureFlags['flagName']`
- `v-if="$store.getters.featureFlags.flagName"`
- `v-show="$store.getters.featureFlags.flagName"`
- Conditional logic: `if (featureFlags.flagName) { ... }`
- Ternary operators: `featureFlags.flagName ? newCode : oldCode`

## Step 4: Remove Dead Code

### When Flag is ON for All Users

Remove the **old code path** (when flag was false):

1. **Remove conditional blocks:**

   ```vue
   <!-- Remove this entire block -->
   <div v-if="!$store.getters.featureFlags.flagName">
     <!-- old code -->
   </div>

   <!-- Keep this -->
   <div v-if="$store.getters.featureFlags.flagName">
     <!-- new code -->
   </div>
   ```

2. **Simplify conditionals:**

   ```javascript
   // Before
   if (this.$store.getters.featureFlags.flagName) {
     // new code
   } else {
     // old code - REMOVE THIS
   }

   // After
   // new code (remove conditional entirely)
   ```

3. **Remove ternary operators:**

   ```javascript
   // Before
   const value = this.$store.getters.featureFlags.flagName
     ? newValue
     : oldValue;

   // After
   const value = newValue;
   ```

### When Flag is OFF for All Users

Remove the **new code path** (when flag was true):

1. **Remove conditional blocks:**

   ```vue
   <!-- Remove this entire block -->
   <div v-if="$store.getters.featureFlags.flagName">
     <!-- new code -->
   </div>

   <!-- Keep this -->
   <div v-if="!$store.getters.featureFlags.flagName">
     <!-- old code -->
   </div>
   ```

2. **Simplify conditionals:**

   ```javascript
   // Before
   if (this.$store.getters.featureFlags.flagName) {
     // new code - REMOVE THIS
   } else {
     // old code
   }

   // After
   // old code (remove conditional entirely)
   ```

### Safety Checks Before Removal

**CRITICAL**: Before removing any code, verify:

1. **Code is not used elsewhere:**

   ```bash
   # For each function/component/variable you plan to remove:
   grep -r "functionName" src/ --exclude-dir=node_modules
   grep -r "ComponentName" src/ --exclude-dir=node_modules
   grep -r "variableName" src/ --exclude-dir=node_modules
   ```

2. **No imports/exports to preserve:**

   - Check if removed functions are exported
   - Check if removed components are imported elsewhere
   - Check if removed utilities are used in other contexts

3. **No breaking changes:**

   - Ensure removed code doesn't break API contracts
   - Verify removed props don't break parent components
   - Check that removed methods aren't called via `$refs` or events

4. **Store/State cleanup:**
   - Remove flag from `src/store/index.js` featureFlags state
   - Remove flag from test helpers if present
   - Remove flag from any flag value files

## Step 5: Update Tests

### Find Flag-Related Tests

```bash
# Search test files
grep -r "featureFlags.*<flag-name>" tests/
grep -r "DEFAULT_FEATURE_FLAGS" tests/
```

### Remove Test Cases

1. **Remove flag-specific test cases:**

   ```javascript
   // Remove entire describe/it blocks that test flag behavior
   describe('when flag is enabled', () => {
     // REMOVE THIS ENTIRE BLOCK
   });
   ```

2. **Update test mocks:**

   ```javascript
   // Remove flag from mocks
   // Before
   mocks.$store.getters.featureFlags.flagName = true;

   // After - remove this line entirely
   ```

3. **Simplify test assertions:**

   ```javascript
   // Before
   if (flagEnabled) {
     expect(wrapper.find('.new-component').exists()).toBe(true);
   } else {
     expect(wrapper.find('.old-component').exists()).toBe(true);
   }

   // After (assuming flag is ON)
   expect(wrapper.find('.new-component').exists()).toBe(true);
   ```

4. **Update default test flags:**
   - Remove from `tests/test-helpers.js` DEFAULT_FEATURE_FLAGS if present
   - Update any test setup that initializes flags

### Verify Test Coverage

After removing code:

- Ensure remaining tests still pass
- Verify no tests are testing removed functionality
- Check that test descriptions are still accurate

## Step 6: Verify Changes

### Run Tests Locally

```bash
# Run unit tests
npm run test:unit

# Run linting
npm run lint

# Fix any linting issues
npm run lint-fix
```

### Final Verification Checklist

- [ ] All tests pass
- [ ] No linting errors
- [ ] No broken imports
- [ ] No unused variables (from removed code)
- [ ] Store state cleaned up
- [ ] Test helpers updated
- [ ] No references to removed flag in codebase (except ConfigCat if needed)

## Step 7: Create Pull Request

### Branch Naming

```bash
git checkout -b XG-XXXX-remove-<flag-name>-ff
```

### Commit Message Format

```plaintext
[XG-XXXX] Remove <flag-name> feature flag

- Flag is [on/off] for all users in production
- Last modified: [date from updatedAt field]
- Removed [X] files, [Y] test cases
- Cleaned up store state and test helpers

[Brief description of what code was removed]
```

### PR Description Template

Read `.github/pull_request_template.md` and use it as the base for the PR description. Fill in the sections with details specific to this flag removal:

- **Jira Ticket**: replace `XG-XXXX` with the actual ticket number
- **Description**: summarize what flag was removed, its state (on/off for all users), last modified date, files changed, and test cases removed
- **QA Instructions**: pre-check Local and Branch environments; note that there is no new UI to test — the goal is to verify no regressions from the removed flag

### Create PR

```bash
# After committing changes
git push origin XG-XXXX-remove-<flag-name>-ff

# Then create PR via GitHub CLI or web interface
gh pr create --title "[XG-XXXX] Remove <flag-name> feature flag" --body-file pr-description.md
```

## Common Patterns

### Vue Component Pattern

```vue
<!-- Before (flag ON) -->
<template>
  <div v-if="$store.getters.featureFlags.newFeature">
    <NewComponent />
  </div>
  <div v-else>
    <OldComponent />
  </div>
</template>

<!-- After (flag ON) -->
<template>
  <NewComponent />
</template>
```

### JavaScript Conditional Pattern

```javascript
// Before (flag ON)
const result = this.$store.getters.featureFlags.newFeature
  ? this.newMethod()
  : this.oldMethod();

// After (flag ON)
const result = this.newMethod();
```

### Store Getter Pattern

```javascript
// Before
if (this.$store.getters.featureFlags.newFeature) {
  return this.newData;
}
return this.oldData;

// After (flag ON)
return this.newData;
```

## Error Handling

### If Flag State is Complex

**DO NOT** make any code changes. Instead:

1. Provide detailed summary of flag configuration
2. Explain why it requires manual review
3. Suggest next steps (e.g., coordinate with team, simplify flag first)

### If Code is Used Elsewhere

**DO NOT** remove code that's referenced outside the flag context:

1. Document where else it's used
2. Suggest alternative approach (e.g., keep code but remove flag check)
3. Ask user for guidance

### If Tests Fail

1. Investigate failure cause
2. Fix broken tests (don't just remove them)
3. Ensure test coverage is maintained
4. Re-run full test suite

## Additional Resources

- ConfigCat MCP tools: Use `list-mcp-resources` to see available tools
- Production environment ID: Check with team or ConfigCat dashboard
- Flag naming: Match exact flag key name from ConfigCat
