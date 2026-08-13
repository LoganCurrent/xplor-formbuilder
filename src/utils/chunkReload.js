/**
 * Recovery for failed lazy-loaded route chunks (XPL-1436).
 *
 * The app code-splits routes into hashed JS/CSS files. After a deploy the old
 * hashed files are removed from S3, so a tab opened before the release fails its
 * next dynamic `import()` and renders nothing (which also blanks the embedded
 * Growth Hub nav). Vite wraps every route import in its module-preload helper,
 * which dispatches a `vite:preloadError` window event when a JS *or* CSS chunk
 * dep fails to load. We listen for that event (in main.js) and reload once to
 * fetch the freshly deployed `index.html`.
 *
 * Because `vite:preloadError` fires only for genuine preload failures, no error
 * message sniffing is needed — the event itself is the signal.
 */

export const CHUNK_RELOAD_FLAG = 'bb:chunk-reload';

/**
 * Reloads the page once to recover from a failed chunk load. A sessionStorage
 * flag guards against reload loops if the failure persists after reloading.
 * @param {{ storage?: Storage, reload?: () => void }} [options]
 * @returns {boolean} whether a reload was triggered.
 */
export function reloadOnceForChunkError(options = {}) {
  const {
    storage = window.sessionStorage,
    reload = () => window.location.reload(),
  } = options;

  let alreadyReloaded = false;
  try {
    alreadyReloaded = storage.getItem(CHUNK_RELOAD_FLAG) === 'true';
  } catch {
    alreadyReloaded = false;
  }
  if (alreadyReloaded) {
    return false;
  }

  // Only reload if we can persist the guard flag. If storage is unavailable
  // (private mode, quota) we cannot detect a repeat reload, so reloading could
  // loop forever when the failure persists. Skipping the reload falls back to
  // the prior behavior (manual refresh) for that rare case.
  let guardPersisted = false;
  try {
    storage.setItem(CHUNK_RELOAD_FLAG, 'true');
    guardPersisted = storage.getItem(CHUNK_RELOAD_FLAG) === 'true';
  } catch {
    guardPersisted = false;
  }
  if (!guardPersisted) {
    return false;
  }

  reload();
  return true;
}

/**
 * Clears the reload guard, e.g. after a successful navigation, so a later
 * deploy can recover again.
 * @param {{ storage?: Storage }} [options]
 */
export function clearChunkReloadFlag(options = {}) {
  const { storage = window.sessionStorage } = options;
  try {
    storage.removeItem(CHUNK_RELOAD_FLAG);
  } catch {
    // Ignore storage failures.
  }
}
