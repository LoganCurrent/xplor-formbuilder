interface XhbModule {
  register: () => void;
}

/**
 * CDN base URLs for XHB web component, pinned by environment.
 * These URLs should be updated once BBNA-131 is deployed.
 */
const XHB_CDN_BASE_URLS: Record<string, string> = {
  development: 'https://xplor.github.io/xcs-horizontal-builder',
  staging: 'https://xplor.github.io/xcs-horizontal-builder',
  production: 'https://xplor.github.io/xcs-horizontal-builder',
};

const XHB_CUSTOM_ELEMENT = 'xcs-horizontal-builder';

/**
 * Determines the current environment based on Vite environment variables.
 */
function getCurrentEnvironment(): string {
  const { MODE } = import.meta.env;
  return MODE === 'production' || MODE === 'staging' ? MODE : 'development';
}

/**
 * Gets the CDN base URL for the current environment.
 */
function getCdnBaseUrl(): string {
  const env = getCurrentEnvironment();
  return XHB_CDN_BASE_URLS[env] || XHB_CDN_BASE_URLS.development;
}

/**
 * Loader options for controlling callbacks when loading the XHB component.
 */
export interface LoaderOptions {
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

let isLoaded = false;
let isLoading = false;
const loadCallbacks: (() => void)[] = [];
const errorCallbacks: ((error: Error) => void)[] = [];
const promiseCallbacks: Array<{
  resolve: () => void;
  reject: (error: Error) => void;
}> = [];
let stylesheetElement: HTMLLinkElement | null = null;

function notifySuccess(): void {
  isLoaded = true;
  isLoading = false;

  loadCallbacks.forEach((cb) => cb());
  promiseCallbacks.forEach((cb) => cb.resolve());

  loadCallbacks.length = 0;
  errorCallbacks.length = 0;
  promiseCallbacks.length = 0;
}

function notifyError(error: Error): void {
  isLoading = false;

  errorCallbacks.forEach((cb) => cb(error));
  promiseCallbacks.forEach((cb) => cb.reject(error));

  loadCallbacks.length = 0;
  errorCallbacks.length = 0;
  promiseCallbacks.length = 0;
}

function ensureStylesheet(baseUrl: string): void {
  if (stylesheetElement) {
    return;
  }

  const existing = document.head.querySelector<HTMLLinkElement>(
    `link[href="${baseUrl}/${XHB_CUSTOM_ELEMENT}.css"]`
  );
  if (existing) {
    stylesheetElement = existing;
    return;
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `${baseUrl}/${XHB_CUSTOM_ELEMENT}.css`;
  document.head.appendChild(link);
  stylesheetElement = link;
}

/**
 * Loads the XHB web component from CDN, registers the custom element, and
 * injects its stylesheet. Handles deduplication and provides callbacks for
 * load and error events.
 *
 * @param options - Optional callbacks for load and error events
 * @returns Promise that resolves when the component is registered
 */
export async function loadHorizontalBuilder(
  options: LoaderOptions = {}
): Promise<void> {
  const { onLoad, onError } = options;

  // If already loaded / defined, execute callbacks immediately
  if (isLoaded || customElements.get(XHB_CUSTOM_ELEMENT)) {
    isLoaded = true;
    if (onLoad) onLoad();
    return;
  }

  if (onLoad) loadCallbacks.push(onLoad);
  if (onError) errorCallbacks.push(onError);

  // If already loading, queue this request
  if (isLoading) {
    return new Promise<void>((resolve, reject) => {
      promiseCallbacks.push({ resolve, reject });
    });
  }

  isLoading = true;

  const baseUrl = getCdnBaseUrl();
  const cdnUrl = `${baseUrl}/${XHB_CUSTOM_ELEMENT}.js`;

  try {
    ensureStylesheet(baseUrl);

    // Dynamic import so we can call the module's register() export.
    // Script-tag injection alone does not define the custom element.
    const conditionModule = (await import(
      /* @vite-ignore */
      cdnUrl
    )) as XhbModule;

    if (!customElements.get(XHB_CUSTOM_ELEMENT)) {
      conditionModule.register();
    }

    notifySuccess();
  } catch (err) {
    const error =
      err instanceof Error
        ? err
        : new Error(`Failed to load XHB script from ${cdnUrl}`);

    if (stylesheetElement?.parentNode) {
      stylesheetElement.parentNode.removeChild(stylesheetElement);
      stylesheetElement = null;
    }

    notifyError(error);
    throw error;
  }
}

/**
 * Returns whether the XHB component has been successfully loaded.
 */
export function isHorizontalBuilderLoaded(): boolean {
  return isLoaded;
}

/**
 * Resets the loader state (primarily for testing).
 * Removes the injected stylesheet to prevent duplicates on reload.
 */
export function resetLoaderState(): void {
  isLoaded = false;
  isLoading = false;
  loadCallbacks.length = 0;
  errorCallbacks.length = 0;
  promiseCallbacks.length = 0;

  if (stylesheetElement?.parentNode) {
    stylesheetElement.parentNode.removeChild(stylesheetElement);
    stylesheetElement = null;
  }
}
