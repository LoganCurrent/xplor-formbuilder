---
name: find-stale-feature-flags
description: Identifies feature flags that are good candidates for removal based on age and update history. Uses ConfigCat MCP tools to analyze flag metadata and highlight flags that have been on for all users for an extended period or haven't been modified recently.
---

# Find Stale Feature Flags

Identify feature flags that are good candidates for cleanup based on their age, update history, and current state.

## Prerequisites

- ConfigCat MCP server configured (`user-ConfigCat`)
- Access to production environment ID

**Don't have ConfigCat MCP configured?** See the [ConfigCat MCP Server setup guide](https://configcat.com/docs/advanced/mcp-server/#prerequisites) for instructions on configuring it in Cursor.

## Workflow Overview

1. **Ask user to scope the search** - Prompt for specific app/config
2. **List feature flags for that config** - Get all settings from ConfigCat
3. **Analyze each flag** - Check state and timestamps
4. **Score candidates** - Rank by staleness indicators
5. **Generate report** - Output actionable recommendations

## Step 0: Scope the Search (REQUIRED)

**Before listing flags, ask the user which app/config to analyze.**

ConfigCat organizes flags into Products > Configs (Apps). Each config represents a different application. Analyzing all configs at once produces too much output and mixes unrelated flags.

**Prompt the user:**

> "Which app/config would you like to analyze for stale feature flags?
>
> For example: **BB Front End Web App**
>
> I can list all available configs if you're not sure."

**To list available configs:**

```bash
# First get the product ID
call_mcp_tool(
  server="user-ConfigCat",
  toolName="list-products",
  arguments={}
)

# Then list configs for that product
call_mcp_tool(
  server="user-ConfigCat",
  toolName="list-configs",
  arguments={
    "productId": "<product-id>"
  }
)
```

**Common configs in this codebase:**

- `BB Front End Web App` - BrandBot frontend feature flags
- `UIA and BB API` - Backend API flags
- `MOBILE APPS` - Mobile application flags

Once the user specifies a config, proceed to Step 1.

## Step 1: List All Feature Flags

Use ConfigCat MCP tools to get all feature flags:

```bash
# List all settings (feature flags) in the config
call_mcp_tool(
  server="user-ConfigCat",
  toolName="list-settings",
  arguments={
    "configId": "<config-id>"
  }
)
```

**Note**: To find the configId, first list configs:

```bash
call_mcp_tool(
  server="user-ConfigCat",
  toolName="list-configs",
  arguments={
    "productId": "<product-id>"
  }
)
```

## Step 2: Get Flag Details

For each flag, retrieve its current value and metadata:

```bash
# Get setting value in production
call_mcp_tool(
  server="user-ConfigCat",
  toolName="get-setting-value-v2",
  arguments={
    "environmentId": "<production-environment-id>",
    "settingId": <setting-id>
  }
)

# Get setting metadata
call_mcp_tool(
  server="user-ConfigCat",
  toolName="get-setting",
  arguments={
    "settingId": <setting-id>
  }
)
```

**Key fields to analyze:**

- `defaultValue`: Current default value
- `targetingRules`: Array of targeting rules (empty = simple flag)
- `updatedAt`: Last time the flag value was modified
- `setting.createdAt`: When the flag was created

## Step 3: Staleness Criteria

A flag is a good candidate for removal if it meets these criteria:

### High Priority (Definitely Review)

| Criteria                | Threshold                                 | Reason                  |
| ----------------------- | ----------------------------------------- | ----------------------- |
| ON for all users        | `defaultValue: true`, no targeting rules  | Flag served its purpose |
| OFF for all users       | `defaultValue: false`, no targeting rules | Feature was abandoned   |
| Not updated in 90+ days | `updatedAt` > 90 days ago                 | Likely forgotten        |
| Created 180+ days ago   | `createdAt` > 180 days ago                | Old enough to evaluate  |

### Medium Priority (Worth Investigating)

| Criteria                | Threshold                 | Reason                  |
| ----------------------- | ------------------------- | ----------------------- |
| Not updated in 60+ days | `updatedAt` > 60 days ago | Potentially stable      |
| Simple configuration    | No targeting rules        | Easy to remove          |
| Created 90+ days ago    | `createdAt` > 90 days ago | Has been around a while |

### Low Priority (Monitor)

| Criteria            | Threshold                  | Reason                      |
| ------------------- | -------------------------- | --------------------------- |
| Has targeting rules | Non-empty `targetingRules` | Still doing gradual rollout |
| Recently updated    | `updatedAt` < 30 days ago  | Actively managed            |
| Percentage-based    | Has percentage evaluation  | Still experimenting         |

## Step 4: Generate Report

