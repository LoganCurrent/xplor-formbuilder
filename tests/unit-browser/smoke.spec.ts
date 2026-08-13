import { describe, expect, it } from 'vitest';

describe('vitest browser smoke', () => {
  it('registers xpl-button and renders in light DOM', async () => {
    const host = document.createElement('xpl-button');
    host.textContent = 'Hello';
    document.body.appendChild(host);

    await customElements.whenDefined('xpl-button');
    await host.componentOnReady();

    expect(customElements.get('xpl-button')).toBeDefined();
    expect(host.textContent).toContain('Hello');
    expect(host.querySelector('button')).not.toBeNull();

    document.body.removeChild(host);
  });
});
