# Quick Reference: Find Stale Feature Flags

## Prerequisites

Requires ConfigCat MCP server (`user-ConfigCat`). If not configured, see the [ConfigCat MCP Server setup guide](https://configcat.com/docs/advanced/mcp-server/#prerequisites).

## First: Scope the Search

**Always ask the user which config to analyze before listing flags.**

Example prompt: "Which app/config would you like to analyze? For example: **BB Front End Web App**"

Common configs:

- `BB Front End Web App` (configId: `08db883e-75eb-4a5c-8ed2-e12d3ad3354e`)
- `UIA and BB API`
- `MOBILE APPS`

## Staleness Thresholds

| Priority   | Criteria                                 |
| ---------- | ---------------------------------------- |
| **High**   | ON/OFF for all + not updated in 90+ days |
| **Medium** | Simple config + not updated in 60+ days  |
| **Low**    | Has targeting rules OR updated recently  |

## MCP Commands

```bash
# List available configs
call_mcp_tool(server="user-ConfigCat", toolName="list-configs", arguments={"productId": "<product-id>"})

# List flags for a specific config (e.g., BB Front End Web App)
call_mcp_tool(server="user-ConfigCat", toolName="list-settings", arguments={"configId": "08db883e-75eb-4a5c-8ed2-e12d3ad3354e"})

# Get flag value
call_mcp_tool(server="user-ConfigCat", toolName="get-setting-value", arguments={"environmentId": "<env-id>", "settingId": <id>})

# Get flag metadata
call_mcp_tool(server="user-ConfigCat", toolName="get-setting", arguments={"settingId": <id>})
```

## Key Fields to Check

| Field            | Location             | What It Tells You           |
| ---------------- | -------------------- | --------------------------- |
| `defaultValue`   | get-setting-value-v2 | Current state (true/false)  |
| `targetingRules` | get-setting-value-v2 | Complexity (empty = simple) |
| `updatedAt`      | get-setting-value-v2 | Last value change           |
| `createdAt`      | get-setting          | Flag creation date          |

## Decision Matrix

| State       | Age        | Action                        |
| ----------- | ---------- | ----------------------------- |
| ON for all  | > 90 days  | Remove flag, keep feature     |
| OFF for all | > 90 days  | Remove flag AND feature code  |
| Targeting   | > 180 days | Review if rollout is complete |
| Any         | < 30 days  | Leave alone                   |

## Next Steps After Identification

Use `remove-stale-feature-flags` skill to:

1. Confirm flag state
2. Find code references
3. Remove dead code
4. Update tests
5. Create PR
