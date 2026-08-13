export const TIMEFRAME_CATALOG = [
  {
    operator: 'less_than_in_future',
    display: 'less than',
    direction: 'from_now',
    kind: 'relative',
  },
  {
    operator: 'less_than_in_past',
    display: 'less than',
    direction: 'ago',
    kind: 'relative',
  },
  {
    operator: 'within_the_next',
    display: 'less than or equal to',
    direction: 'from_now',
    kind: 'relative',
  },
  {
    operator: 'within_the_last',
    display: 'less than or equal to',
    direction: 'ago',
    kind: 'relative',
  },
  {
    operator: 'greater_than_in_past',
    display: 'greater than',
    direction: 'ago',
    kind: 'relative',
  },
  {
    operator: 'greater_than_in_future',
    display: 'greater than',
    direction: 'from_now',
    kind: 'relative',
  },
  {
    operator: 'at_least_in_future',
    display: 'greater than or equal to',
    direction: 'from_now',
    kind: 'relative',
  },
  {
    operator: 'at_least_in_past',
    display: 'greater than or equal to',
    direction: 'ago',
    kind: 'relative',
  },
  {
    operator: 'exactly_in_future',
    display: 'exactly',
    direction: 'from_now',
    kind: 'relative',
  },
  {
    operator: 'exactly_in_past',
    display: 'exactly',
    direction: 'ago',
    kind: 'relative',
  },
  {
    operator: 'before',
    display: 'before a specific date',
    direction: null,
    kind: 'static',
  },
  {
    operator: 'after',
    display: 'after a specific date',
    direction: null,
    kind: 'static',
  },
  {
    operator: 'between',
    display: 'between two dates',
    direction: null,
    kind: 'static',
  },
  {
    operator: 'specific',
    display: 'on a specific date',
    direction: null,
    kind: 'static',
  },
  {
    operator: 'all_time',
    display: 'all time',
    direction: null,
    kind: 'infinite',
  },
  {
    operator: 'none',
    display: 'none',
    direction: null,
    kind: 'infinite',
  },
];

const catalogByOperator = new Map(
  TIMEFRAME_CATALOG.map((entry) => [entry.operator, entry])
);

export const TIMEFRAME_DIRECTION_LABELS = {
  ago: 'ago',
  from_now: 'from now',
};

export function getCatalogEntry(operator) {
  return catalogByOperator.get(operator);
}

export function getAllowedEntries(show) {
  const allowed = new Set(show);
  return TIMEFRAME_CATALOG.filter((entry) => allowed.has(entry.operator));
}

export function getDisplayChoices(show) {
  const seen = new Set();
  const choices = [];

  for (const operator of show) {
    const entry = getCatalogEntry(operator);
    if (!entry || seen.has(entry.display)) continue;
    seen.add(entry.display);
    choices.push({ label: entry.display, value: entry.display });
  }

  return choices.sort((a, b) => a.label.localeCompare(b.label));
}

export function getDirectionChoices(display, show) {
  return getAllowedEntries(show)
    .filter((entry) => entry.display === display && entry.direction)
    .map((entry) => ({
      label: TIMEFRAME_DIRECTION_LABELS[entry.direction],
      value: entry.direction,
    }));
}

export function resolveTimeframeOperator(options) {
  const entries = getAllowedEntries(options.show).filter(
    (entry) => entry.display === options.display
  );
  if (entries.length === 0) return undefined;

  const relativeEntries = entries.filter(
    (entry) => entry.kind === 'relative' && entry.direction !== null
  );

  if (relativeEntries.length === 0) return entries[0]?.operator;

  if (options.direction) {
    return relativeEntries.find(
      (entry) => entry.direction === options.direction
    )?.operator;
  }

  const directions = options.preferredDirection
    ? [
        options.preferredDirection,
        options.preferredDirection === 'ago' ? 'from_now' : 'ago',
      ]
    : ['from_now', 'ago'];

  for (const direction of directions) {
    const match = relativeEntries.find(
      (entry) => entry.direction === direction
    );
    if (match) return match.operator;
  }

  return relativeEntries[0]?.operator;
}

export function isRelativeOperator(operator) {
  return getCatalogEntry(operator)?.kind === 'relative';
}

export function isStaticOperator(operator) {
  return getCatalogEntry(operator)?.kind === 'static';
}

export function isInfiniteOperator(operator) {
  return getCatalogEntry(operator)?.kind === 'infinite';
}
