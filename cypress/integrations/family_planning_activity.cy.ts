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
		cy.intercept('POST', '**/familyplannings/118/visits', {
			statusCode: 201,
			body: {
				id: 11802,
				visitDate: '2026-12-11T00:00:00',
				visitType: { code: 'INITIATION', description: 'Initiation' },
				nextAppointmentDate: '2027-03-01',
				lock: 0,
			},
		}).as('createVisit');
		cy.intercept(
			{ method: 'GET', pathname: '/familyplannings' },
			{
				statusCode: 200,
				body: {
					data: [
						{
							id: 118,
							patient: {
								code: 20377,
								firstName: 'Eyenga',
								secondName: 'Brigitte',
								age: 29,
							},
							status: 'ACTIVE',
							currentMethod: { code: 'IMPLANT', description: 'Implant' },
							registrationDate: '2026-10-05T00:00:00',
							methodHistory: [{ startDate: '2026-10-05' }],
							visits: [
								{ id: 11801, visitDate: '2026-10-05T00:00:00' },
								{
									id: 11802,
									visitDate: '2026-12-11T00:00:00',
									nextAppointmentDate: '2027-03-01',
								},
							],
						},
					],
					counts: {
						ACTIVE: 1,
						CHANGED: 0,
						STOPPED: 0,
						LOST_TO_FOLLOWUP: 0,
					},
					totalElements: 1,
					page: 0,
					size: 20,
				},
			},
		);
		cy.authenticate('/maternity/family-planning/118/visits');
		cy.dataCy('fp-new-visit').click();
		cy.dataCy('fp-form-next-appointment').clear().type('2027-03-01');
		cy.dataCy('fp-modal-save').click();
		cy.wait('@createVisit')
			.its('request.body.nextAppointmentDate')
			.should('equal', '2027-03-01');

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
		cy.dataCy('fp-stop-record').first().click();
		cy.dataCy('fp-form-notes').find('textarea').type('   ');
		cy.dataCy('fp-modal-save').click();

		cy.dataCy('fp-modal-error').should('be.visible');
		cy.dataCy('fp-modal').should('be.visible');
	});
});
