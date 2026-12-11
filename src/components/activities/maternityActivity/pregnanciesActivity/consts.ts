import type { PregnancyFilters } from './types';

export const INITIAL_PREGNANCY_FILTERS: PregnancyFilters = {
	patient: '',
	lmpFrom: '',
	lmpTo: '',
	riskLevel: 'ALL',
	registrationDateFrom: '',
	registrationDateTo: '',
	ageFrom: '',
	ageTo: '',
	status: 'ALL',
};

export const PAGE_SIZE = 20;
