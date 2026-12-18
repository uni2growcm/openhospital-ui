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

	it('should open create pregnancy form and compute EDD and obstetric counters', () => {
		cy.authenticate('/maternity/pregnancies');
		cy.dataCy('new-pregnancy-button').should('be.visible').click();
		cy.url().should('include', '/maternity/pregnancies/new');
		cy.dataCy('pregnancy-form-activity').should('be.visible');
		cy.dataCy('pregnancy-form-title').should('contain.text', 'New pregnancy');

		cy.dataCy('pregnancy-form-patient-section').should('be.visible');
		cy.dataCy('pregnancy-form-info-section').should('be.visible');
		cy.dataCy('pregnancy-form-obstetric-section').should('be.visible');

		cy.dataCy('input-lmp').type('2026-03-02');
		cy.dataCy('display-edd-lmp').should('have.value', '07/12/2026');
		cy.dataCy('gestational-age-banner').should('be.visible');

		cy.dataCy('select-risk-level').select('MEDIUM');
		cy.dataCy('select-status').select('ONGOING');

		cy.dataCy('counter-gravidity-inc').click().click();
		cy.dataCy('counter-parity-inc').click().click();
		cy.dataCy('counter-termDeliveries-inc').click().click();
		cy.dataCy('counter-desiredChildren-inc').click();
		cy.dataCy('obstetric-gp-badge').should('contain.text', 'G3 P2');

		cy.dataCy('select-breastfeeding').select('Y');
		cy.dataCy('input-last-child-years').clear().type('2');
		cy.dataCy('input-last-child-months').clear().type('6');
	});

	it('should load and save an existing pregnancy in edit mode', () => {
		cy.authenticate('/maternity/pregnancies/3021/edit');
		cy.dataCy('pregnancy-form-activity').should('be.visible');
		cy.dataCy('pregnancy-form-title').should('contain.text', 'Edit pregnancy');
		cy.dataCy('selected-patient-name').should(
			'contain.text',
			'Mbida Christelle',
		);
		cy.dataCy('display-edd-lmp').should('have.value', '07/12/2026');
		cy.dataCy('obstetric-gp-badge').should('contain.text', 'G3 P2');

		cy.dataCy('select-risk-level').select('HIGH');
		cy.dataCy('pregnancy-form-save').click();
		cy.dataCy('approve-dialog').click();
		cy.url().should('include', '/maternity/pregnancies');
		cy.url().should('not.include', '/edit');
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

		cy.dataCy('filter-risk-level').click();
		cy.get('[role="option"][data-value="HIGH"]').click();
		cy.dataCy('filter-search-button').click();
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 3);

		cy.dataCy('filter-reset-button').click();
		cy.dataCy('status-tab-completed').click();
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 1);
		cy.dataCy('pregnancies-table').should('contain.text', 'Eyenga Brigitte');

		cy.dataCy('filter-reset-button').click();
		cy.dataCy('more-filters-panel').should('be.visible');
		cy.dataCy('filter-age-from').type('35');
		cy.dataCy('filter-search-button').click();
		cy.dataCy('pregnancies-table').find('tbody tr').should('have.length', 2);
	});

	it('should navigate to pregnancy details page and display summary, charts, history and visits', () => {
		cy.authenticate('/maternity/pregnancies');
		cy.dataCy('pregnancy-view-3021').should('be.visible').click();
		cy.url().should('include', '/maternity/pregnancies/3021');
		cy.dataCy('pregnancy-details-activity').should('be.visible');
		cy.dataCy('pregnancy-details-patient-name').should(
			'contain.text',
			'Mbida Christelle',
		);
		cy.dataCy('pregnancy-details-risk-pill').should(
			'contain.text',
			'High risk',
		);
		cy.dataCy('pregnancy-details-status-pill').should(
			'contain.text',
			'Ongoing',
		);
		cy.dataCy('pregnancy-details-alert').should('be.visible');
		cy.dataCy('pregnancy-details-ga-card').should('be.visible');
		cy.dataCy('pregnancy-details-bp-chart').should('be.visible');
		cy.dataCy('pregnancy-details-fh-chart').should('be.visible');
		cy.dataCy('pregnancy-details-obstetric-card')
			.should('be.visible')
			.and('contain.text', 'G3')
			.and('contain.text', 'P2');
		cy.dataCy('pregnancy-details-delivery-card').should('be.visible');
		cy.dataCy('pregnancy-details-visits-table')
			.find('tbody tr')
			.should('have.length', 4);
		cy.dataCy('pregnancy-details-clinical-notes').should(
			'contain.text',
			'Raised BP with proteinuria',
		);
		cy.dataCy('visits-filter-postnatal').click();
		cy.dataCy('pregnancy-details-visits-table')
			.find('tbody tr')
			.should('have.length', 1);
		cy.dataCy('visits-filter-all').click();
		cy.dataCy('pregnancy-details-visits-table')
			.find('tbody tr')
			.should('have.length', 4);
	});

	it('should record a delivery with newborn and mark pregnancy as completed', () => {
		cy.authenticate('/maternity/pregnancies/3019');
		cy.dataCy('record-delivery-button').should('be.visible').click();
		cy.url().should('include', '/maternity/pregnancies/3019/delivery/new');
		cy.dataCy('delivery-form-activity').should('be.visible');

		cy.dataCy('delivery-type-select').select('DT_NORMAL');
		cy.dataCy('delivery-date').clear().type('2026-10-18T07:40');
		cy.dataCy('delivery-labor-onset').clear().type('2026-10-17T22:00');
		cy.dataCy('delivery-rom').clear().type('2026-10-18T04:30');
		cy.dataCy('delivery-mode-select').select('SVD');
		cy.dataCy('delivery-perineal').select('FIRST_DEGREE');
		cy.dataCy('delivery-blood-loss').clear().type('160');
		cy.dataCy('delivery-placenta-weight').clear().type('520');

		cy.dataCy('newborn-first-name').clear().type('Baby');
		cy.dataCy('newborn-last-name').clear().type('Ngo Nyemb');
		cy.dataCy('newborn-birth-date').clear().type('2026-10-18T07:40');
		cy.dataCy('newborn-birth-weight').clear().type('3.15');
		cy.dataCy('newborn-apgar-1').clear().type('8');
		cy.dataCy('newborn-apgar-5').clear().type('9');

		cy.dataCy('delivery-father-name').clear().type('Nyemb Jean-Pierre');
		cy.dataCy('delivery-father-age').clear().type('24');
		cy.dataCy('delivery-father-phone').clear().type('699001122');
		cy.dataCy('delivery-feeding-mode').select('Exclusive breastfeeding');
		cy.dataCy('delivery-lochia').select('Normal');

		cy.dataCy('delivery-save-button').click();
		cy.dataCy('approve-dialog').click();

		cy.url().should('include', '/maternity/pregnancies/3019');
		cy.dataCy('pregnancy-details-delivery-card')
			.should('contain.text', 'Baby Ngo Nyemb')
			.and('contain.text', '3.15 kg');
	});

	it('should delete a pregnancy visit after confirmation', () => {
		cy.authenticate('/maternity/pregnancies/3021');
		cy.dataCy('pregnancy-details-visits-table')
			.find('tbody tr')
			.should('have.length', 4);
		cy.dataCy('pregnancy-details-delete-visit').click();
		cy.dataCy('approve-dialog').click();
		cy.dataCy('pregnancy-details-visits-table')
			.find('tbody tr')
			.should('have.length', 3);
	});

	it('should delete a pregnancy from the listing after confirmation', () => {
		cy.authenticate('/maternity/pregnancies');
		cy.dataCy('pregnancy-row-3012').should('be.visible');
		cy.dataCy('pregnancy-delete-3012').click();
		cy.dataCy('approve-dialog').click();
		cy.dataCy('pregnancy-row-3012').should('not.exist');
	});
});
