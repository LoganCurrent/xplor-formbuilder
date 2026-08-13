const MT_MADE_A_PURCHASE_CONDITION_UUID =
  '37a361cc-ded7-48b6-9d70-1c4b7aa08284';

function isMTSpecificPurchaseCondition(condition) {
  if (condition?.condition?.uuid !== MT_MADE_A_PURCHASE_CONDITION_UUID) {
    return false;
  }

  if (condition.all_purchase_types === true) {
    return false;
  }

  const purchaseOption = condition.purchase_option;

  return !purchaseOption || purchaseOption === 'specific';
}

export function hasRefreshableEntryRuleProductNames(rule) {
  if (!rule) {
    return false;
  }

  let conditions = rule;

  if (typeof rule === 'string') {
    try {
      conditions = JSON.parse(rule);
    } catch (error) {
      return false;
    }
  }

  if (!Array.isArray(conditions) || conditions.length === 0) {
    return false;
  }

  return conditions.some((condition) => {
    if (!isMTSpecificPurchaseCondition(condition)) {
      return false;
    }

    const purchases = condition.purchases || [];

    return purchases.some((purchase) => Boolean(purchase?.id));
  });
}
