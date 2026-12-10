/// <reference types="cypress" />

const DELETE_TYPOLOGY_START_PATH = '/admin/types/visittypes';

describe('Delete typology Activity specs', () => {
	it('should render the ui', () => {
		cy.authenticate(DELETE_TYPOLOGY_START_PATH);
		cy.dataCy('sub-activity-title').contains('Types of visit');
	});

	it('should present the table with three rows', () => {
		cy.dataCy('typologies-table')
			.find('table')
			.then(($table) => {
				const rows = $table.find('tbody tr');
				expect(rows.length).equal(3);
			});
	});

	it('should display the deletion dialog', () => {
		cy.dataCy('table-delete-action').first().click();
		cy.dataCy('dialog-info').contains('Are you sure to delete item with code');
	});

	it('should cancel the typology deletion', () => {
		cy.dataCy('close-dialog').click();
		cy.dataCy('dialog-info').should('not.exist');
		cy.dataCy('typologies-table')
			.find('table')
			.then(($table) => {
				const rows = $table.find('tbody tr');
				expect(rows.length).equal(3);
			});
	});

	it('should delete the typology', () => {
		cy.dataCy('table-delete-action').first().click();
		cy.dataCy('approve-dialog').click();
		cy.dataCy('dialog-info').contains('Item deleted successfully');
		cy.dataCy('approve-dialog').last().click();
		cy.dataCy('typologies-table')
			.find('table')
			.then(($table) => {
				const rows = $table.find('tbody tr');
				expect(rows.length).equal(2);
			});
	});
});
