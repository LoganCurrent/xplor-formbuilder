jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {
      currentTimezone: 'America/New_York',
    },
  },
}));

import store from '@/store';
import {
  contactSource,
  dateTime,
  humanDate,
  humanDateDay,
  humanDateDayMonthYear,
  humanDateLocalTimeTz,
  humanDateMin,
  humanDateTime,
  humanDateTimeTz,
  humanTime,
  humanType,
  maskEmail,
  prettyCurrency,
  prettyNumber,
  prettyPercentage,
  singularize,
} from '@/utils/filters';

describe('utils/filters.js', () => {
  beforeEach(() => {
    store.getters.currentTimezone = 'America/New_York';
  });
  describe('prettyNumber', () => {
    it('formats numbers with grouping and optional decimals', () => {
      expect(prettyNumber(1234.5)).toBe('1,234.50');
      expect(prettyNumber(1000)).toBe('1,000');
    });
  });

  describe('prettyPercentage', () => {
    it('formats values as percentages', () => {
      expect(prettyPercentage(0.125)).toBe('12.50%');
    });
  });

  describe('prettyCurrency', () => {
    it('formats currency with decimals by default', () => {
      expect(prettyCurrency(1234.5)).toBe('$1,234.50');
    });

    it('formats currency without decimals when requested', () => {
      expect(prettyCurrency(1234.5, false)).toBe('$1,235');
    });
  });

  describe('humanDate', () => {
    it('formats dates in the account timezone by default', () => {
      expect(humanDate('2024-01-15T17:00:00Z')).toBe('Jan 15th 2024');
    });

    it('formats dates without timezone conversion when convertTz is false', () => {
      expect(humanDate('2024-01-15T12:00:00', false)).toBe('January 15th 2024');
    });
  });

  describe('humanDateDay', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('formats dates with month, day, and year', () => {
      expect(humanDateDay('2024-01-15T12:00:00', false)).toBe(
        'January 15, 2024'
      );
    });

    it('returns today at time when showTime is true and date is today', () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2024-06-15T18:00:00.000Z'));

      expect(humanDateDay('2024-06-15T14:30:00', false, true)).toBe(
        'today at 2:30 PM'
      );
    });

    it('returns full datetime when showTime is true and date is not today', () => {
      expect(humanDateDay('2024-01-15T14:30:00', false, true)).toBe(
        'January 15, 2024 at 2:30 PM'
      );
    });

    it('converts timezone when convertTz is true', () => {
      expect(humanDateDay('2024-01-15T17:00:00Z', true, false)).toBe(
        'January 15, 2024'
      );
    });
  });

  describe('humanDateMin', () => {
    it('formats short dates with timezone conversion by default', () => {
      expect(humanDateMin('2024-01-15T17:00:00Z')).toBe('Jan 15th');
    });

    it('formats short dates without timezone conversion', () => {
      expect(humanDateMin('2024-01-15T12:00:00', false)).toBe('Jan 15th');
    });
  });

  describe('humanDateTime', () => {
    it('formats date and time with timezone conversion by default', () => {
      expect(humanDateTime('2024-01-15T17:00:00Z')).toBe(
        'Jan 15th 2024 at 12:00pm'
      );
    });

    it('formats date and time without timezone conversion', () => {
      expect(humanDateTime('2024-01-15T14:30:00', false)).toBe(
        'Jan 15th 2024 at 2:30pm'
      );
    });
  });

  describe('singularize', () => {
    it('returns the singular form of a word', () => {
      expect(singularize('contacts')).toBe('contact');
    });
  });

  describe('dateTime', () => {
    it('formats utc datetime in the account timezone', () => {
      expect(dateTime('2024-01-15T17:00:00Z')).toBe('Jan 15 at 12:00pm');
    });
  });

  describe('maskEmail', () => {
    it('returns fullname for pike13 emails', () => {
      expect(maskEmail('user@pike13', 'Jane Doe')).toBe('Jane Doe');
    });

    it('returns the email for non-pike13 addresses', () => {
      expect(maskEmail('user@example.com', 'Jane Doe')).toBe(
        'user@example.com'
      );
    });
  });

  describe('contactSource', () => {
    it.each([
      ['mindbody', null, 'MINDBODY'],
      ['pike13', null, 'Pike13'],
      ['sms', null, 'SMS'],
      ['marianatek', null, 'MarianaTek'],
      ['other-vendor', null, 'other-vendor'],
    ])('maps %s to %s', (source, metadata, expected) => {
      expect(contactSource(source, metadata)).toBe(expected);
    });

    it('maps brandbot manual uploads and form submissions', () => {
      expect(contactSource('brandbot')).toBe('Manual Upload');
      expect(
        contactSource('brandbot', JSON.stringify({ entrance_form_id: 99 }))
      ).toBe('Form Submission');
    });
  });

  describe('humanTime', () => {
    it('formats a datetime as time only', () => {
      expect(humanTime('2024-01-15T14:30:00')).toBe('2:30pm');
    });
  });

  describe('humanType', () => {
    it('title-cases underscored type strings', () => {
      expect(humanType('email_campaign')).toBe('Email Campaign');
    });
  });

  describe('humanDateTimeTz', () => {
    it('formats datetime with timezone abbreviation when convertTz is true', () => {
      expect(humanDateTimeTz('2024-01-15T17:00:00Z')).toMatch(
        /^01\/15\/2024 at 12:00 PM /
      );
    });

    it('formats datetime without conversion when convertTz is false', () => {
      expect(humanDateTimeTz('2024-01-15T14:30:00', false)).toMatch(
        /^01\/15\/2024 at 02:30 PM /
      );
    });
  });

  describe('humanDateLocalTimeTz', () => {
    it('formats local datetime using the account timezone', () => {
      expect(humanDateLocalTimeTz('2024-01-15T19:30:00Z')).toBe(
        'at 02:30 PM on 01/15/2024'
      );
    });

    it('formats local datetime without timezone conversion when timezone is missing', () => {
      store.getters.currentTimezone = null;
      expect(humanDateLocalTimeTz('2024-01-15T14:30:00')).toMatch(
        /^at \d{2}:\d{2} PM on 01\/15\/2024$/
      );
    });
  });

  describe('humanDateDayMonthYear', () => {
    it('formats dates as MM/DD/YYYY', () => {
      expect(humanDateDayMonthYear('2024-01-15T14:30:00')).toBe('01/15/2024');
    });
  });
});
