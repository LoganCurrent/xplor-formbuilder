import moment from 'moment';
import 'moment-timezone';
import numeral from 'numeral';
import pluralize from 'pluralize';
import store from '../store';

export function prettyNumber(number) {
  return numeral(number).format('0,0[.]00');
}

export function prettyPercentage(number) {
  return numeral(number).format('0[.]00%');
}

export function prettyCurrency(number, decimals = true) {
  if (!decimals) {
    return numeral(number).format('$0,0');
  }

  return numeral(number).format('$0,0.00');
}

export function humanDate(date, convertTz = true) {
  if (convertTz) {
    return moment
      .utc(date)
      .tz(store.getters.currentTimezone)
      .format('MMM Do Y');
  }

  return moment(date).format('MMMM Do Y');
}

export function humanDateDay(date, convertTz = true, showTime = false) {
  let m = convertTz
    ? moment.utc(date).tz(store.getters.currentTimezone)
    : moment(date);

  // Check if the date is today
  if (showTime) {
    if (m.isSame(moment(), 'day')) {
      const timeStr = m.format('h:mm A');
      return `today at ${timeStr}`;
    }

    return m.format('MMMM DD, YYYY') + ' at ' + m.format('h:mm A');
  }

  return m.format('MMMM DD, YYYY');
}

export function humanDateMin(date, convertTz = true) {
  if (convertTz) {
    return moment.utc(date).tz(store.getters.currentTimezone).format('MMM Do');
  }

  return moment(date).format('MMM Do');
}

export function humanDateTime(date, convertTz = true) {
  if (convertTz) {
    return moment
      .utc(date)
      .tz(store.getters.currentTimezone)
      .format('MMM Do Y [at] h:mma');
  }

  return moment(date).format('MMM Do Y [at] h:mma');
}

export function singularize(word) {
  return pluralize.singular(word);
}

export function dateTime(value) {
  return moment
    .utc(value)
    .tz(store.getters.currentTimezone)
    .format('MMM DD [at] h:mma');
}

export function maskEmail(email, fullname) {
  if (email.endsWith('@pike13')) {
    return fullname;
  }

  return email;
}

export function contactSource(source, metadata = null) {
  if (source === 'mindbody') {
    return 'MINDBODY';
  }

  if (source === 'pike13') {
    return 'Pike13';
  }

  if (source === 'brandbot') {
    const parsedMetadata = metadata ? JSON.parse(metadata) : {};

    if (parsedMetadata.entrance_form_id) {
      return 'Form Submission';
    }
    return 'Manual Upload';
  }

  if (source === 'sms') {
    return 'SMS';
  }

  if (source === 'marianatek') {
    return 'MarianaTek';
  }

  return source;
}

export function humanTime(datetime) {
  return moment(datetime).format('h:mma');
}

export function humanType(type) {
  let string = type.replaceAll('_', ' ');
  string = string
    .toLowerCase()
    .split(' ')
    .map((s) => s.charAt(0).toUpperCase() + s.substring(1))
    .join(' ');

  return string;
}

export function humanDateTimeTz(date, convertTz = true) {
  const tz = store.getters.currentTimezone;

  return convertTz
    ? moment.utc(date).tz(tz).format('MM/DD/YYYY [at] hh:mm A z')
    : moment(date).format('MM/DD/YYYY [at] hh:mm A z');
}

export function humanDateLocalTimeTz(date) {
  const timezone = store.getters.currentTimezone;

  if (timezone) {
    return moment(date).tz(timezone).format('[at] hh:mm A [on] MM/DD/YYYY');
  }
  return moment(date).format('[at] hh:mm A [on] MM/DD/YYYY');
}

export function humanDateDayMonthYear(date) {
  return moment(date).format('MM/DD/YYYY');
}
