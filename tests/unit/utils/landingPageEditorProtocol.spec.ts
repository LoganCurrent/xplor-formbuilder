import { injectDesignModeFlag } from '@/utils/landingPageEditorProtocol';

describe('landingPageEditorProtocol', () => {
  it('injects the design mode flag before the app mount node', () => {
    const html = '<body><div id="app" v-cloak></div></body>';
    const result = injectDesignModeFlag(html);
    expect(result).toContain('window.__BRANDBOT_DESIGN_MODE__=true');
    expect(result.indexOf('__BRANDBOT_DESIGN_MODE__')).toBeLessThan(
      result.indexOf('id="app"')
    );
  });
});
