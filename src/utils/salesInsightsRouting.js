export function shouldEmbedInsightsInTasks(featureFlags) {
  return featureFlags.useBridgeHub && !featureFlags.hideReportingSection;
}

export function isInsightsTabQuery(tab) {
  return typeof tab === 'string' && tab.toLowerCase() === 'insights';
}
