# Examples: Find Stale Feature Flags

## Example 1: Fully Rolled Out Feature

**Scenario**: A feature flag that's been ON for all users for 6 months.

**ConfigCat Response**:
```json
{
  "defaultValue": { "boolValue": true },
  "targetingRules": [],
  "updatedAt": "2025-07-15T10:30:00Z"
}
```

**Analysis**:
- State: ON for all (defaultValue=true, no targeting rules)
- Days since update: 195 days
- Priority: **HIGH**
- Action: Remove flag, keep feature code

---

## Example 2: Killed Feature

**Scenario**: A feature that was turned off and abandoned.

**ConfigCat Response**:
```json
{
  "defaultValue": { "boolValue": false },
  "targetingRules": [],
  "updatedAt": "2025-05-01T14:20:00Z"
}
```

**Analysis**:
- State: OFF for all
- Days since update: 270 days
- Priority: **HIGH**
- Action: Remove flag AND all associated feature code

---

## Example 3: Active Rollout (Don't Remove)

**Scenario**: A feature being gradually rolled out.

**ConfigCat Response**:
```json
{
  "defaultValue": { "boolValue": false },
  "targetingRules": [
    {
      "conditions": [],
      "percentageOptions": [
        { "percentage": 50, "value": { "boolValue": true } },
        { "percentage": 50, "value": { "boolValue": false } }
      ]
    }
  ],
  "updatedAt": "2026-01-10T09:00:00Z"
}
```

**Analysis**:
- State: Percentage rollout (50/50)
- Days since update: 18 days
- Priority: **LOW**
- Action: Leave alone - active experiment

---

## Example 4: Stale Rollout (Needs Review)

**Scenario**: A percentage rollout that hasn't been touched in months.

**ConfigCat Response**:
```json
{
  "defaultValue": { "boolValue": false },
  "targetingRules": [
    {
      "conditions": [],
      "percentageOptions": [
        { "percentage": 90, "value": { "boolValue": true } },
        { "percentage": 10, "value": { "boolValue": false } }
      ]
    }
  ],
  "updatedAt": "2025-06-01T11:00:00Z"
}
```

**Analysis**:
- State: Percentage rollout (90/10)
- Days since update: 240 days
- Priority: **MEDIUM** (should probably be 100% by now)
- Action: Review with team - likely should complete rollout

---

## Example 5: Targeted by Account

**Scenario**: A feature enabled only for specific accounts.

**ConfigCat Response**:
```json
{
  "defaultValue": { "boolValue": false },
  "targetingRules": [
    {
      "conditions": [
        {
          "comparisonAttribute": "account_id",
          "comparator": "isOneOf",
          "comparisonValue": ["123", "456", "789"]
        }
      ],
      "value": { "boolValue": true }
    }
  ],
  "updatedAt": "2025-09-15T08:30:00Z"
}
```

**Analysis**:
- State: Targeted (3 specific accounts)
- Days since update: 135 days
- Priority: **MEDIUM**
- Action: Review - is this a beta? Should it go to all users?

---

## Sample Report Output

```markdown
# Stale Feature Flags Report

Generated: 2026-01-28
Environment: Production

## High Priority (Recommend Removal)

| Flag Name | State | Days Since Update | Action |
|-----------|-------|-------------------|--------|
| newDashboard | ON for all | 195 | Remove flag, keep feature |
| experimentalChat | OFF for all | 270 | Remove flag and dead code |
| campaignsSkippedStat | ON for all | 180 | Remove flag, keep feature |

## Medium Priority (Worth Reviewing)

| Flag Name | State | Days Since Update | Notes |
|-----------|-------|-------------------|-------|
| betaReporting | 90% rollout | 240 | Complete rollout? |
| vipFeature | 3 accounts | 135 | Expand or remove? |

## Low Priority (Monitor)

| Flag Name | State | Days Since Update | Notes |
|-----------|-------|-------------------|-------|
| newCheckout | 50% rollout | 18 | Active experiment |
| darkMode | ON for all | 25 | Recently completed |
```

---

## Running the Analysis

### Step 1: Scope the search
```
User: Use find-stale-feature-flags skill to analyze our feature flags

Agent: Which app/config would you like to analyze for stale feature flags?
       For example: **BB Front End Web App**
       
       I can list all available configs if you're not sure.

User: BB Front End Web App
```

### Step 2: Get all flags for that config
```
Agent: *Lists settings for BB Front End Web App config*
       *Analyzes each flag for staleness indicators*
       *Generates report with recommendations*