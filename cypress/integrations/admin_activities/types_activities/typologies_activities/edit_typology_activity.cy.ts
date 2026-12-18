/// <reference types="cypress" />

const EDIT_TYPOLOGY_START_PATH = '/admin/types/visittypes';

describe('Edit typology Activity specs', () => {
	it('should render the ui', () => {
		cy.authenticate(EDIT_TYPOLOGY_START_PATH);
		cy.dataCy('sub-activity-title').contains('Types of visit');
	});

	it('should show typology edit form', () => {
		cy.dataCy('table-edit-action').first().click();
		cy.dataCy('sub-activity-title').contains('Edit - Types of visit');
	});

	it('should fail to edit the typology', () => {
		cy.byId('code').should('be.disabled');
		cy.byId('description').clear();
		cy.dataCy('submit-form').click();
		cy.dataCy('dialog-info').should('not.exist');
	});

	it('should successfully save typology changes', () => {
		cy.byId('description').clear().type('Updated visit type');
		cy.dataCy('submit-form').click();
		cy.dataCy('dialog-info').contains('was updated successfully!');
		cy.dataCy('approve-dialog').click();
	});

	it('should redirect after typology update', () => {
		cy.dataCy('sub-activity-title').contains('Types of visit');
	});

	it('should cancel the cancellation of the typology update', () => {
		cy.dataCy('table-edit-action').first().click();
		cy.dataCy('cancel-form').click();
		cy.dataCy('dialog-info').contains('lost');
		cy.dataCy('close-dialog').click();
		cy.dataCy('dialog-info').should('not.exist');
	});

	it('should cancel the typology update', () => {
		cy.dataCy('cancel-form').click();
		cy.dataCy('approve-dialog').click();
		cy.dataCy('dialog-info').should('not.exist');
		cy.dataCy('sub-activity-title').contains('Types of visit');
	});
});
