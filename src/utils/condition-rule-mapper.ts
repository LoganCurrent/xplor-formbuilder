/**
 * Bidirectional mapper between BrandBot segment/smart-rule conditions and
 * XHB (Xplor Horizontal Builder) embedded condition identity fields.
 *
 * XHB serializes conditions as:
 *   { uuid: <templateUuid>, version_uuid: <versionUuid>, steps: [...] }
 *
 * BrandBot / UIA smart-rule API expects (same shape as generateConditionPayload):
 *   {
 *     uuid: 'UIA',
 *     frontend: true,
 *     vendor_condition_template_uuid: <templateUuid>,
 *     vendor_condition_template_version_uuid: <versionUuid>,
 *     steps: [...]
 *   }
 *
 * XHB ConditionCard looks up catalog entries by condition.uuid, so
 * initialRules must use the XHB shape when loading existing segments.
 *
 * Note: An earlier Phase 1 mapper converted simplified field/operator/value
 * rules to a hierarchical XHB groups format. That path was removed — XHB
 * natively uses UIA template/steps conditions.
 */

export interface XhbCondition {
  uuid?: string;
  version_uuid?: string;
  template_uuid?: string;
  template_version_uuid?: string;
  vendor_condition_template_uuid?: string;
  vendor_condition_template_version_uuid?: string;
  frontend?: boolean;
  steps?: unknown[];
  [key: string]: unknown;
}

export interface BrandbotCondition {
  uuid: 'UIA';
  frontend: true;
  vendor_condition_template_uuid: string;
  vendor_condition_template_version_uuid: string;
  steps: unknown[];
  [key: string]: unknown;
}

export interface SegmentRule {
  uid?: string;
  condition?: XhbCondition | Record<string, unknown> | null;
}

function getTemplateUuid(condition: XhbCondition): string | undefined {
  if (condition.vendor_condition_template_uuid) {
    return String(condition.vendor_condition_template_uuid);
  }
  if (condition.template_uuid) {
    return String(condition.template_uuid);
  }
  // XHB shape stores template id in uuid (not the literal 'UIA')
  if (condition.uuid && condition.uuid !== 'UIA') {
    return String(condition.uuid);
  }
  return undefined;
}

function getVersionUuid(condition: XhbCondition): string | undefined {
  if (condition.vendor_condition_template_version_uuid) {
    return String(condition.vendor_condition_template_version_uuid);
  }
  if (condition.template_version_uuid) {
    return String(condition.template_version_uuid);
  }
  if (condition.version_uuid) {
    return String(condition.version_uuid);
  }
  return undefined;
}

const CONDITION_IDENTITY_KEYS = [
  'uuid',
  'version_uuid',
  'template_uuid',
  'template_version_uuid',
  'vendor_condition_template_uuid',
  'vendor_condition_template_version_uuid',
  'frontend',
] as const;

function omitIdentityFields(condition: XhbCondition): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...condition };
  for (const key of CONDITION_IDENTITY_KEYS) {
    delete rest[key];
  }
  delete rest.steps;
  return rest;
}

type MultiselectSelectedEntry = {
  id?: string | number;
  name?: string;
  value?: string | number;
  [key: string]: unknown;
};

/**
 * XHB MultiselectField reads `selected_value[].value` for checkbox state.
 * BrandBot persists `{ id, name }`. Ensure `value` exists when loading into XHB.
 */
function toXhbMultiselectEntry(entry: unknown): unknown {
  if (entry == null || typeof entry !== 'object') {
    return entry;
  }
  const item = entry as MultiselectSelectedEntry;
  if (item.value != null) {
    return item;
  }
  return {
    ...item,
    value: item.id ?? item.name,
  };
}

/**
 * BrandBot MultiselectField keys selections on `id` / `name`. XHB may persist
 * `{ name, value }` after options are normalized for the slideout.
 */
function toBrandbotMultiselectEntry(entry: unknown): unknown {
  if (entry == null || typeof entry !== 'object') {
    return entry;
  }
  const item = entry as MultiselectSelectedEntry;
  if (item.id != null) {
    return item;
  }
  return {
    ...item,
    id: item.value ?? item.id,
  };
}

function mapMultiselectSteps(
  steps: unknown[],
  mapEntry: (entry: unknown) => unknown
): unknown[] {
  return steps.map((step) => {
    if (!step || typeof step !== 'object') {
      return step;
    }
    const s = step as Record<string, unknown>;
    if (s.type !== 'multiselect' || !Array.isArray(s.selected_value)) {
      return step;
    }
    return {
      ...s,
      selected_value: s.selected_value.map(mapEntry),
    };
  });
}

/**
 * Convert an XHB (or mixed) condition into the BrandBot smart-rule API shape.
 */
export function toBrandbotConditionPayload(
  condition: XhbCondition
): BrandbotCondition {
  const templateUuid = getTemplateUuid(condition);
  const versionUuid = getVersionUuid(condition);

  if (!templateUuid || !versionUuid) {
    throw new Error(
      'Cannot serialize condition: missing template or version UUID'
    );
  }

  const steps = Array.isArray(condition.steps)
    ? mapMultiselectSteps(condition.steps, toBrandbotMultiselectEntry)
    : [];

  return {
    ...omitIdentityFields(condition),
    uuid: 'UIA',
    frontend: true,
    vendor_condition_template_uuid: templateUuid,
    vendor_condition_template_version_uuid: versionUuid,
    steps,
  };
}

/**
 * Convert a BrandBot smart-rule condition into the XHB embedded shape.
 */
export function toXhbConditionPayload(condition: XhbCondition): XhbCondition {
  const templateUuid = getTemplateUuid(condition);
  const versionUuid = getVersionUuid(condition);

  if (!templateUuid || !versionUuid) {
    throw new Error(
      'Cannot load condition into XHB: missing template or version UUID'
    );
  }

  const steps = Array.isArray(condition.steps)
    ? mapMultiselectSteps(condition.steps, toXhbMultiselectEntry)
    : [];

  return {
    ...omitIdentityFields(condition),
    uuid: templateUuid,
    version_uuid: versionUuid,
    steps,
  };
}

/**
 * Map segment rules from XHB → BrandBot API for save.
 */
export function toBrandbotSegmentRules(
  rules: SegmentRule[]
): Array<{ condition: BrandbotCondition }> {
  return rules
    .filter((rule) => rule?.condition != null)
    .map((rule) => ({
      condition: toBrandbotConditionPayload(rule.condition as XhbCondition),
    }));
}

/**
 * Map segment rules from BrandBot API → XHB for initialRules.
 */
export function toXhbSegmentRules(
  rules: SegmentRule[]
): Array<{ uid?: string; condition?: XhbCondition | null }> {
  return rules.map((rule) => {
    if (!rule?.condition) {
      return { ...rule, condition: rule?.condition ?? null };
    }
    return {
      ...rule,
      condition: toXhbConditionPayload(rule.condition as XhbCondition),
    };
  });
}
