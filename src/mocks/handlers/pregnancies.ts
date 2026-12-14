import { HttpResponse } from 'msw';
import type { PregnancyDTO } from '../../generated';
import {
	computeMockPregnancyStats,
	filterMockPregnancies,
	pregnanciesDTO,
} from '../fixtures/pregnanciesDTO';
import { http, notFound } from '../utils';

let nextId = 4000;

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

	http.get('/pregnancies/patient/:patientCode/active', ({ params }) => {
		const code = Number(params.patientCode);
		const hasActive = pregnanciesDTO.some(
			(p) => p.patientCode === code && p.status === 'ONGOING',
		);
		return HttpResponse.json(hasActive);
	}),

	http.get('/pregnancies/:id', ({ params }) => {
		const id = Number(params.id);
		const found = pregnanciesDTO.find((p) => p.id === id);
		if (!found) {
			return notFound({ message: 'Pregnancy not found.' });
		}
		return HttpResponse.json(found);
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

	http.post('/pregnancies', async ({ request }) => {
		const body = (await request.json()) as PregnancyDTO;
		const created: PregnancyDTO = {
			...body,
			id: nextId++,
		};
		pregnanciesDTO.push(created);
		return HttpResponse.json(created, { status: 201 });
	}),

	http.put('/pregnancies/:id', async ({ params, request }) => {
		const id = Number(params.id);
		const body = (await request.json()) as PregnancyDTO;
		const index = pregnanciesDTO.findIndex((p) => p.id === id);
		if (index === -1) {
			return notFound({ message: 'Pregnancy not found.' });
		}
		const updated: PregnancyDTO = {
			...pregnanciesDTO[index],
			...body,
			id,
		};
		pregnanciesDTO[index] = updated;
		return HttpResponse.json(updated);
	}),
];
