/// <reference types="cypress" />

describe('Bill Form Activity specs', () => {
	it('opens the new bill form from the accounting page and validates required fields', () => {
		cy.authenticate('/accounting/bills');
		cy.dataCy('accounting-new-bill-button').should('be.visible').click();
		cy.url().should('include', '/accounting/bills/new');
		cy.dataCy('bill-form-activity').should('be.visible');
		cy.dataCy('bill-form-title').should('contain.text', 'New patient bill');
		cy.dataCy('bill-add-custom').should('be.disabled');
		cy.dataCy('bill-add-med').should('be.disabled');

		cy.dataCy('bill-save-button').click();
		cy.dataCy('bill-form-activity').should('be.visible');
	});

	it('adds a custom item, updates totals, records paid in full, and cancels back with confirmation', () => {
		cy.authenticate('/accounting/bills/new');
		cy.dataCy('bill-change-patient').click();
		cy.get('#patient_search').trigger('mousedown');
		cy.get('#patient_search-dialog').find('#firstName').type('Antonio Carlos');
		cy.get('#patient_search-dialog form').submit();
		cy.dataCy('patient-search-item').first().click();

		cy.dataCy('bill-add-custom').should('not.be.disabled').click();
		cy.dataCy('bill-custom-desc').type('Special consultation');
		cy.dataCy('bill-custom-qty').clear().type('2');
		cy.dataCy('bill-custom-price').clear().type('5000');
		cy.dataCy('bill-custom-confirm').click();

		cy.dataCy('bill-summary-count').should('have.text', '1');
		cy.dataCy('bill-summary-total').should('contain.text', '10');
		cy.dataCy('bill-summary-balance').should('contain.text', '10');

		cy.dataCy('bill-paid-in-full').click();
		cy.dataCy('bill-payments-list').find('li').should('have.length', 1);
		cy.dataCy('bill-summary-balance').should('contain.text', '0');

		cy.dataCy('bill-cancel-button').click();
		cy.dataCy('approve-dialog').click();
		cy.url().should('include', '/accounting/bills');
		cy.url().should('not.include', '/new');
	});

	it('blocks saving an unpaid bill without guarantor, then saves successfully once paid in full', () => {
		cy.authenticate('/accounting/bills/new');
		cy.dataCy('bill-change-patient').click();
		cy.get('#patient_search').trigger('mousedown');
		cy.get('#patient_search-dialog').find('#firstName').type('Antonio Carlos');
		cy.get('#patient_search-dialog form').submit();
		cy.dataCy('patient-search-item').first().click();

		cy.dataCy('bill-add-custom').click();
		cy.dataCy('bill-custom-desc').type('Consultation test');
		cy.dataCy('bill-custom-qty').clear().type('1');
		cy.dataCy('bill-custom-price').clear().type('3000');
		cy.dataCy('bill-custom-confirm').click();

		cy.dataCy('bill-save-button').click();
		cy.dataCy('info-box').should('be.visible');
		cy.url().should('include', '/accounting/bills/new');

		cy.dataCy('bill-paid-in-full').click();
		cy.dataCy('bill-save-button').click();
		cy.dataCy('approve-dialog').click();
		cy.url().should('include', '/accounting/bills');
		cy.url().should('not.include', '/new');
	});

	it('loads an existing bill in edit mode', () => {
		cy.authenticate('/accounting/bills/10/edit');
		cy.dataCy('bill-form-activity').should('be.visible');
		cy.dataCy('bill-form-title').should('contain.text', '#10');
		cy.dataCy('bill-items-table')
			.find('tbody tr')
			.should('have.length.at.least', 1);
	});
});
