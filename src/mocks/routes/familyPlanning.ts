import type { PollyServer } from '@pollyjs/core';
import {
	FPStatus,
	type FamilyPlanningVisitDTO,
	type FamilyPlanningVisitRequestDTO,
} from '~/generated';
import {
	methods,
	seedRecords,
	visitTypes,
} from '../handlers/familyPlanning';

export const familyPlanningRoutes = (server: PollyServer) => {
	const records = seedRecords();
	let nextVisitId = 20000;

	server.get('/typologies').intercept((req, res) => {
		const family = req.query.family;
		res
			.status(200)
			.json(family === 'FAMILYPLANNINGMETHODTYPE' ? methods : visitTypes);
	});

	server.namespace('/familyplannings', () => {
		server.get('/').intercept((req, res) => {
			const filteredRecords = records.filter((record) => {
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
			for (const record of records) {
				if (record.status) {
					counts[record.status] += 1;
				}
			}
			res.status(200).json({
				data: filteredRecords.slice(page * size, (page + 1) * size),
				counts,
				totalElements: filteredRecords.length,
				page,
				size,
			});
		});

		server.get('/:id').intercept((req, res) => {
			const record = records.find(
				(item) => item.id === Number(req.params.id),
			);
			if (!record) {
				res.status(404).json({ message: 'Family Planning not found.' });
				return;
			}
			res.status(200).json(record);
		});

		server.post('/:id/visits').intercept((req, res) => {
			const record = records.find(
				(item) => item.id === Number(req.params.id),
			);
			if (!record) {
				res.status(404).json({ message: 'Family Planning not found.' });
				return;
			}

			const body = req.jsonBody() as FamilyPlanningVisitRequestDTO;
			const visitType = visitTypes.find(
				(item) => item.code === body.visitTypeCode,
			);
			const visit: FamilyPlanningVisitDTO = {
				id: nextVisitId++,
				visitDate: body.visitDate,
				visitType,
				nextAppointmentDate: body.nextAppointmentDate,
				notes: body.notes,
				lock: 0,
			};
			record.visits = [...(record.visits ?? []), visit];
			record.nextAppointmentDate = body.nextAppointmentDate;

			res.status(201).json(visit);
		});
	});
};
