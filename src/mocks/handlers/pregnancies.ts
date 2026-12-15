import { HttpResponse } from 'msw';
import {
	type PregnancyDeliveryDTO,
	type PregnancyDTO,
	PregnancyDTOStatusEnum,
} from '../../generated';
import {
	computeMockPregnancyStats,
	filterMockPregnancies,
	pregnanciesDTO,
	pregnancyDeliveryByPregnancyId,
	pregnancyVisitsByPregnancyId,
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

	http.get('/pregnancies/:id/visits/:visitId', ({ params }) => {
		const id = Number(params.id);
		const visitId = Number(params.visitId);
		const list = pregnancyVisitsByPregnancyId[id] ?? [];
		const found = list.find((v) => v.id === visitId);
		if (!found) {
			return new HttpResponse(null, { status: 404 });
		}
		return HttpResponse.json(found, { status: 200 });
	}),

	http.post('/pregnancies/:id/visits', async ({ params, request }) => {
		const id = Number(params.id);
		const body = (await request.json()) as Record<string, unknown>;
		const list = pregnancyVisitsByPregnancyId[id] ?? [];
		const nextVisitId = Math.max(200, ...list.map((v) => v.id ?? 0)) + 1;
		const created = { ...body, id: nextVisitId, pregnancyId: id };
		pregnancyVisitsByPregnancyId[id] = [...list, created];
		return HttpResponse.json(created, { status: 201 });
	}),

	http.put('/pregnancies/:id/visits/:visitId', async ({ params, request }) => {
		const id = Number(params.id);
		const visitId = Number(params.visitId);
		const body = (await request.json()) as Record<string, unknown>;
		const list = pregnancyVisitsByPregnancyId[id] ?? [];
		const updated = { ...body, id: visitId, pregnancyId: id };
		pregnancyVisitsByPregnancyId[id] = list.map((v) =>
			v.id === visitId ? updated : v,
		);
		return HttpResponse.json(updated, { status: 200 });
	}),

	http.delete('/pregnancies/:id/visits/:visitId', ({ params }) => {
		const id = Number(params.id);
		const visitId = Number(params.visitId);
		const list = pregnancyVisitsByPregnancyId[id] ?? [];
		const exists = list.some((v) => v.id === visitId);
		if (!exists) {
			return notFound({ message: 'Visit not found.' });
		}
		pregnancyVisitsByPregnancyId[id] = list.filter((v) => v.id !== visitId);
		return HttpResponse.json(true, { status: 200 });
	}),

	http.get('/pregnancies/:id/visits', ({ params }) => {
		const id = Number(params.id);
		return HttpResponse.json(pregnancyVisitsByPregnancyId[id] ?? [], {
			status: 200,
		});
	}),

	http.get('/pregnancies/:id/delivery', ({ params }) => {
		const id = Number(params.id);
		const delivery = pregnancyDeliveryByPregnancyId[id];
		if (!delivery) {
			return new HttpResponse(null, { status: 204 });
		}
		return HttpResponse.json(delivery, { status: 200 });
	}),

	http.post('/pregnancies/:id/delivery', async ({ params, request }) => {
		const id = Number(params.id);
		const body = (await request.json()) as PregnancyDeliveryDTO;
		const newborns = (body.newborns ?? []).map((nb, idx) => ({
			...nb,
			id: nb.id ?? 500 + idx + 1,
			babyPatientCode: nb.babyPatientCode ?? 30000 + id * 10 + idx + 1,
			babyName:
				nb.babyName ||
				`${nb.firstName ?? ''} ${nb.secondName ?? ''}`.trim(),
		}));
		const created: PregnancyDeliveryDTO = {
			...body,
			id: nextId++,
			pregnancyId: id,
			newborns,
		};
		pregnancyDeliveryByPregnancyId[id] = created;
		const pIdx = pregnanciesDTO.findIndex((p) => p.id === id);
		if (pIdx !== -1) {
			pregnanciesDTO[pIdx] = {
				...pregnanciesDTO[pIdx],
				status: PregnancyDTOStatusEnum.Completed,
				outcomeDate: created.deliveryDate,
			};
		}
		return HttpResponse.json(created, { status: 201 });
	}),

	http.put('/pregnancies/:id/delivery', async ({ params, request }) => {
		const id = Number(params.id);
		const body = (await request.json()) as PregnancyDeliveryDTO;
		const existing = pregnancyDeliveryByPregnancyId[id];
		const newborns = (body.newborns ?? []).map((nb, idx) => ({
			...nb,
			id: nb.id ?? 500 + idx + 1,
			babyPatientCode: nb.babyPatientCode ?? 30000 + id * 10 + idx + 1,
			babyName:
				nb.babyName ||
				`${nb.firstName ?? ''} ${nb.secondName ?? ''}`.trim(),
		}));
		const updated: PregnancyDeliveryDTO = {
			...existing,
			...body,
			id: existing?.id ?? nextId++,
			pregnancyId: id,
			newborns,
		};
		pregnancyDeliveryByPregnancyId[id] = updated;
		const pIdx = pregnanciesDTO.findIndex((p) => p.id === id);
		if (pIdx !== -1) {
			pregnanciesDTO[pIdx] = {
				...pregnanciesDTO[pIdx],
				status: PregnancyDTOStatusEnum.Completed,
				outcomeDate: updated.deliveryDate,
			};
		}
		return HttpResponse.json(updated, { status: 200 });
	}),

	http.delete('/pregnancies/:id', ({ params }) => {
		const id = Number(params.id);
		const index = pregnanciesDTO.findIndex((p) => p.id === id);
		if (index === -1) {
			return notFound({ message: 'Pregnancy not found.' });
		}
		pregnanciesDTO.splice(index, 1);
		delete pregnancyVisitsByPregnancyId[id];
		delete pregnancyDeliveryByPregnancyId[id];
		return HttpResponse.json(true, { status: 200 });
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
