const urlPattern =
  /^(https?:\/\/)?(([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}|localhost|(?:\d{1,3}\.){3}\d{1,3})(:\d{1,5})?(?:[/?#][^\s]*)?$/i;

export const mergeTagPattern = /^\[%[a-zA-Z0-9_-]+%\]$/;

export const isValidUrl = (value) => {
  if (!value) {
    return false;
  }

  return urlPattern.test(String(value).trim());
};

export const isValidUrlOrMergeTag = (value) => {
  if (!value) {
    return false;
  }

  const stringValue = String(value);

  return mergeTagPattern.test(stringValue) || isValidUrl(stringValue);
};
