/// <reference types="cypress" />

describe('Family Planning Activity specs', () => {
	it('opens the visits list through its family planning record', () => {
		cy.authenticate('/maternity/family-planning');
		cy.dataCy('fp-filter-visit-from').should('not.exist');
		cy.get('.fp-record-pagination').should('be.visible');
		cy.get('.fp-record-pagination .pagination_pageSize input')
			.should('have.value', '20')
			.clear()
			.type('1')
			.blur();
		cy.get('.fp-record-pagination .pagination_info').should(
			'contain.text',
			'1 / 5',
		);
		cy.dataCy('table-view-action').first().click();

		cy.url().should('include', '/maternity/family-planning/118/visits');
		cy.dataCy('fp-visits-record')
			.should('be.visible')
			.and('contain.text', 'Eyenga Brigitte');
		cy.dataCy('fp-visits').should(
			'contain.text',
			'Counselled, implant inserted',
		);
		cy.get('.fp-visits-pagination').should('be.visible');
		cy.get('.fp-visits-pagination .pagination_pageSize input').should(
			'have.value',
			'20',
		);
		cy.dataCy('fp-back-to-records').click();
		cy.url().should('include', '/maternity/family-planning');
	});

	it('does not show visits when the parent family planning record is missing', () => {
		cy.authenticate('/maternity/family-planning/999/visits');

		cy.dataCy('fp-missing-record').should('be.visible');
		cy.dataCy('fp-visits').should('not.exist');
		cy.dataCy('fp-back-to-records').click();
		cy.url().should('include', '/maternity/family-planning');
	});

	it('shows the updated visit count and next appointment in the records table', () => {
		cy.authenticate('/maternity/family-planning/118/visits');
		cy.dataCy('fp-new-visit').click();
		cy.dataCy('fp-form-next-appointment').clear().type('2027-03-01');
		cy.dataCy('fp-modal-save').click();
		cy.dataCy('approve-dialog').click();
		cy.dataCy('fp-modal').should('not.exist');
		cy.dataCy('fp-back-to-records').click();
		cy.get('.fp-record-table tbody tr')
			.filter(':contains("FP-118")')
			.within(() => {
				cy.get('td').eq(2).should('have.text', '2');
				cy.get('td').eq(3).should('have.text', '01/03/2027');
			});
	});

	it('filters visits within the selected family planning record', () => {
		cy.authenticate('/maternity/family-planning/118/visits');

		cy.dataCy('fp-visits-filter-type').find('[role="combobox"]').click();
		cy.get('[role="option"][data-value="FOLLOWUP"]').click();
		cy.dataCy('fp-visits-filter-form').submit();
		cy.dataCy('fp-empty-visits').should('be.visible');

		cy.dataCy('fp-visits-reset').click();
		cy.dataCy('fp-visits').should(
			'contain.text',
			'Counselled, implant inserted',
		);
	});

	it('shows the status field when creating a family planning record', () => {
		cy.authenticate('/maternity/family-planning');
		cy.dataCy('new-fp-record-button').click();

		cy.dataCy('fp-form-status').should('be.visible').click();
		cy.get('[role="option"]').eq(1).click();
		cy.dataCy('fp-form-status').find('input').should('have.value', 'CHANGED');
	});

	it('requires a reason before stopping a family planning record', () => {
		cy.authenticate('/maternity/family-planning');
		cy.dataCy('fp-more-actions').first().click();
		cy.dataCy('fp-stop-record').click();
		cy.dataCy('fp-form-notes').find('textarea:visible').type('   ');
		cy.dataCy('fp-modal-save').click();

		cy.dataCy('fp-modal-error').should('be.visible');
		cy.dataCy('fp-modal').should('be.visible');
	});

	it('keeps the edit action available for stopped records', () => {
		cy.authenticate('/maternity/family-planning');

		cy.get('.fp-record-table tbody tr')
			.filter(':contains("FP-110")')
			.within(() => {
				cy.dataCy('table-edit-action').should('be.visible');
				cy.dataCy('fp-more-actions').click();
			});
		cy.dataCy('fp-stop-record').should('not.exist');
	});

	it('uses the primary red for the stop action', () => {
		cy.authenticate('/maternity/family-planning');

		cy.dataCy('fp-more-actions').first().click();
		cy.dataCy('fp-stop-record')
			.find('svg')
			.should('have.css', 'color', 'rgb(252, 24, 18)');
	});
});
