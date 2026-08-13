import { defineCustomElements } from '@xplortech/apollo-core/loader';
import '@testing-library/jest-dom';
import stencilJSDomPolyfill from 'tests/stencil-jsdom-polyfill';
import { config } from '@vue/test-utils';
import ApolloComponents from '@/utils/apollo-components-plugin';

if (!global.__STENCIL_DEFINED__) {
  defineCustomElements();
  stencilJSDomPolyfill();
  global.__STENCIL_DEFINED__ = true;
  config.global.plugins = [...config.global.plugins, ApolloComponents];
}

const oldWindowLocation = window.location;
const OLD_ENV = process.env;
const oldWindowLocalStorage = window.localStorage;

beforeAll(async () => {
  delete window.location;
  window.location = Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(oldWindowLocation),
      assign: {
        configurable: true,
        value: jest.fn(),
      },
      hostname: {
        configurable: true,
        writable: true,
        value: 'dummy.com',
      },
      href: {
        configurable: true,
        writable: true,
        value: '',
      },
      origin: {
        configurable: true,
        writable: true,
        value: '',
      },
    }
  );

  delete window.localStorage;
  window.localStorage = Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(oldWindowLocalStorage),
      getItem: {
        configurable: true,
        value: jest.fn(),
      },
      setItem: {
        configurable: true,
        value: jest.fn(),
      },
      removeItem: {
        configurable: true,
        value: jest.fn(),
      },
    }
  );

  process.env = { ...OLD_ENV }; // Make a copy

  window.sleep = function (ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  };

  Object.defineProperty(window, 'toCanonicalHost', {
    configurable: true,
    value: jest.fn(),
  });

  window.ResizeObserver = jest.fn(() => {
    return {
      observe: jest.fn(),
      disconnect: jest.fn(),
    };
  });
});

jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

// Ensure clearInterval exists for components (e.g. Conversations.vue beforeUnmount)
// Some Jest/JSDOM worker contexts may lack it; always provide a callable fallback
if (typeof global.clearInterval !== 'function') {
  global.clearInterval = jest.fn();
}
if (typeof window.clearInterval !== 'function') {
  window.clearInterval = jest.fn();
}

Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: jest.fn().mockResolvedValue(),
    readText: jest.fn().mockResolvedValue(''),
  },
  writable: true,
  configurable: true,
});

global.BroadcastChannel = jest.fn(() => ({
  onmessage: null,
  postMessage: jest.fn(),
  addEventListener: jest.fn((event, cb) => {
    this.onmessage = cb;
  }),
}));

// Polyfill crypto.randomUUID for Node.js test environment
// Use Node.js crypto module if available, otherwise provide a test-safe implementation
if (!global.crypto) {
  global.crypto = {};
}
if (!global.crypto.randomUUID) {
  try {
    // Try to use Node.js crypto module (Node 15+)
    const nodeCrypto = require('crypto');
    if (nodeCrypto.randomUUID) {
      global.crypto.randomUUID = nodeCrypto.randomUUID;
    } else {
      // Fallback for older Node versions: use crypto.randomBytes
      global.crypto.randomUUID = () => {
        const bytes = nodeCrypto.randomBytes(16);
        bytes[6] = (bytes[6] & 0x0f) | 0x40; // Version 4
        bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variant 10
        return Array.from(bytes)
          .map((b, i) =>
            [4, 6, 8, 10].includes(i)
              ? '-' + b.toString(16).padStart(2, '0')
              : b.toString(16).padStart(2, '0')
          )
          .join('');
      };
    }
  } catch (e) {
    // If crypto module is not available, use a test-only deterministic approach
    let counter = 0;
    global.crypto.randomUUID = () => {
      return `test-uuid-${counter++}-${Date.now()}`;
    };
  }
}

// Mock Canvas API for Apollo components
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: jest.fn(() => ({
    font: '',
    measureText: jest.fn(() => ({ width: 0 })),
    fillText: jest.fn(),
    clearRect: jest.fn(),
    beginPath: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    stroke: jest.fn(),
  })),
});

afterAll(() => {
  window.location = oldWindowLocation;
  window.localStorage = oldWindowLocalStorage;
  process.env = OLD_ENV;
});
