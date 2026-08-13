import { convertTo12HourFormat } from '@/utils/convert-to-12-hour-format';
import moment from 'moment';

describe('convertTo12HourFormat', () => {
  it('should convert a time in 24-hour format to 12-hour format AM', () => {
    const isoString = '2024-12-19T07:30:00Z';
    const result = convertTo12HourFormat(isoString, 'UTC');
    expect(result).toBe('7:30 AM');
  });

  it('should convert a time in 24-hour format to 12-hour format PM', () => {
    const isoString = '2024-12-19T15:45:00Z';
    const result = convertTo12HourFormat(isoString, 'UTC');
    expect(result).toBe('3:45 PM');
  });

  it('should handle midnight correctly (12:00 AM)', () => {
    const isoString = '2024-12-19T00:00:00Z';
    const result = convertTo12HourFormat(isoString, 'UTC');
    expect(result).toBe('12:00 AM');
  });

  it('should handle noon correctly (12:00 PM)', () => {
    const isoString = '2024-12-19T12:00:00Z';
    const result = convertTo12HourFormat(isoString, 'UTC');
    expect(result).toBe('12:00 PM');
  });

  it('should handle edge case with single-digit minutes', () => {
    const isoString = '2024-12-19T04:05:00Z';
    const result = convertTo12HourFormat(isoString, 'UTC');
    expect(result).toBe('4:05 AM');
  });

  it('should convert correctly for a different time zone offset', () => {
    const isoString = '2024-12-19T18:30:00+02:00';
    const result = convertTo12HourFormat(isoString, 'UTC');
    expect(result).toBe('6:30 PM');
  });

  it('should handle eastern timezone', () => {
    const isoString = '0000-01-01T18:30:00Z';
    const today = moment().format('YYYY-MM-DD');
    const expected = moment
      .utc(`${today}T18:30:00`)
      .tz('America/New_York')
      .format('h:mm A');

    const result = convertTo12HourFormat(isoString, 'America/New_York');
    expect(result).toBe(expected);
  });
});
