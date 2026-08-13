const baseUrl = Cypress.config('baseUrl');

Cypress.Commands.add('login', (email, password) => {
  cy.visit('/');

  const isLegacyLogin =
    baseUrl.includes('test.brandbot.cloud') ||
    (baseUrl.includes('staging') && !baseUrl.includes('uat'));

  /*
   * Handle legacy login redirects which initially redirect to /legacy-login
   * and then redirect to the AWS congito auth provider.
   */
  if (isLegacyLogin) {
    cy.get('.login input[name="email"]').type(email);
    cy.get('.login input[name="password"]').type(password);
    cy.get('.login button[type="submit"]').click();
  }

  cy.origin(
    'https://auth-dev.xplorcs.com',
    { args: { email, password } },
    ({ email, password }) => {
      cy.get('.visible-lg input[name="username"]').type(email);
      cy.get('.visible-lg input[name="password"]').type(password);
      cy.get('.visible-lg input[name="signInSubmitButton"]').click();
    }
  );

  cy.url().should((url) => {
    expect(
      url.includes('/calendar') || url.includes('/dashboard'),
      'URL should redirect to /calendar or /dashboard'
    ).to.be.true;
  });
});
