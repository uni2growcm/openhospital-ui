import type { PollyServer } from '@pollyjs/core';
import {
	computeMockPregnancyStats,
	filterMockPregnancies,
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
	});
};
