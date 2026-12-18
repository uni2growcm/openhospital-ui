/// <reference types="cypress" />

describe('HIV Infant Follow-up Activity', () => {
	it('lists infants in the app table, filters the register, and navigates to visits', () => {
		cy.authenticate('/maternity/hiv-infants');

		cy.dataCy('hiv-infants-activity').should('be.visible');
		cy.dataCy('export-excel-button')
			.should('be.visible')
			.and('contain.text', 'Excel');
		cy.dataCy('enrol-infant-button')
			.should('be.visible')
			.and('contain.text', 'New');
		cy.get('.hiv-pagination.pagination').should('be.visible');
		cy.get('.hiv-pagination .pagination_pageSize input').should(
			'have.value',
			'20',
		);
		cy.dataCy('hiv-infants-table').find('tbody tr').should('have.length', 3);
		cy.dataCy('hiv-infants-table').should('contain.text', 'Ayo Mensah');
		cy.dataCy('hiv-infants-table')
			.find('tbody tr')
			.first()
			.find('td')
			.last()
			.find('button')
			.last()
			.should('have.attr', 'data-cy', 'hiv-actions-menu');
		cy.dataCy('hiv-actions-menu').first().click();
		cy.dataCy('hiv-schedule-visit-action')
			.should('be.visible')
			.find('svg')
			.should('have.css', 'color', 'rgb(252, 24, 18)');
		cy.dataCy('hiv-therapy-action')
			.should('be.visible')
			.find('svg')
			.should('have.css', 'color', 'rgb(252, 24, 18)');
		cy.dataCy('hiv-lab-action')
			.should('be.visible')
			.find('svg')
			.should('have.css', 'color', 'rgb(252, 24, 18)');
		cy.dataCy('hiv-report-action')
			.should('be.visible')
			.find('svg')
			.should('have.css', 'color', 'rgb(252, 24, 18)');
		cy.get('body').type('{esc}');
		cy.dataCy('hiv-schedule-visit-action').should('not.exist');
		cy.dataCy('table-view-action').first().should('be.visible');
		cy.dataCy('table-edit-action').first().should('be.visible');
		cy.dataCy('table-delete-action').first().should('be.visible');

		cy.get('.hiv-field--patient input').type('Kofi');
		cy.get('.hiv-filters__actions').contains('button', 'Search').click();

		cy.dataCy('hiv-infants-table').find('tbody tr').should('have.length', 1);
		cy.dataCy('hiv-infants-table').should('contain.text', 'Kofi Boateng');

		cy.get('.hiv-filters__actions').contains('button', 'Reset').click();
		cy.dataCy('hiv-infants-table').find('tbody tr').should('have.length', 3);
	});

	it('opens the dedicated visits page via the view icon, filters visits, and creates a visit', () => {
		cy.authenticate('/maternity/hiv-infants');
		cy.dataCy('hiv-infants-table')
			.find('tbody tr')
			.filter(':contains("Ayo Mensah")')
			.within(() => {
				cy.dataCy('table-view-action').click();
			});

		cy.url().should('include', '/maternity/hiv-infants/9101/visits');
		cy.dataCy('hiv-visits-activity').should('be.visible');
		cy.dataCy('hiv-visits-record').should('contain.text', 'Ayo Mensah');
		cy.dataCy('hiv-visits-table').find('tbody tr').should('have.length', 3);
		cy.get('.hiv-pagination.pagination').should('be.visible');

		cy.dataCy('hiv-visits-filter-pcr').select('PENDING');
		cy.dataCy('hiv-visits-filter-form').submit();
		cy.dataCy('hiv-visits-table').find('tbody tr').should('have.length', 1);

		cy.dataCy('hiv-visits-reset').click();
		cy.dataCy('hiv-visits-table').find('tbody tr').should('have.length', 3);

		cy.dataCy('hiv-new-visit').click();
		cy.dataCy('hiv-visit-modal').should('be.visible');
		cy.dataCy('hiv-visit-modal')
			.contains('label', 'Visit date')
			.should('be.visible');
		cy.dataCy('hiv-visit-modal')
			.contains('label', 'PCR')
			.find('select')
			.select('NEGATIVE');
		cy.dataCy('hiv-visit-modal')
			.contains('label', 'Next visit date')
			.find('input')
			.type('2028-02-01');
		cy.dataCy('hiv-visit-modal')
			.contains('label', 'Notes')
			.find('textarea')
			.type('E2E follow-up note');
		cy.dataCy('hiv-visit-modal').contains('button', 'Save').click();
		cy.dataCy('approve-dialog').click();

		cy.dataCy('hiv-visit-modal').should('not.exist');
		cy.dataCy('hiv-visits-table').find('tbody tr').should('have.length', 4);
		cy.dataCy('hiv-visits-table').should('contain.text', 'E2E follow-up note');

		cy.dataCy('hiv-back-to-records').click();
		cy.url().should('include', '/maternity/hiv-infants');
	});

	it('schedules a new visit from the table action icon with the 4 required fields', () => {
		cy.authenticate('/maternity/hiv-infants');
		cy.dataCy('hiv-actions-menu').first().click();
		cy.dataCy('hiv-schedule-visit-action').click();

		cy.dataCy('hiv-infant-modal').should('be.visible');
		cy.dataCy('hiv-infant-modal')
			.contains('label', 'Visit date')
			.should('be.visible');
		cy.dataCy('hiv-infant-modal')
			.contains('label', 'PCR')
			.find('select')
			.select('POSITIVE');
		cy.dataCy('hiv-infant-modal')
			.contains('label', 'Next visit date')
			.find('input')
			.type('2028-03-10');
		cy.dataCy('hiv-infant-modal')
			.contains('label', 'Notes')
			.find('textarea')
			.type('Scheduled from table icon');
		cy.dataCy('hiv-infant-modal').contains('button', 'Save').click();
		cy.dataCy('approve-dialog').click();

		cy.dataCy('hiv-infant-modal').should('not.exist');
	});

	it('enrols an eligible infant with a parent picker, validates follow-up dates only in the form, and adds an initial visit', () => {
		cy.authenticate('/maternity/hiv-infants');
		cy.dataCy('enrol-infant-button').click();
		cy.dataCy('hiv-infant-modal').should('be.visible');

		cy.dataCy('hiv-infant-modal')
			.find('.hiv-modal__fields > *')
			.then(($fields) => {
				const texts = [...$fields].map((el) => el.textContent ?? '');
				const statusIndex = texts.findIndex((text) => text.includes('Status'));
				const notesIndex = texts.findIndex((text) => text.includes('Notes'));
				const firstVisitIndex = texts.findIndex((text) =>
					text.includes('Record a first visit now'),
				);
				expect(notesIndex).to.be.greaterThan(statusIndex);
				expect(notesIndex).to.equal(firstVisitIndex - 1);
				expect(firstVisitIndex).to.equal(texts.length - 1);
			});

		cy.dataCy('hiv-patient-picker').find('#patient_search').click();
		cy.get('#patient_search-dialog').should('be.visible');
		cy.get('#patient_search-dialog')
			.find('input[name="firstName"]')
			.type('Zuri');
		cy.get('#patient_search-dialog').find('button[type="submit"]').click();
		cy.get('#patient_search-dialog')
			.find('[data-cy="patient-search-item"]')
			.contains('Zuri Okafor')
			.click();

		cy.dataCy('hiv-parent-picker')
			.contains('label', 'Parent')
			.should('be.visible');
		cy.dataCy('hiv-parent-picker').find('#patient_search_parent').click();
		cy.get('#patient_search_parent-dialog').should('be.visible');
		cy.get('#patient_search_parent-dialog')
			.find('input[name="firstName"]')
			.type('Antonio');
		cy.get('#patient_search_parent-dialog')
			.find('button[type="submit"]')
			.click();
		cy.get('#patient_search_parent-dialog')
			.find('[data-cy="patient-search-item"]')
			.contains('Antonio Carlos')
			.click();

		cy.dataCy('hiv-infant-modal')
			.find('.hiv-follow-up-start input')
			.clear()
			.type('2026-06-10');
		cy.dataCy('hiv-infant-modal')
			.find('.hiv-follow-up-end input')
			.clear()
			.type('2026-06-01');
		cy.dataCy('hiv-infant-modal').contains('button', 'Save').click();
		cy.dataCy('hiv-modal-error')
			.should('be.visible')
			.and(
				'contain.text',
				'The follow-up end date cannot be before the start date.',
			);
		cy.get('.hiv-error').should('not.exist');

		cy.dataCy('hiv-infant-modal').find('.hiv-follow-up-end input').clear();

		cy.dataCy('hiv-infant-modal')
			.contains('label', 'Record a first visit now')
			.find('input[type="checkbox"]')
			.check();
		cy.dataCy('hiv-infant-modal')
			.contains('label', 'PCR')
			.find('select')
			.select('NEGATIVE');
		cy.dataCy('hiv-infant-modal').contains('button', 'Save').click();
		cy.dataCy('approve-dialog').click();

		cy.dataCy('hiv-infant-modal').should('not.exist');
		cy.dataCy('hiv-infants-table').find('tbody tr').should('have.length', 4);
		cy.dataCy('hiv-infants-table').should('contain.text', 'Zuri Okafor');
	});
});
