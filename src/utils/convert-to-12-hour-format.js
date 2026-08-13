import moment from 'moment';
import 'moment-timezone';

export function convertTo12HourFormat(value, timezone) {
  try {
    // Extract just the time part from the special ISO string
    const timeMatch = value.match(/T(\d{2}:\d{2}:\d{2})/);
    if (!timeMatch) return '';

    const timeOnly = timeMatch[1];

    // Create a moment object for today with the extracted time
    const today = moment().format('YYYY-MM-DD');
    const dateTimeString = `${today}T${timeOnly}`;

    if (timezone) {
      return moment.utc(dateTimeString).tz(timezone).format('h:mm A');
    }

    return moment(dateTimeString).format('h:mm A');
  } catch (error) {
    console.error('Error converting time format:', error);
    return '';
  }
}
