/**
 * Whether to render RuleEnglishHybrid for a campaign automation item's send rule.
 * Mirrors visibility for template-driven (UIA) vs legacy quick conditions.
 *
 * @param {object|null|undefined} campaignItem
 * @returns {boolean}
 */
export function shouldShowBehaviorRuleEnglish(campaignItem) {
  const rule = campaignItem?.behavior_rule?.rule;
  const choice = campaignItem?.time_rule?.choice;
  if (
    !campaignItem?.behavior_rule ||
    !Array.isArray(rule) ||
    !rule.length ||
    choice === 'relative'
  ) {
    return false;
  }
  const c = rule[0]?.condition;
  if (!c) {
    return false;
  }
  if (c.template_uuid && c.template_version_uuid) {
    return true;
  }
  if (c.uuid === 'UIA' || c.vendor_condition_template_uuid) {
    return true;
  }
  return !c.quick;
}
