export function GrowthHubHref2Vue(vue) {
  const s = document.getElementsByTagName('growth-hub')?.[0].shadowRoot;
  if (s) {
    s.addEventListener('click', function (e) {
      if (e.target?.parentElement?.tagName === 'A') {
        const href = e.target.parentElement?.href;
        let origin = window.location.origin;
        if (
          origin.includes('localhost') ||
          origin.includes('staging.brandbot.cloud')
        )
          origin = 'https://uat-staging.brandbot.cloud';
        if (href && href.startsWith(origin)) {
          e.preventDefault();
          e.stopPropagation();
          const path = href.replace(origin, '');
          if (vue.$route.path !== path) {
            vue.$router
              .push(path)
              .catch(() =>
                console.warn(
                  `Gracefully aborted route navigation to ${path}. This is not an error and most likely resulted from the corresponding route guard taking over.`
                )
              );
          }
        }
      }
    });
  }
}
