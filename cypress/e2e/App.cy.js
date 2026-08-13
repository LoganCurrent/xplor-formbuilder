/// <reference types="cypress" />

describe('Home Page', () => {
  beforeEach(() => {
    cy.login(
      'talwinder.singh+cypress-test@xplortechnologies.com',
      'Cypress@123'
    );
  });
  it('loads successfully', () => {
    cy.url().then((url) => {
      if (url.includes('/dashboard')) {
        cy.contains('Daily breakdown');
      } else {
        cy.contains('Your Calendar');
      }
    });
  });
});
