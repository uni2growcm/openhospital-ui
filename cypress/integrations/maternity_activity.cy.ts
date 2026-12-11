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

	it('should display KPI cards, pregnancy table, working filters and pagination', () => {
		cy.authenticate('/maternity/pregnancies');
		cy.dataCy('pregnancy-kpi-cards').should('be.visible');
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 10);
		cy.dataCy('pregnancies-pagination').should('contain.text', '10');

		cy.dataCy('filter-patient').type('20455');
		cy.dataCy('filter-search-button').click();
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 1);
		cy.dataCy('pregnancies-table').should('contain.text', 'Mbida Christelle');

		cy.dataCy('filter-reset-button').click();
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 10);

		cy.dataCy('filter-risk-level').select('HIGH');
		cy.dataCy('filter-search-button').click();
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 3);

		cy.dataCy('filter-reset-button').click();
		cy.dataCy('status-tab-completed').click();
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 1);
		cy.dataCy('pregnancies-table').should('contain.text', 'Eyenga Brigitte');

		cy.dataCy('filter-reset-button').click();
		cy.dataCy('toggle-more-filters').click();
		cy.dataCy('more-filters-panel').should('be.visible');
		cy.dataCy('filter-age-from').type('35');
		cy.dataCy('filter-search-button').click();
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 2);
	});
});
