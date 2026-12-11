import type { PollyServer } from '@pollyjs/core';
import {
	computeMockPregnancyStats,
	filterMockPregnancies,
	pregnanciesDTO,
	pregnancyDeliveryByPregnancyId,
	pregnancyVisitsByPregnancyId,
} from '../fixtures/pregnanciesDTO';

export const pregnanciesRoutes = (server: PollyServer) => {
	server.namespace('/pregnancies', () => {
		server.get('/stats').intercept((req, res) => {
			const filtered = filterMockPregnancies({
				patientCode: req.query.patientCode as string | undefined,
				patientSearch: req.query.patientSearch as string | undefined,
				riskLevel: req.query.riskLevel as string | undefined,
				fromDate: req.query.fromDate as string | undefined,
				toDate: req.query.toDate as string | undefined,
				lmpDateFrom: req.query.lmpDateFrom as string | undefined,
				lmpDateTo: req.query.lmpDateTo as string | undefined,
				ageFrom: req.query.ageFrom as string | undefined,
				ageTo: req.query.ageTo as string | undefined,
			});
			res.status(200).json(computeMockPregnancyStats(filtered));
		});

		server.get('/').intercept((req, res) => {
			const page = Number(req.query.page ?? 0);
			const size = Number(req.query.size ?? 20);
			const filtered = filterMockPregnancies({
				patientCode: req.query.patientCode as string | undefined,
				patientSearch: req.query.patientSearch as string | undefined,
				status: req.query.status as string | undefined,
				riskLevel: req.query.riskLevel as string | undefined,
				fromDate: req.query.fromDate as string | undefined,
				toDate: req.query.toDate as string | undefined,
				lmpDateFrom: req.query.lmpDateFrom as string | undefined,
				lmpDateTo: req.query.lmpDateTo as string | undefined,
				ageFrom: req.query.ageFrom as string | undefined,
				ageTo: req.query.ageTo as string | undefined,
			});
			const content = filtered.slice(page * size, (page + 1) * size);
			const totalPages = Math.ceil(filtered.length / size);
			res.status(200).json({
				content,
				number: page,
				size,
				numberOfElements: content.length,
				totalElements: filtered.length,
				totalPages,
				first: page === 0,
				last: page >= totalPages - 1,
				empty: content.length === 0,
			});
		});

		server.get('/:id/visits/:visitId').intercept((req, res) => {
			const id = Number(req.params.id);
			const visitId = Number(req.params.visitId);
			const list = pregnancyVisitsByPregnancyId[id] ?? [];
			const found = list.find((v) => v.id === visitId);
			if (!found) {
				res.status(404);
			} else {
				res.status(200).json(found);
			}
		});

		server.post('/:id/visits').intercept((req, res) => {
			const id = Number(req.params.id);
			const body = req.jsonBody();
			const list = pregnancyVisitsByPregnancyId[id] ?? [];
			const nextId = Math.max(200, ...list.map((v) => v.id ?? 0)) + 1;
			const created = { ...body, id: nextId, pregnancyId: id };
			pregnancyVisitsByPregnancyId[id] = [...list, created];
			res.status(201).json(created);
		});

		server.put('/:id/visits/:visitId').intercept((req, res) => {
			const id = Number(req.params.id);
			const visitId = Number(req.params.visitId);
			const body = req.jsonBody();
			const list = pregnancyVisitsByPregnancyId[id] ?? [];
			const updated = { ...body, id: visitId, pregnancyId: id };
			pregnancyVisitsByPregnancyId[id] = list.map((v) =>
				v.id === visitId ? updated : v,
			);
			res.status(200).json(updated);
		});

		server.get('/:id/visits').intercept((req, res) => {
			const id = Number(req.params.id);
			res.status(200).json(pregnancyVisitsByPregnancyId[id] ?? []);
		});

		server.get('/:id/delivery').intercept((req, res) => {
			const id = Number(req.params.id);
			const delivery = pregnancyDeliveryByPregnancyId[id];
			if (!delivery) {
				res.status(204);
			} else {
				res.status(200).json(delivery);
			}
		});

		server.get('/:id').intercept((req, res) => {
			const id = Number(req.params.id);
			const found = pregnanciesDTO.find((p) => p.id === id);
			if (!found) {
				res.status(404);
			} else {
				res.status(200).json(found);
			}
		});
	});
};
