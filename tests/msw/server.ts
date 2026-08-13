import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

/**
 * Specs run in a real Chromium tab, so interception goes through a service
 * worker (msw/browser) rather than Node request interception (msw/node).
 * Started once in tests/setup-browser.ts.
 */
export const worker = setupWorker(...handlers);