Create a report in this format:

```markdown
# Stale Feature Flags Report

Generated: [date]
Environment: Production

## High Priority (Recommend Removal)

| Flag Name | State       | Days Since Update | Days Since Created | Action                    |
| --------- | ----------- | ----------------- | ------------------ | ------------------------- |
| flagName1 | ON for all  | 120               | 365                | Remove flag, keep feature |
| flagName2 | OFF for all | 90                | 180                | Remove flag and dead code |

## Medium Priority (Worth Reviewing)

| Flag Name | State      | Days Since Update | Days Since Created | Notes            |
| --------- | ---------- | ----------------- | ------------------ | ---------------- |
| flagName3 | ON for all | 75                | 120                | Consider removal |

## Low Priority (Monitor)

| Flag Name | State     | Days Since Update | Notes          |
| --------- | --------- | ----------------- | -------------- |
| flagName4 | Targeting | 15                | Active rollout |

## Recommended Actions

1. **flagName1**: Use `remove-stale-feature-flags` skill to clean up
2. **flagName2**: Use `remove-stale-feature-flags` skill to clean up
```

## Automation Script

Here's a script pattern to analyze multiple flags:

```javascript
// Pseudo-code for analyzing flags
async function analyzeFlags(flags, productionEnvId) {
  const candidates = [];
  const now = new Date();

  for (const flag of flags) {
    const value = await getSettingValue(productionEnvId, flag.settingId);
    const metadata = await getSetting(flag.settingId);

    const daysSinceUpdate = daysBetween(new Date(value.updatedAt), now);
    const daysSinceCreated = daysBetween(new Date(metadata.createdAt), now);

    const isSimple = !value.targetingRules || value.targetingRules.length === 0;
    const isOnForAll = value.defaultValue === true && isSimple;
    const isOffForAll = value.defaultValue === false && isSimple;

    let priority = 'low';
    if ((isOnForAll || isOffForAll) && daysSinceUpdate > 90) {
      priority = 'high';
    } else if (isSimple && daysSinceUpdate > 60) {
      priority = 'medium';
    }

    candidates.push({
      name: flag.key,
      settingId: flag.settingId,
      state: isOnForAll
        ? 'ON for all'
        : isOffForAll
          ? 'OFF for all'
          : 'Targeting',
      daysSinceUpdate,
      daysSinceCreated,
      priority,
      action: isOnForAll
        ? 'Remove flag, keep feature'
        : isOffForAll
          ? 'Remove flag and dead code'
          : 'Review targeting',
    });
  }

  return candidates.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}
```

## Example Usage

```bash
# 0. Ask user which config to analyze
#    Example response: "BB Front End Web App"

# 1. List configs to find the configId
list-configs for the product

# 2. List all feature flags for the specified config
list-settings for "BB Front End Web App" (configId: 08db883e-75eb-4a5c-8ed2-e12d3ad3354e)

# 3. For each flag, check:
#    - Is it ON or OFF for all users?
#    - When was it last updated?
#    - When was it created?

# 4. Generate report with recommendations

# 5. For high-priority flags, use remove-stale-feature-flags skill
```

### Example Interaction

**Agent:** "Which app/config would you like to analyze for stale feature flags? For example: **BB Front End Web App**"

**User:** "BB Front End Web App"

**Agent:** _Lists settings for that config, analyzes staleness, generates report_

## Integration with Removal Skill

Once you identify a stale flag, use the `remove-stale-feature-flags` skill to:

1. Confirm flag state (ON/OFF for all)
2. Find all code references
3. Remove dead code paths
4. Update tests
5. Create PR

## Best Practices

1. **Review quarterly**: Run this analysis every 3 months
2. **Start with oldest**: Prioritize flags created longest ago
3. **Check with team**: Some flags may be intentionally kept for quick rollback
4. **Document removals**: Track which flags were removed and when
5. **Batch similar flags**: Remove related flags together when possible

## Common Patterns to Look For

### Kill Switches

Flags that are OFF for all and haven't been touched - the feature was killed:

```
defaultValue: false
targetingRules: []
updatedAt: > 90 days ago
```

### Completed Rollouts

Flags that are ON for all - the feature is fully rolled out:

```
defaultValue: true
targetingRules: []
updatedAt: > 90 days ago
```

### Abandoned Experiments

Flags with percentage rules that haven't changed:

```
targetingRules: [{ percentageOptions: [...] }]
updatedAt: > 180 days ago
```

## Caveats

- **Don't remove flags during incidents**: Wait for stability
- **Check backend dependencies**: Some flags may be used server-side
- **Preserve audit trail**: Note why flags were removed
- **Coordinate with team**: Others may have context on flag purpose
