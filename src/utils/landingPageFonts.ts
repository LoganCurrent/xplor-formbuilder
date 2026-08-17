import Fonts from '@/values/fonts';

const AVENIR = {
  label: 'Avenir',
  value: "'Avenir', Helvetica, Arial, sans-serif",
  safe: true,
};

function fontEntry(labelOrValue?: string | null) {
  if (!labelOrValue) {
    return AVENIR;
  }
  if (labelOrValue === AVENIR.label || labelOrValue === AVENIR.value) {
    return AVENIR;
  }
  return (
    Fonts.find(
      (item) => item.label === labelOrValue || item.value === labelOrValue
    ) || null
  );
}

export function landingPageFontOptions() {
  const hasAvenir = Fonts.some((item) => item.label === 'Avenir');
  const list = hasAvenir ? Fonts : [AVENIR, ...Fonts];
  return list.map((item) => ({
    label: item.label,
    value: item.label,
    style: { fontFamily: item.value },
  }));
}

export function cssFontFamily(labelOrValue?: string | null): string {
  const match = fontEntry(labelOrValue);
  if (match) {
    return match.value;
  }
  if (!labelOrValue) {
    return AVENIR.value;
  }
  if (labelOrValue.includes(',') || labelOrValue.includes("'")) {
    return labelOrValue;
  }
  return `'${labelOrValue}', sans-serif`;
}

export function googleFontHref(labelOrValue?: string | null): string | null {
  const match = fontEntry(labelOrValue);
  if (!match || match.safe) {
    return null;
  }
  const family = match.label.replace(/ /g, '+');
  return `https://fonts.googleapis.com/css2?family=${family}:ital,wght@0,400;0,600;0,700;1,400&display=swap`;
}

const loadedFontHrefs = new Set<string>();

export function ensureLandingPageFontLoaded(
  labelOrValue?: string | null
): void {
  const href = googleFontHref(labelOrValue);
  if (!href || loadedFontHrefs.has(href) || typeof document === 'undefined') {
    return;
  }
  loadedFontHrefs.add(href);
  if (document.querySelector(`link[href="${href}"]`)) {
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

export function pageFontLabel(
  chrome?: Record<string, unknown> | null
): string {
  const value = chrome && chrome['key-page-font-family'];
  return typeof value === 'string' && value.trim() ? value.trim() : 'Avenir';
}
