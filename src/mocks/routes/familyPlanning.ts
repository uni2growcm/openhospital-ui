import type { PollyServer } from '@pollyjs/core';
import { FPStatus } from '~/generated';
import {
	methods,
	seedRecords,
	visitTypes,
} from '../handlers/familyPlanning';

export const familyPlanningRoutes = (server: PollyServer) => {
	server.get('/typologies').intercept((req, res) => {
		const family = req.query.family;
		res
			.status(200)
			.json(family === 'FAMILYPLANNINGMETHODTYPE' ? methods : visitTypes);
	});

	server.namespace('/familyplannings', () => {
		server.get('/').intercept((req, res) => {
			const records = seedRecords().filter((record) => {
				const status = req.query.status;
				const methodCode = req.query.methodCode;
				return (
					(!status || record.status === status) &&
					(!methodCode || record.currentMethod?.code === methodCode)
				);
			});
			const page = Number(req.query.page ?? 0);
			const size = Number(req.query.size ?? 20);
			const counts = {
				[FPStatus.Active]: 0,
				[FPStatus.Changed]: 0,
				[FPStatus.Stopped]: 0,
				[FPStatus.LostToFollowup]: 0,
			};
			for (const record of seedRecords()) {
				if (record.status) {
					counts[record.status] += 1;
				}
			}
			res.status(200).json({
				data: records.slice(page * size, (page + 1) * size),
				counts,
				totalElements: records.length,
				page,
				size,
			});
		});

		server.get('/:id').intercept((req, res) => {
			const record = seedRecords().find(
				(item) => item.id === Number(req.params.id),
			);
			if (!record) {
				res.status(404).json({ message: 'Family Planning not found.' });
				return;
			}
			res.status(200).json(record);
		});
	});
};
