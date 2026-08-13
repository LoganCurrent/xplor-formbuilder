import {
  isValidUrl,
  isValidUrlOrMergeTag,
  mergeTagPattern,
} from '@/utils/urlValidation';

describe('urlValidation', () => {
  it('accepts exact merge tag syntax', () => {
    expect(mergeTagPattern.test('[%redirect_url%]')).toBe(true);
    expect(isValidUrlOrMergeTag('[%redirect_url%]')).toBe(true);
  });

  it('rejects merge tags padded with whitespace', () => {
    expect(mergeTagPattern.test(' [%redirect_url%]')).toBe(false);
    expect(isValidUrlOrMergeTag(' [%redirect_url%]')).toBe(false);
  });

  it('still accepts urls with surrounding whitespace', () => {
    expect(isValidUrl(' https://example.com/checkout ')).toBe(true);
    expect(isValidUrlOrMergeTag(' https://example.com/checkout ')).toBe(true);
  });
});
