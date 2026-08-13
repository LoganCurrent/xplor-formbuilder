# Quick Reference: Remove Stale Feature Flags

## ConfigCat MCP Tools

### Get Production Environment ID
```bash
# List environments to find production
call_mcp_tool(
  server="user-ConfigCat",
  toolName="list-environments",
  arguments={"productId": "<product-id>"}
)
```

### Get Setting ID from Flag Name
```bash
# List all settings to find by name
call_mcp_tool(
  server="user-ConfigCat",
  toolName="list-settings",
  arguments={"productId": "<product-id>"}
)
```

### Get Flag Value in Production
```bash
# For v2 configs
call_mcp_tool(
  server="user-ConfigCat",
  toolName="get-setting-value-v2",
  arguments={
    "environmentId": "<production-env-id>",
    "settingId": <setting-id>
  }
)

# For v1 configs (most common)
call_mcp_tool(
  server="user-ConfigCat",
  toolName="get-setting-value",
  arguments={
    "environmentId": "<production-env-id>",
    "settingId": <setting-id>
  }
)
```

**Note**: The response includes `updatedAt` field showing when the flag value was last modified in this environment. Also get setting metadata for creation date:
```bash
call_mcp_tool(
  server="user-ConfigCat",
  toolName="get-setting",
  arguments={"settingId": <setting-id>}
)
```

## Codebase-Specific Patterns

### Flag Access Patterns in This Codebase

1. **Vuex Store Getter** (most common):
   ```javascript
   this.$store.getters.featureFlags.flagName
   store.getters.featureFlags.flagName
   ```

2. **Vue Template Directives**:
   ```vue
   <div v-if="$store.getters.featureFlags.flagName">
   <div v-show="$store.getters.featureFlags.flagName">
   ```

3. **Computed Properties**:
   ```javascript
   computed: {
     isFeatureEnabled() {
       return this.$store.getters.featureFlags.flagName;
     }
   }
   ```

4. **Conditional Logic**:
   ```javascript
   if (this.$store.getters.featureFlags.flagName) { }
   const value = flag ? newValue : oldValue;
   ```

## Search Commands

### Find All Flag References
```bash
# Main search (case-insensitive)
grep -ri "featureFlags\.<flag-name>" src/ tests/

# Vue template patterns
grep -ri "v-if.*featureFlags.*<flag-name>" src/
grep -ri "v-show.*featureFlags.*<flag-name>" src/

# Store getter patterns
grep -ri "\$store\.getters\.featureFlags\.<flag-name>" src/ tests/
grep -ri "store\.getters\.featureFlags\.<flag-name>" src/ tests/

# Bracket notation
grep -ri "featureFlags\['<flag-name>'\]" src/ tests/
grep -ri 'featureFlags\["<flag-name>"\]' src/ tests/
```

### Verify Code Not Used Elsewhere
```bash
# For functions
grep -r "functionName" src/ --exclude-dir=node_modules

# For components
grep -r "ComponentName" src/ --exclude-dir=node_modules

# For imports
grep -r "from.*ComponentName" src/
```

## Files to Check/Update

### Store Files
- `src/store/index.js` - Remove from `featureFlags` state
- `src/store/getters.js` - Remove any flag-specific getters
- `src/store/actions.js` - Remove flag initialization if present

### Test Files
- `tests/test-helpers.js` - Remove from `DEFAULT_FEATURE_FLAGS`
- `tests/unit/**/*.spec.js` - Remove flag-related test cases
- `tests/unit/**/*.apollo.spec.js` - Check Apollo tests

### Component Files
- `src/components/**/*.vue` - Remove flag conditionals
- `src/components/**/*.js` - Remove flag logic

### Value Files
- `src/values/featureFlagValues.js` - Remove flag metadata if present

## Removal Checklist

### Before Removal
- [ ] Flag state confirmed (on/off/complex)
- [ ] All flag references found
- [ ] Code usage verified (not used elsewhere)
- [ ] Breaking changes assessed

### During Removal
- [ ] Remove flag conditionals
- [ ] Remove unused imports
- [ ] Remove unused components/functions
- [ ] Update store state
- [ ] Update test helpers

### After Removal
- [ ] All tests pass: `npm run test:unit`
- [ ] Linting passes: `npm run lint`
- [ ] No broken imports
- [ ] No unused variables
- [ ] PR created with description

## Common Gotchas

1. **Nested conditionals**: Check for `||` or `&&` with other conditions
2. **Computed properties**: May need to remove entire computed property
3. **Method parameters**: Flag checks in method signatures
4. **Event handlers**: Flag checks in `@click`, `@change` handlers
5. **Watch properties**: Flag checks in watchers
6. **Lifecycle hooks**: Flag checks in `created`, `mounted`, etc.
7. **Store mutations**: Flag checks in Vuex mutations
8. **Router guards**: Flag checks in navigation guards

## Test Patterns to Remove

```javascript
// Remove these patterns:
describe('when flag is enabled', () => { });
describe('when flag is disabled', () => { });
it('should work with flag on', () => { });
it('should work with flag off', () => { });
mocks.$store.getters.featureFlags.flagName = true/false;
wrapper.vm.$store.getters.featureFlags.flagName = true/false;
```

## PR Template

```markdown
## Remove Stale Feature Flag: [flag-name]

### Flag Analysis
- **Flag State**: [On for all / Off for all]
- **ConfigCat Setting ID**: [id]
- **Production Environment**: [env-id]
- **Last Modified**: [date from updatedAt field - format as readable date]

### Changes Made
- Removed [description]
- Updated [files]
- Removed [X] test cases

### Files Changed
- `src/path/to/file.vue`
- `tests/path/to/test.spec.js`

### Testing
- [x] All unit tests pass
- [x] Linting passes
- [x] No breaking changes

### Verification
- [x] Code not used elsewhere
- [x] Store state cleaned up
- [x] Test helpers updated
```
