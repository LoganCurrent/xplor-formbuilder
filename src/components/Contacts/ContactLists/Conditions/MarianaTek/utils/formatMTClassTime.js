import store from '@/store';
import { convertTo12HourFormat } from '@/utils/convert-to-12-hour-format';

export default function formatMTClassTime(value) {
  const is12HourFormat = store.getters.featureFlags.mtClassTime12HourFormat;
  return is12HourFormat
    ? convertTo12HourFormat(value, store.getters.currentTimezone)
    : value;
}
