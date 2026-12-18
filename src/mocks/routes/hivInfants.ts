import type { PollyServer } from '@pollyjs/core';
import {
	type HIVInfantDTO,
	type HIVInfantRequestDTO,
	HIVInfantStatus,
	type HIVVisitDTO,
	type HIVVisitRequestDTO,
	type PatientDTO,
} from '~/generated';
import { hivInfantCandidates, seedHivInfants } from '../fixtures/hivInfants';
import patientDTO, { patientDTO2 } from '../fixtures/patientDTO';

const patientText = (infant: HIVInfantDTO) =>
	[
		infant.patient?.firstName,
		infant.patient?.secondName,
		infant.patient?.code,
		infant.mother?.firstName,
		infant.mother?.secondName,
		infant.mother?.code,
	]
		.filter(Boolean)
		.join(' ')
		.toLowerCase();

const updateSummary = (infant: HIVInfantDTO) => {
	const visits = [...(infant.visits ?? [])].sort((a, b) =>
		(b.visitDate ?? '').localeCompare(a.visitDate ?? ''),
	);
	const latest = visits[0];
	infant.lastVisitDate = latest?.visitDate;
	infant.lastPCRResult = latest?.pcrResult;
	infant.nextAppointmentDate = latest?.nextAppointmentDate;
};

const matchesDateRange = (
	value: string | undefined,
	from: string | undefined,
	to: string | undefined,
) => {
	const normalized = value?.slice(0, 10) ?? '';
	return (!from || normalized >= from) && (!to || normalized <= to);
};

