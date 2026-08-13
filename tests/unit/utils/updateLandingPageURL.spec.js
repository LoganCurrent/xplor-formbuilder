import updateLandingPageURL from '@/utils/updateLandingPageURL';

const STAGING_MANIFEST =
  '<script src="https://assets.brandbot.com/landing-page-service/staging/js/manifest.js"></script>';
const PROD_MANIFEST =
  '<script src="https://assets.brandbot.com/landing-page-service/prod/js/manifest.js"></script>';

describe('updateLandingPageURL', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  describe('asset path rewriting (non-production)', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'test';
    });

    it('rewrites landing-pages to the staging landing-page-service path', () => {
      const input = '<div>x</div><img src="/landing-pages/img/logo.png" />';
      const result = updateLandingPageURL(input);
      expect(result).toContain('/landing-page-service/staging/img/logo.png');
      expect(result).not.toContain('/landing-pages/img/logo.png');
    });

    it('rewrites chunk-vendors to vendor', () => {
      const input = '<div></div><script src="/js/chunk-vendors.js"></script>';
      const result = updateLandingPageURL(input);
      expect(result).toContain('/js/vendor.js');
      expect(result).not.toContain('chunk-vendors');
    });

    it('replaces every occurrence, not just the first', () => {
      const input =
        '<div></div><link href="/landing-pages/a.css" /><link href="/landing-pages/b.css" />';
      const result = updateLandingPageURL(input);
      const matches = result.match(/landing-page-service\/staging/g) || [];
      // two rewritten asset paths plus the injected manifest script
      expect(matches.length).toBe(3);
      expect(result).not.toContain('/landing-pages/');
    });
  });

  describe('manifest script injection', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'test';
    });

    it('injects the manifest script immediately after the first </div>', () => {
      const input = '<div>header</div><div>body</div>';
      const result = updateLandingPageURL(input);
      expect(result).toBe(
        `<div>header</div>${STAGING_MANIFEST}<div>body</div>`
      );
    });

    it('does not inject a second script when manifest.js is already present', () => {
      const input = `<div>header</div>${STAGING_MANIFEST}<div>body</div>`;
      const result = updateLandingPageURL(input);
      const occurrences = result.split('manifest.js').length - 1;
      expect(occurrences).toBe(1);
      expect(result).toBe(input);
    });

    it('still injects the manifest script when no </div> is present', () => {
      const input = '<span>no closing div here</span>';
      const result = updateLandingPageURL(input);
      expect(result).toContain(STAGING_MANIFEST);
    });

    it('is idempotent: a second pass does not add another manifest script', () => {
      const input = '<div>header</div><div>body</div>';
      const once = updateLandingPageURL(input);
      const twice = updateLandingPageURL(once);
      expect(twice).toBe(once);
    });
  });

  describe('production mode', () => {
    beforeEach(() => {
      process.env.NODE_ENV = 'production';
    });

    it('uses the prod landing-page-service path and prod manifest script', () => {
      const input = '<div></div><img src="/landing-pages/img/logo.png" />';
      const result = updateLandingPageURL(input);
      expect(result).toContain('/landing-page-service/prod/img/logo.png');
      expect(result).toContain(PROD_MANIFEST);
      expect(result).not.toContain('/landing-page-service/staging/');
    });
  });
});
