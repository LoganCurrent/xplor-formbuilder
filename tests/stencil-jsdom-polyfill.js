// Polyfills for jsdom environment to ensure compatibility with tests
export default function (debug = false) {
  // hasAttribute might be missing on HTMLElement prototype in jsdom
  if (!HTMLElement.prototype.hasAttribute) {
    Object.defineProperty(HTMLElement.prototype, 'hasAttribute', {
      value: function (...args) {
        if (debug) {
          console.warn('hasAttribute called on', this, args);
        }
        return false;
      },
    });
  }

  // nodeType might be missing or not behave as expected
  if (!('nodeType' in HTMLElement.prototype)) {
    Object.defineProperty(HTMLElement.prototype, 'nodeType', {
      get: function () {
        if (debug) {
          console.warn('nodeType accessed on', this);
        }
        return 1;
      },
    });
  }

  // toJSON might be missing on HTMLElement prototype
  if (!HTMLElement.prototype.toJSON) {
    Object.defineProperty(HTMLElement.prototype, 'toJSON', {
      value: function (...args) {
        if (debug) {
          console.warn('toJSON called on', this, args);
        }
        return {};
      },
    });
  }
}