export const hivInfantsRoutes = (server: PollyServer) => {
	let infants = seedHivInfants();
	let candidates = hivInfantCandidates();
	let nextInfantId = 9200;
	let nextVisitId = 92000;

	const resolvePatient = (code?: number): PatientDTO | undefined => {
		if (code === undefined) {
			return undefined;
		}
		for (const item of infants) {
			if (item.patient?.code === code) {
				return item.patient;
			}
			if (item.mother?.code === code) {
				return item.mother;
			}
		}
		const candidate = candidates.find((item) => item.patient?.code === code);
		if (candidate?.patient) {
			return candidate.patient;
		}
		if (patientDTO.code === code) {
			return patientDTO;
		}
		if (patientDTO2.code === code) {
			return patientDTO2;
		}
		return { code, name: `#${code}` } as unknown as PatientDTO;
	};

	server.namespace('/hiv-infants', () => {
		server.get('/configuration').intercept((_req, res) => {
			res.status(200).json({ maxAgeMonths: 24 });
		});

		server.get('/patient-candidates').intercept((req, res) => {
			const search = String(req.query.search ?? '')
				.trim()
				.toLowerCase();
			const filtered = candidates.filter((candidate) => {
				const name =
					`${candidate.patient?.firstName ?? ''} ${candidate.patient?.secondName ?? ''} ${candidate.patient?.code ?? ''}`.toLowerCase();
				return name.includes(search);
			});
			res.status(200).json(filtered);
		});

		server.get('/').intercept((req, res) => {
			const patient = String(req.query.patient ?? '')
				.trim()
				.toLowerCase();
			const status = String(req.query.status ?? '');
			const feedingType = String(req.query.feedingType ?? '');
			const ageFrom = Number(req.query.ageFromMonths ?? 0);
			const ageToValue = req.query.ageToMonths;
			const ageTo =
				ageToValue === undefined || ageToValue === ''
					? Number.POSITIVE_INFINITY
					: Number(ageToValue);
			const registrationFrom = req.query.registrationFrom as string | undefined;
			const registrationTo = req.query.registrationTo as string | undefined;
			const followUpFrom = req.query.followUpFrom as string | undefined;
			const followUpTo = req.query.followUpTo as string | undefined;
			const page = Number(req.query.page ?? 0);
			const size = Number(req.query.size ?? 20);
			const filtered = infants.filter(
				(infant) =>
					(!patient || patientText(infant).includes(patient)) &&
					(!status || infant.status === status) &&
					(!feedingType || infant.feedingType === feedingType) &&
					(infant.ageMonths ?? -1) >= ageFrom &&
					(infant.ageMonths ?? Number.POSITIVE_INFINITY) <= ageTo &&
					matchesDateRange(
						infant.registrationDate,
						registrationFrom,
						registrationTo,
					) &&
					matchesDateRange(infant.followUpStartDate, followUpFrom, followUpTo),
			);
			const data = filtered.slice(page * size, (page + 1) * size);
			res.status(200).json({
				data,
				totalElements: filtered.length,
				page,
				size,
			});
		});

		server.get('/:id').intercept((req, res) => {
			const infant = infants.find((item) => item.id === Number(req.params.id));
			if (!infant) {
				res.status(404).json({ message: 'HIV infant not found.' });
				return;
			}
			res.status(200).json(infant);
		});

		server.post('/').intercept((req, res) => {
			const body = req.jsonBody() as HIVInfantRequestDTO;
			const candidate = candidates.find(
				(item) => item.patient?.code === body.patientCode,
			);
			if (!candidate?.patient) {
				res.status(404).json({ message: 'Eligible patient not found.' });
				return;
			}
			if (
				infants.some(
					(infant) => infant.patient?.code === candidate.patient?.code,
				)
			) {
				res.status(409).json({ message: 'Patient is already enrolled.' });
				return;
			}

			if (
				body.followUpEndDate &&
				body.followUpStartDate &&
				body.followUpEndDate < body.followUpStartDate
			) {
				res
					.status(400)
					.json({ message: 'maternity.hiv.follow_up_dates_error' });
				return;
			}
			const created: HIVInfantDTO = {
				id: nextInfantId++,
				patient: candidate.patient,
				mother: resolvePatient(body.motherCode),
				status: body.status ?? HIVInfantStatus.Active,
				feedingType: body.feedingType,
				registrationDate: body.registrationDate,
				birthWeight: body.birthWeight,
				gestationalAge: body.gestationalAge,
				followUpStartDate: body.followUpStartDate,
				followUpEndDate: body.followUpEndDate,
				notes: body.notes,
				ageMonths: candidate.ageMonths,
				visits: [],
				lock: 0,
			};
			if (body.firstVisit) {
				created.visits = [makeVisit(created.id ?? 0, body.firstVisit)];
			}
			updateSummary(created);
			infants = [created, ...infants];
			candidates = candidates.filter(
				(item) => item.patient?.code !== candidate.patient?.code,
			);
			res.status(201).json(created);
		});

		server.put('/:id').intercept((req, res) => {
			const id = Number(req.params.id);
			const body = req.jsonBody() as HIVInfantRequestDTO;
			const infant = infants.find((item) => item.id === id);
			if (!infant) {
				res.status(404).json({ message: 'HIV infant not found.' });
				return;
			}
			if (
				body.followUpEndDate &&
				body.followUpStartDate &&
				body.followUpEndDate < body.followUpStartDate
			) {
				res
					.status(400)
					.json({ message: 'maternity.hiv.follow_up_dates_error' });
				return;
			}
			infant.mother = resolvePatient(body.motherCode);
			infant.status = body.status ?? infant.status;
			infant.feedingType = body.feedingType;
			infant.registrationDate = body.registrationDate;
			infant.birthWeight = body.birthWeight;
			infant.gestationalAge = body.gestationalAge;
			infant.followUpStartDate = body.followUpStartDate;
			infant.followUpEndDate = body.followUpEndDate;
			infant.notes = body.notes;
			infant.lock = (infant.lock ?? 0) + 1;
			res.status(200).json(infant);
		});

		server.delete('/:id').intercept((req, res) => {
			const id = Number(req.params.id);
			infants = infants.filter((infant) => infant.id !== id);
			res.status(200).json(true);
		});

		server.get('/:id/visits').intercept((req, res) => {
			const infant = infants.find((item) => item.id === Number(req.params.id));
			if (!infant) {
				res.status(404).json({ message: 'HIV infant not found.' });
				return;
			}
			const dateFrom = req.query.dateFrom as string | undefined;
			const dateTo = req.query.dateTo as string | undefined;
			const pcrResult = String(req.query.pcrResult ?? '');
			const page = Number(req.query.page ?? 0);
			const size = Number(req.query.size ?? 20);
			const visits = [...(infant.visits ?? [])]
				.filter(
					(visit) =>
						matchesDateRange(visit.visitDate, dateFrom, dateTo) &&
						(!pcrResult || visit.pcrResult === pcrResult),
				)
				.sort((a, b) => (b.visitDate ?? '').localeCompare(a.visitDate ?? ''));
			res.status(200).json({
				data: visits.slice(page * size, (page + 1) * size),
				totalElements: visits.length,
				page,
				size,
			});
		});

		server.post('/:id/visits').intercept((req, res) => {
			const infant = infants.find((item) => item.id === Number(req.params.id));
			if (!infant) {
				res.status(404).json({ message: 'HIV infant not found.' });
				return;
			}
			const body = req.jsonBody() as HIVVisitRequestDTO;
			const visit = makeVisit(infant.id ?? 0, body);
			infant.visits = [...(infant.visits ?? []), visit];
			updateSummary(infant);
			res.status(201).json(visit);
		});

		server.put('/:id/visits/:visitId').intercept((req, res) => {
			const infant = infants.find((item) => item.id === Number(req.params.id));
			const visitId = Number(req.params.visitId);
			if (!infant) {
				res.status(404).json({ message: 'HIV infant not found.' });
				return;
			}
			const body = req.jsonBody() as HIVVisitRequestDTO;
			const updated: HIVVisitDTO = {
				...body,
				id: visitId,
				infantId: infant.id,
			};
			infant.visits = (infant.visits ?? []).map((visit) =>
				visit.id === visitId ? updated : visit,
			);
			updateSummary(infant);
			res.status(200).json(updated);
		});

		server.delete('/:id/visits/:visitId').intercept((req, res) => {
			const infant = infants.find((item) => item.id === Number(req.params.id));
			if (!infant) {
				res.status(404).json({ message: 'HIV infant not found.' });
				return;
			}
			const visitId = Number(req.params.visitId);
			infant.visits = (infant.visits ?? []).filter(
				(visit) => visit.id !== visitId,
			);
			updateSummary(infant);
			res.status(200).json(true);
		});
	});

	function makeVisit(infantId: number, body: HIVVisitRequestDTO): HIVVisitDTO {
		return {
			id: nextVisitId++,
			infantId,
			visitDate: body.visitDate,
			weight: body.weight,
			height: body.height,
			pcrResult: body.pcrResult,
			viralLoad: body.viralLoad,
			cd4Count: body.cd4Count,
			cd4Percent: body.cd4Percent,
			hemoglobin: body.hemoglobin,
			adherence: body.adherence,
			nextAppointmentDate: body.nextAppointmentDate,
			notes: body.notes,
			lock: 0,
		};
	}
};
