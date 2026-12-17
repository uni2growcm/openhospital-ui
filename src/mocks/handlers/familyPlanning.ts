import { HttpResponse } from 'msw';
import {
	type FamilyPlanningDTO,
	type FamilyPlanningMethodChangeDTO,
	type FamilyPlanningRequestDTO,
	type FamilyPlanningStatusChangeDTO,
	type FamilyPlanningVisitDTO,
	type FamilyPlanningVisitRequestDTO,
	FPStatus,
	type PatientDTO,
	PatientDTOBloodTypeEnum,
	PatientDTOSexEnum,
	type FamilyPlanningTypologyDTO,
} from '~/generated';
import { http } from '../utils';

export const methods: FamilyPlanningTypologyDTO[] = [
	{
		code: 'IMPLANT',
		description: 'Implant',
		family: 'FAMILYPLANNINGMETHODTYPE',
	},
	{
		code: 'DMPA',
		description: 'Injectable (DMPA)',
		family: 'FAMILYPLANNINGMETHODTYPE',
	},
	{
		code: 'CONDOM',
		description: 'Condoms',
		family: 'FAMILYPLANNINGMETHODTYPE',
	},
];

export const visitTypes: FamilyPlanningTypologyDTO[] = [
	{
		code: 'INITIATION',
		description: 'Initiation',
		family: 'FAMILYPLANNINGVISITTYPE',
	},
	{
		code: 'FOLLOWUP',
		description: 'Follow-up',
		family: 'FAMILYPLANNINGVISITTYPE',
	},
	{
		code: 'COUNSELLING',
		description: 'Counselling',
		family: 'FAMILYPLANNINGVISITTYPE',
	},
];

const makePatient = (
	code: number,
	firstName: string,
	secondName: string,
	age: number,
): PatientDTO => ({
	code,
	firstName,
	secondName,
	age,
	sex: PatientDTOSexEnum.F,
	city: 'Sample City',
	motherName: 'Sample mother',
	fatherName: 'Sample father',
	bloodType: PatientDTOBloodTypeEnum.A2,
});

const method = (code: string) => methods.find((item) => item.code === code);
const visitType = (code: string) =>
	visitTypes.find((item) => item.code === code);

const visit = (
	id: number,
	visitDate: string,
	typeCode: string,
	notes: string,
	nextAppointmentDate?: string,
): FamilyPlanningVisitDTO => ({
	id,
	visitDate,
	visitType: visitType(typeCode),
	notes,
	nextAppointmentDate,
	lock: 0,
});

export const seedRecords = (): FamilyPlanningDTO[] => [
	{
		id: 118,
		patient: makePatient(20377, 'Eyenga', 'Brigitte', 29),
		status: FPStatus.Active,
		currentMethod: method('IMPLANT'),
		registrationDate: '2026-10-05T00:00:00',
		nextAppointmentDate: '2027-01-05',
		methodHistory: [
			{
				id: 1181,
				method: method('IMPLANT'),
				startDate: '2026-10-05',
				lock: 0,
			},
		],
		visits: [
			visit(
				11801,
				'2026-10-05T00:00:00',
				'INITIATION',
				'Counselled, implant inserted left arm. Review in 3 months.',
				'2027-01-05',
			),
		],
		lock: 0,
	},
	{
		id: 117,
		patient: makePatient(20388, 'Essomba', 'Rose', 31),
		status: FPStatus.Active,
		currentMethod: method('DMPA'),
		registrationDate: '2026-09-20T00:00:00',
		nextAppointmentDate: '2026-12-20',
		methodHistory: [
			{
				id: 1171,
				method: method('DMPA'),
				startDate: '2026-09-20',
				lock: 0,
			},
		],
		visits: [
			visit(
				11701,
				'2026-09-20T00:00:00',
				'INITIATION',
				'Started injectable contraception.',
				'2026-12-20',
			),
		],
		lock: 0,
	},
	{
		id: 115,
		patient: makePatient(19870, 'Abena', 'Martine', 28),
		status: FPStatus.Changed,
		currentMethod: method('IMPLANT'),
		registrationDate: '2026-07-14T00:00:00',
		nextAppointmentDate: '2027-01-09',
		methodHistory: [
			{
				id: 1151,
				method: method('DMPA'),
				startDate: '2026-07-14',
				endDate: '2026-09-01',
				stopReason: 'Changed method',
				lock: 0,
			},
			{
				id: 1152,
				method: method('IMPLANT'),
				startDate: '2026-09-01',
				lock: 0,
			},
		],
		visits: [
			visit(
				11501,
				'2026-09-01T00:00:00',
				'FOLLOWUP',
				'Method changed after counselling.',
				'2027-01-09',
			),
		],
		lock: 0,
	},
	{
		id: 110,
		patient: makePatient(18990, 'Kamga', 'Lucie', 34),
		status: FPStatus.Stopped,
		currentMethod: method('CONDOM'),
		registrationDate: '2026-06-22T00:00:00',
		methodHistory: [
			{
				id: 1101,
				method: method('CONDOM'),
				startDate: '2026-06-22',
				endDate: '2026-10-02',
				stopReason: 'Patient requested to stop.',
				lock: 0,
			},
		],
		visits: [],
		lock: 0,
	},
	{
		id: 104,
		patient: makePatient(18501, 'Tsala', 'Agnès', 26),
		status: FPStatus.LostToFollowup,
		currentMethod: method('DMPA'),
		registrationDate: '2026-06-15T00:00:00',
		methodHistory: [
			{
				id: 1041,
				method: method('DMPA'),
				startDate: '2026-06-15',
				lock: 0,
			},
		],
		visits: [],
		lock: 0,
	},
];

