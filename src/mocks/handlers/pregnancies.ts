import { HttpResponse } from 'msw';
import type { PregnancyDTO } from '../../generated';
import { pregnanciesDTO } from '../fixtures/pregnanciesDTO';
import { http, notFound } from '../utils';

let nextId = 4000;

export const pregnanciesHandlers = [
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
