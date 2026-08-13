export function setIntercomVisibility(isVisible) {
  let retryCount = 0;
  const maxRetries = 20;

  const checkReady = setInterval(() => {
    if (window.Intercom) {
      clearInterval(checkReady);
      window.Intercom('update', {
        hide_default_launcher: isVisible,
      });
    } else if (retryCount >= maxRetries) {
      clearInterval(checkReady);
      console.warn('Intercom is not available after maximum retries.');
    }

    retryCount++;
  }, 1000);
}
