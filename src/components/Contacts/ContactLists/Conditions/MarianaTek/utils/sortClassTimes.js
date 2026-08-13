import store from '@/store';

const getFormattedDate = (time) => {
  const currentDate = new Date();
  const [hour, minute] = time.split('T')[1].split(':');
  return new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    currentDate.getDate(),
    hour,
    minute
  );
};

export default function sortClassTimes(classTimes) {
  const is12HourFormat = store.getters.featureFlags.mtClassTime12HourFormat;

  if (!classTimes || typeof classTimes !== 'object') {
    return {};
  }

  if (!is12HourFormat) {
    return classTimes;
  }

  return Object.values(classTimes)
    .sort((a, b) => {
      const dateA = getFormattedDate(a.name);
      const dateB = getFormattedDate(b.name);
      return dateA.getTime() - dateB.getTime();
    })
    .reduce((obj, value, index) => {
      obj[index] = value;
      return obj;
    }, {});
}