let familyPlannings = seedRecords();
let nextVisitId = 20000;

const parseDate = (value: string | null) => value ?? '';

const matchesVisitFilters = (
	record: FamilyPlanningDTO,
	params: URLSearchParams,
) => {
	const from = parseDate(params.get('visitFrom'));
	const to = parseDate(params.get('visitTo'));
	const type = params.get('visitTypeCode');
	if (!from && !to && !type) {
		return true;
	}
	return Boolean(
		record.visits?.some((item) => {
			const date = item.visitDate?.slice(0, 10) ?? '';
			return (
				(!from || date >= from) &&
				(!to || date <= to) &&
				(!type || item.visitType?.code === type)
			);
		}),
	);
};

const matchesFilters = (record: FamilyPlanningDTO, params: URLSearchParams) => {
	const patientQuery = params.get('patient')?.trim().toLowerCase();
	const patientText =
		`${record.patient?.firstName ?? ''} ${record.patient?.secondName ?? ''} ${record.patient?.code ?? ''}`.toLowerCase();
	const registrationDate = record.registrationDate?.slice(0, 10) ?? '';
	const registrationFrom = parseDate(params.get('registrationFrom'));
	const registrationTo = parseDate(params.get('registrationTo'));
	return (
		(!patientQuery || patientText.includes(patientQuery)) &&
		(!params.get('methodCode') ||
			record.currentMethod?.code === params.get('methodCode')) &&
		(!params.get('status') || record.status === params.get('status')) &&
		(!registrationFrom || registrationDate >= registrationFrom) &&
		(!registrationTo || registrationDate <= registrationTo) &&
		matchesVisitFilters(record, params)
	);
};

const responseFor = (record: FamilyPlanningDTO) => ({
	...record,
	methodHistory: record.methodHistory ?? [],
	visits: record.visits ?? [],
	visitsCount: record.visits?.length ?? 0,
});

