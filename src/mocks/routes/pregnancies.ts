import type { PollyServer } from '@pollyjs/core';
import type { PregnancyDTO } from '../../generated';
import { pregnanciesDTO } from '../fixtures/pregnanciesDTO';

let nextPregnancyId = 4000;

export const pregnancyRoutes = (server: PollyServer) => {
	server.namespace('/pregnancies', () => {
		server.get('/patient/:patientCode/active').intercept((req, res) => {
			const code = Number(req.params.patientCode);
			const hasActive = pregnanciesDTO.some(
				(p) => p.patientCode === code && p.status === 'ONGOING',
			);
			res.status(200).json(hasActive);
		});

		server.get('/:id').intercept((req, res) => {
			const id = Number(req.params.id);
			const found = pregnanciesDTO.find((p) => p.id === id);
			if (!found) {
				res.status(404).json({ message: 'Pregnancy not found.' });
				return;
			}
			res.status(200).json(found);
		});

		server.post('/').intercept((req, res) => {
			const body = JSON.parse(req.body ?? '{}') as PregnancyDTO;
			const created: PregnancyDTO = {
				...body,
				id: nextPregnancyId++,
			};
			pregnanciesDTO.push(created);
			res.status(201).json(created);
		});

		server.put('/:id').intercept((req, res) => {
			const id = Number(req.params.id);
			const body = JSON.parse(req.body ?? '{}') as PregnancyDTO;
			const index = pregnanciesDTO.findIndex((p) => p.id === id);
			if (index === -1) {
				res.status(404).json({ message: 'Pregnancy not found.' });
				return;
			}
			const updated: PregnancyDTO = {
				...pregnanciesDTO[index],
				...body,
				id,
			};
			pregnanciesDTO[index] = updated;
			res.status(200).json(updated);
		});
	});
};
