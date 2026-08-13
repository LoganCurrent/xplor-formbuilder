// Characterization tests: lock in current src/mjml/index.js behavior, not a prescriptive
// spec. markAsFooterElement has asymmetric root vs nested matching; see describe below.
import { getMjmlDefaultObject, markAsFooterElement, seedUuids } from '@/mjml';

const UUID_CSS_CLASS_PATTERN = /bb-hover bb-edit bb-delete bb-uuid-[a-f0-9-]+/;

describe('getMjmlDefaultObject', () => {
  it('returns default content and editor css-class for any tag', () => {
    const result = getMjmlDefaultObject('mj-image');

    expect(result).toEqual({
      tagName: 'mj-image',
      content: 'Hello World.',
      attributes: {
        'css-class': expect.stringMatching(UUID_CSS_CLASS_PATTERN),
      },
    });
  });

  it('includes mj-button default attributes', () => {
    const { attributes } = getMjmlDefaultObject('mj-button');

    expect(attributes.align).toBe('center');
    expect(attributes['background-color']).toBe('#414141');
    expect(attributes.color).toBe('#ffffff');
    expect(attributes['css-class']).toMatch(UUID_CSS_CLASS_PATTERN);
    expect(attributes.href).toBeNull();
  });

  it('includes mj-divider default attributes', () => {
    const { attributes } = getMjmlDefaultObject('mj-divider');

    expect(attributes['border-color']).toBe('#000000');
    expect(attributes['border-width']).toBe('4px');
    expect(attributes.width).toBe('100%');
  });

  it('includes mj-text default attributes', () => {
    const { attributes } = getMjmlDefaultObject('mj-text');

    expect(attributes.align).toBe('left');
    expect(attributes.color).toBe('#000000');
    expect(attributes['line-height']).toBe('1');
    expect(attributes['font-weight']).toBeNull();
  });

  it('includes mj-spacer null placeholder attributes', () => {
    const { attributes } = getMjmlDefaultObject('mj-spacer');

    expect(attributes.padding).toBeNull();
    expect(attributes.width).toBeNull();
    expect(attributes.direction).toBeNull();
  });

  it('includes only base attributes for mj-social (no tag-specific defaults)', () => {
    const { attributes } = getMjmlDefaultObject('mj-social');

    expect(Object.keys(attributes)).toEqual(['css-class']);
    expect(attributes['css-class']).toMatch(UUID_CSS_CLASS_PATTERN);
  });

  it('generates a unique css-class uuid on each call', () => {
    const first = getMjmlDefaultObject('mj-text').attributes['css-class'];
    const second = getMjmlDefaultObject('mj-text').attributes['css-class'];

    expect(first).not.toBe(second);
  });
});

describe('seedUuids', () => {
  it('replaces bb-uuid placeholders on the root element', () => {
    const input = JSON.stringify({
      tagName: 'mj-text',
      attributes: { 'css-class': 'bb-hover bb-uuid-placeholder' },
    });

    const result = seedUuids(input);

    expect(result.attributes['css-class']).toMatch(
      /bb-hover bb-uuid-[a-f0-9-]+-placeholder/
    );
    expect(result.attributes['css-class']).not.toContain('bb-uuid-placeholder');
  });

  it('replaces bb-uuid placeholders on nested elements', () => {
    const input = JSON.stringify({
      tagName: 'mj-section',
      attributes: { 'css-class': 'section bb-uuid-root' },
      children: {
        0: {
          tagName: 'mj-text',
          attributes: { 'css-class': 'bb-uuid-child' },
        },
      },
    });

    const result = seedUuids(input);

    expect(result.attributes['css-class']).toMatch(/bb-uuid-[a-f0-9-]+-root/);
    expect(result.children['0'].attributes['css-class']).toMatch(
      /^bb-uuid-[a-f0-9-]+-child$/
    );
  });

  it('assigns different uuids to sibling elements', () => {
    const input = JSON.stringify({
      tagName: 'mj-section',
      attributes: { 'css-class': 'bb-uuid-section' },
      children: {
        0: {
          tagName: 'mj-text',
          attributes: { 'css-class': 'bb-uuid-a' },
        },
        1: {
          tagName: 'mj-text',
          attributes: { 'css-class': 'bb-uuid-b' },
        },
      },
    });

    const result = seedUuids(input);
    const first = result.children['0'].attributes['css-class'];
    const second = result.children['1'].attributes['css-class'];

    expect(first).not.toBe(second);
  });

  it('recurses into nested objects without a direct bb-uuid css-class', () => {
    const input = JSON.stringify({
      tagName: 'mj-wrapper',
      children: {
        inner: {
          tagName: 'mj-text',
          attributes: { 'css-class': 'bb-uuid-deep' },
        },
      },
    });

    const result = seedUuids(input);

    expect(result.children.inner.attributes['css-class']).toMatch(
      /^bb-uuid-[a-f0-9-]+-deep$/
    );
  });

  it('throws when given malformed JSON', () => {
    expect(() => seedUuids('{ not valid json')).toThrow(SyntaxError);
  });
});

// Root wrappers match on mj-wrapper alone; direct children need bb-uuid + mj-wrapper.
// Deeply nested wrappers without bb-uuid are marked only via recursive re-entry.
describe('markAsFooterElement', () => {
  it('appends bb-footer to a root mj-wrapper element', () => {
    const mjml = {
      tagName: 'mj-wrapper',
      attributes: { 'css-class': 'mj-wrapper custom' },
    };

    const result = markAsFooterElement(mjml);

    expect(result.attributes['css-class']).toBe('mj-wrapper custom bb-footer');
  });

  it('does not modify elements without mj-wrapper in css-class', () => {
    const mjml = {
      tagName: 'mj-text',
      attributes: { 'css-class': 'bb-uuid-text' },
    };

    const result = markAsFooterElement(mjml);

    expect(result.attributes['css-class']).toBe('bb-uuid-text');
  });

  it('appends bb-footer to nested mj-wrapper elements that include bb-uuid', () => {
    const mjml = {
      tagName: 'mj-body',
      children: {
        0: {
          tagName: 'mj-wrapper',
          attributes: { 'css-class': 'bb-uuid mj-wrapper footer-block' },
        },
      },
    };

    const result = markAsFooterElement(mjml);

    expect(result.children['0'].attributes['css-class']).toBe(
      'bb-uuid mj-wrapper footer-block bb-footer'
    );
  });

  it('recurses to mark deeply nested mj-wrapper elements', () => {
    const mjml = {
      tagName: 'mj-body',
      children: {
        section: {
          tagName: 'mj-section',
          children: {
            wrapper: {
              tagName: 'mj-wrapper',
              attributes: { 'css-class': 'mj-wrapper nested' },
            },
          },
        },
      },
    };

    const result = markAsFooterElement(mjml);

    expect(
      result.children.section.children.wrapper.attributes['css-class']
    ).toBe('mj-wrapper nested bb-footer');
  });

  it('composes with seedUuids for footer copy workflows', () => {
    const payload = JSON.stringify({
      tagName: 'mj-wrapper',
      attributes: { 'css-class': 'mj-wrapper bb-uuid-copy' },
    });

    const result = markAsFooterElement(seedUuids(payload));

    expect(result.attributes['css-class']).toMatch(/mj-wrapper bb-uuid-/);
    expect(result.attributes['css-class']).toContain('bb-footer');
  });
});
