import { HttpResponse } from 'msw';
import {
	computeMockPregnancyStats,
	filterMockPregnancies,
} from '../fixtures/pregnanciesDTO';
import { http } from '../utils';

export const pregnancies = [
	http.get('/pregnancies/stats', ({ request }) => {
		const url = new URL(request.url);
		const filtered = filterMockPregnancies({
			patientCode: url.searchParams.get('patientCode'),
			patientSearch: url.searchParams.get('patientSearch'),
			riskLevel: url.searchParams.get('riskLevel'),
			fromDate: url.searchParams.get('fromDate'),
			toDate: url.searchParams.get('toDate'),
			lmpDateFrom: url.searchParams.get('lmpDateFrom'),
			lmpDateTo: url.searchParams.get('lmpDateTo'),
			ageFrom: url.searchParams.get('ageFrom'),
			ageTo: url.searchParams.get('ageTo'),
		});
		return HttpResponse.json(computeMockPregnancyStats(filtered), {
			status: 200,
		});
	}),

	http.get('/pregnancies', ({ request }) => {
		const url = new URL(request.url);
		const page = Number(url.searchParams.get('page') ?? 0);
		const size = Number(url.searchParams.get('size') ?? 20);
		const filtered = filterMockPregnancies({
			patientCode: url.searchParams.get('patientCode'),
			patientSearch: url.searchParams.get('patientSearch'),
			status: url.searchParams.get('status'),
			riskLevel: url.searchParams.get('riskLevel'),
			fromDate: url.searchParams.get('fromDate'),
			toDate: url.searchParams.get('toDate'),
			lmpDateFrom: url.searchParams.get('lmpDateFrom'),
			lmpDateTo: url.searchParams.get('lmpDateTo'),
			ageFrom: url.searchParams.get('ageFrom'),
			ageTo: url.searchParams.get('ageTo'),
		});
		const content = filtered.slice(page * size, (page + 1) * size);
		const totalPages = Math.ceil(filtered.length / size);
		return HttpResponse.json(
			{
				content,
				number: page,
				size,
				numberOfElements: content.length,
				totalElements: filtered.length,
				totalPages,
				first: page === 0,
				last: page >= totalPages - 1,
				empty: content.length === 0,
			},
			{ status: 200 },
		);
	}),
];