export const familyPlanning = [
	http.get('/typologies', ({ request }) => {
		const family = new URL(request.url).searchParams.get('family');
		return HttpResponse.json(
			family === 'FAMILYPLANNINGMETHODTYPE' ? methods : visitTypes,
		);
	}),
	http.get('/familyplannings', ({ request }) => {
		const params = new URL(request.url).searchParams;
		const records = familyPlannings.filter((record) =>
			matchesFilters(record, params),
		);
		const counts: Record<string, number> = {
			ACTIVE: 0,
			CHANGED: 0,
			STOPPED: 0,
			LOST_TO_FOLLOWUP: 0,
		};
		const countParams = new URLSearchParams(params);
		countParams.delete('status');
		for (const record of familyPlannings.filter((item) =>
			matchesFilters(item, countParams),
		)) {
			if (record.status) {
				counts[record.status] += 1;
			}
		}
		const page = Number(params.get('page') ?? 0);
		const size = Number(params.get('size') ?? 100);
		return HttpResponse.json({
			data: records.slice(page * size, (page + 1) * size).map(responseFor),
			counts,
			totalElements: records.length,
			page,
			size,
		});
	}),
	http.get('/familyplannings/{id}', ({ params }) => {
		const record = familyPlannings.find(
			(item) => item.id === Number(params.id),
		);
		return record
			? HttpResponse.json(responseFor(record))
			: HttpResponse.json(
					{ message: 'Family Planning not found.' },
					{ status: 404 },
				);
	}),
	http.post('/familyplannings', async ({ request }) => {
		const body = (await request.json()) as FamilyPlanningRequestDTO;
		const record: FamilyPlanningDTO = {
			id: Math.max(0, ...familyPlannings.map((item) => item.id ?? 0)) + 1,
			patient: makePatient(body.patientCode, 'New', 'Patient', 24),
			status: body.status ?? FPStatus.Active,
			currentMethod: method(body.methodCode),
			registrationDate: body.registrationDate,
			notes: body.notes,
			methodHistory: [
				{
					id: Date.now(),
					method: method(body.methodCode),
					startDate: body.registrationDate.slice(0, 10),
					lock: 0,
				},
			],
			visits: [],
			lock: 0,
		};
		familyPlannings = [record, ...familyPlannings];
		return HttpResponse.json(responseFor(record), { status: 201 });
	}),
	http.put('/familyplannings/{id}', async ({ params, request }) => {
		const body = (await request.json()) as FamilyPlanningRequestDTO;
		const record = familyPlannings.find(
			(item) => item.id === Number(params.id),
		);
		if (!record) {
			return HttpResponse.json(
				{ message: 'Family Planning not found.' },
				{ status: 404 },
			);
		}
		const method = methods.find((item) => item.code === body.methodCode);
		if (method) {
			record.currentMethod = method;
		}
		record.registrationDate = body.registrationDate;
		record.status = body.status ?? record.status;
		record.notes = body.notes;
		return HttpResponse.json(responseFor(record));
	}),
	http.delete('/familyplannings/{id}', ({ params }) => {
		familyPlannings = familyPlannings.filter(
			(item) => item.id !== Number(params.id),
		);
		return HttpResponse.json(true);
	}),
	http.post('/familyplannings/{id}/stop', async ({ params, request }) => {
		const body = (await request.json()) as FamilyPlanningStatusChangeDTO;
		const record = familyPlannings.find(
			(item) => item.id === Number(params.id),
		);
		if (!record) {
			return HttpResponse.json(
				{ message: 'Family Planning not found.' },
				{ status: 404 },
			);
		}
		record.status = FPStatus.Stopped;
		const currentHistory = record.methodHistory?.at(-1);
		if (currentHistory) {
			currentHistory.endDate = body.date;
			currentHistory.stopReason = body.reason;
		}
		return HttpResponse.json(responseFor(record));
	}),
	http.post(
		'/familyplannings/{id}/change-method',
		async ({ params, request }) => {
			const body = (await request.json()) as FamilyPlanningMethodChangeDTO;
			const record = familyPlannings.find(
				(item) => item.id === Number(params.id),
			);
			if (!record) {
				return HttpResponse.json(
					{ message: 'Family Planning not found.' },
					{ status: 404 },
				);
			}
			const currentHistory = record.methodHistory?.at(-1);
			if (currentHistory) {
				currentHistory.endDate = body.date;
				currentHistory.stopReason = body.reason;
			}
			record.currentMethod = method(body.methodCode);
			record.status = FPStatus.Changed;
			record.methodHistory = [
				...(record.methodHistory ?? []),
				{
					id: Date.now(),
					method: method(body.methodCode),
					startDate: body.date,
					lock: 0,
				},
			];
			return HttpResponse.json(responseFor(record));
		},
	),
	http.post('/familyplannings/{id}/visits', async ({ params, request }) => {
		const body = (await request.json()) as FamilyPlanningVisitRequestDTO;
		const record = familyPlannings.find(
			(item) => item.id === Number(params.id),
		);
		if (!record) {
			return HttpResponse.json(
				{ message: 'Family Planning not found.' },
				{ status: 404 },
			);
		}
		const newVisit: FamilyPlanningVisitDTO = {
			id: nextVisitId++,
			visitDate: body.visitDate,
			visitType: visitType(body.visitTypeCode),
			nextAppointmentDate: body.nextAppointmentDate,
			notes: body.notes,
			lock: 0,
		};
		record.visits = [...(record.visits ?? []), newVisit];
		record.nextAppointmentDate = body.nextAppointmentDate;
		return HttpResponse.json(newVisit, { status: 201 });
	}),
	http.put(
		'/familyplannings/{id}/visits/{visitId}',
		async ({ params, request }) => {
			const body = (await request.json()) as FamilyPlanningVisitRequestDTO;
			const record = familyPlannings.find(
				(item) => item.id === Number(params.id),
			);
			const existing = record?.visits?.find(
				(item) => item.id === Number(params.visitId),
			);
			if (!record || !existing) {
				return HttpResponse.json(
					{ message: 'Family Planning visit not found.' },
					{ status: 404 },
				);
			}
			existing.visitDate = body.visitDate;
			existing.visitType = visitType(body.visitTypeCode);
			existing.nextAppointmentDate = body.nextAppointmentDate;
			existing.notes = body.notes;
			record.nextAppointmentDate = body.nextAppointmentDate;
			return HttpResponse.json(existing);
		},
	),
	http.delete('/familyplannings/{id}/visits/{visitId}', ({ params }) => {
		const record = familyPlannings.find(
			(item) => item.id === Number(params.id),
		);
		if (!record) {
			return HttpResponse.json(
				{ message: 'Family Planning not found.' },
				{ status: 404 },
			);
		}
		record.visits = record.visits?.filter(
			(item) => item.id !== Number(params.visitId),
		);
		return HttpResponse.json(true);
	}),
];
