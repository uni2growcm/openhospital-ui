/// <reference types="cypress" />

const MANAGE_TYPOLOGIES_START_PATH = '/admin/types/visittypes';

describe('Typologies Activity specs', () => {
	it('should render the ui', () => {
		cy.authenticate(MANAGE_TYPOLOGIES_START_PATH);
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
});
