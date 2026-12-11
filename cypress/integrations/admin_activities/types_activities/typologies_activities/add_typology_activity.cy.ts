/// <reference types="cypress" />

const ADD_TYPOLOGY_START_PATH = '/admin/types/visittypes';

describe('Add typology Activity specs', () => {
	it('should render the ui', () => {
		cy.authenticate(ADD_TYPOLOGY_START_PATH);
		cy.dataCy('sub-activity-title').contains('Types of visit');
	});

	it('should show typology creation form', () => {
		cy.dataCy('add-typology').click();
		cy.dataCy('sub-activity-title').contains('Add - Types of visit');
	});

	it('should fail to create a new typology', () => {
		cy.byId('code').type('FAIL');
		cy.byId('description').type('Visit type');
		cy.dataCy('submit-form').click();
		cy.dataCy('info-box').contains('Fail');
	});

	it('should successfully create a new typology', () => {
		cy.byId('code').clear().type('VT_NEW');
		cy.dataCy('submit-form').click();
		cy.dataCy('dialog-info').contains(
			'The Types of visit was created successfully!',
		);
		cy.dataCy('approve-dialog').click();
	});

	it('should redirect after typology creation', () => {
		cy.dataCy('sub-activity-title').contains('Types of visit');
	});

	it('should cancel the cancellation of the typology creation', () => {
		cy.dataCy('add-typology').click();
		cy.dataCy('cancel-form').click();
		cy.dataCy('dialog-info').contains('lost');
		cy.dataCy('close-dialog').click();
		cy.dataCy('dialog-info').should('not.exist');
	});

	it('should cancel the typology creation', () => {
		cy.dataCy('cancel-form').click();
		cy.dataCy('approve-dialog').click();
		cy.dataCy('dialog-info').should('not.exist');
		cy.dataCy('sub-activity-title').contains('Types of visit');
	});
});
