/// <reference types="cypress" />

describe('Maternity Activity specs', () => {
	it('should navigate to maternity module from nav bar', () => {
		cy.authenticate('/patients');
		cy.dataCy('nav-maternity').should('be.visible').click();
		cy.url().should('include', '/maternity');
		cy.dataCy('maternity-activity').should('be.visible');
	});

	it('should render the 3 maternity action cards with large button component', () => {
		cy.authenticate('/maternity');
		cy.dataCy('maternity-activity').should('be.visible');

		cy.dataCy('card-pregnancy-care')
			.should('be.visible')
			.within(() => {
				cy.get('.largeButton__inner__label').should(
					'contain.text',
					'Pregnancy care',
				);
			});

		cy.dataCy('card-hiv-followup')
			.should('be.visible')
			.within(() => {
				cy.get('.largeButton__inner__label').should(
					'contain.text',
					'HIV follow up',
				);
			});

		cy.dataCy('card-family-planning')
			.should('be.visible')
			.within(() => {
				cy.get('.largeButton__inner__label').should(
					'contain.text',
					'Family planning',
				);
			});
	});

	it('should navigate to pregnancies header page when clicking pregnancy care card', () => {
		cy.authenticate('/maternity');
		cy.dataCy('card-pregnancy-care').should('be.visible').click();
		cy.url().should('include', '/maternity/pregnancies');
		cy.dataCy('pregnancies-activity').should('be.visible');
		cy.dataCy('pregnancies-title').should('contain.text', 'Maternity');
		cy.dataCy('pregnancies-subtitle').should(
			'contain.text',
			'Antenatal follow-up, deliveries and postnatal care',
		);
		cy.dataCy('export-excel-button')
			.should('be.visible')
			.and('contain.text', 'Export Excel');
		cy.dataCy('reports-button')
			.should('be.visible')
			.and('contain.text', 'Reports');
		cy.dataCy('new-pregnancy-button')
			.should('be.visible')
			.and('contain.text', 'New pregnancy');
		cy.dataCy('app-header').should('contain.text', 'Pregnancy care');
	});

});
