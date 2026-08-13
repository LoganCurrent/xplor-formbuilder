export default function updateLandingPageURL(str) {
  const mode = process.env.NODE_ENV !== 'production' ? 'staging' : `prod`;
  let formattedStr = str
    .replaceAll('landing-pages', `landing-page-service/${mode}`)
    .replaceAll('chunk-vendors', 'vendor');
  let bodyIndex = formattedStr.indexOf('</div>');
  let myscritp = `<script src="https://assets.brandbot.com/landing-page-service/${mode}/js/manifest.js"></script>`;
  if (formattedStr.indexOf('manifest.js') < 0) {
    formattedStr =
      formattedStr.substring(0, bodyIndex + 6) +
      myscritp +
      formattedStr.substring(bodyIndex + 6);
  }
  return formattedStr;
}
