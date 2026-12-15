import type { PollyServer } from '@pollyjs/core';
import { hivInfantCandidates } from '../fixtures/hivInfants';
import patientDTO, { patientDTO2 } from '../fixtures/patientDTO';
import patientDTOOut from '../fixtures/patientDTOOut';

export const patientRoutes = (server: PollyServer) => {
	server.namespace('/patients', () => {
		server.post('/').intercept((req, res) => {
			const body = req.jsonBody();
			switch (body.firstName) {
				case 'fail':
					res.status(400);
					break;
				default:
					res.status(201).json({ ...body, code: 1 });
					break;
			}
		});

		server.get('/:code').intercept((req, res) => {
			const code = req.params.code;
			switch (code) {
				case '1234561':
					res.status(400);
					break;
				case '1234562':
					res.status(204);

					break;
				case '1234563':
					res.status(200).json({ ...patientDTOOut, code });
					break;
				default: {
					const candidate = hivInfantCandidates().find(
						(item) => String(item.patient?.code) === code,
					)?.patient;
					res.status(200).json(candidate ?? { ...patientDTO, code });
				}
			}
		});

		server.put('/:code').intercept((req, res) => {
			const code = req.params.code;
			switch (code) {
				case '1234561':
					res.status(400);
					break;
				case '1234562':
					res.status(204);

					break;
				default:
					res.status(200).json(patientDTO);
			}
		});

		server.get('/search').intercept((req, res) => {
			switch (req.query.firstName) {
				case 'empty':
					res.status(200).json([]);
					break;
				case 'unexpected':
					res.status(200).json({});
					break;
				case 'fail':
					res.status(400);
					break;
				default: {
					const firstNameQuery = String(req.query.firstName ?? '')
						.trim()
						.toLowerCase();
					const secondNameQuery = String(req.query.secondName ?? '')
						.trim()
						.toLowerCase();
					const matchingCandidates =
						firstNameQuery || secondNameQuery
							? hivInfantCandidates()
									.map((item) => item.patient)
									.filter(
										(patient): patient is NonNullable<typeof patient> =>
											Boolean(patient) &&
											(!firstNameQuery ||
												(patient.firstName ?? '')
													.toLowerCase()
													.includes(firstNameQuery)) &&
											(!secondNameQuery ||
												(patient.secondName ?? '')
													.toLowerCase()
													.includes(secondNameQuery)),
									)
							: [];
					if (matchingCandidates.length > 0) {
						res.status(200).json(matchingCandidates);
						break;
					}
					res
						.status(200)
						.json([
							patientDTO,
							patientDTO,
							patientDTO,
							patientDTO,
							patientDTO,
							patientDTO2,
						]);
				}
			}
		});
	});
};
