import {
	type PregnancyDeliveryDTO,
	type PregnancyDTO,
	PregnancyDTORiskLevelEnum,
	PregnancyDTOStatusEnum,
	type PregnancyVisitDTO,
} from '../../generated';

export const pregnanciesDTO: PregnancyDTO[] = [
	{
		id: 3021,
		patientCode: 20455,
		patientName: 'Mbida Christelle',
		patientAge: 27,
		patientSex: 'F',
		date: '2026-04-20T09:00:00',
		lmp: '2026-03-02T00:00:00',
		eddLmp: '2026-12-07T00:00:00',
		eddScan: '2026-12-04T00:00:00',
		gravidity: 3,
		parity: 2,
		miscarriages: 0,
		termDeliveries: 2,
		pretermDeliveries: 0,
		stillbirths: 0,
		livingChildren: 2,
		deceasedChildren: 0,
		desiredChildren: 4,
		breastfeeding: 'N',
		lastChildYears: 3,
		lastChildMonths: 2,
		lastChildWeeks: 0,
		lastChildDays: 0,
		riskLevel: PregnancyDTORiskLevelEnum.High,
		status: PregnancyDTOStatusEnum.Ongoing,
		nextVisitDate: '2026-10-27',
	},
	{
		id: 3020,
		patientCode: 20448,
		patientName: 'Ateba Sandrine',
		patientAge: 31,
		date: '2026-03-22T10:30:00',
		lmp: '2026-02-18T00:00:00',
		eddLmp: '2026-11-25T00:00:00',
		gravidity: 2,
		parity: 1,
		miscarriages: 0,
		riskLevel: PregnancyDTORiskLevelEnum.Low,
		status: PregnancyDTOStatusEnum.Ongoing,
		nextVisitDate: '2026-10-20',
	},
	{
		id: 3019,
		patientCode: 20430,
		patientName: 'Ngo Nyemb Pauline',
		patientAge: 19,
		date: '2026-02-14T08:15:00',
		lmp: '2026-01-10T00:00:00',
		eddLmp: '2026-10-17T00:00:00',
		gravidity: 1,
		parity: 0,
		miscarriages: 0,
		riskLevel: PregnancyDTORiskLevelEnum.Medium,
		status: PregnancyDTOStatusEnum.Ongoing,
		nextVisitDate: '2026-10-15',
	},
	{
		id: 3018,
		patientCode: 20402,
		patientName: 'Fouda Annie',
		patientAge: 34,
		date: '2026-07-05T11:00:00',
		lmp: '2026-06-05T00:00:00',
		eddLmp: '2027-03-12T00:00:00',
		gravidity: 4,
		parity: 3,
		miscarriages: 0,
		riskLevel: PregnancyDTORiskLevelEnum.Low,
		status: PregnancyDTOStatusEnum.Ongoing,
		nextVisitDate: '2026-11-03',
	},
	{
		id: 3017,
		patientCode: 20377,
		patientName: 'Eyenga Brigitte',
		patientAge: 29,
		date: '2026-01-18T09:45:00',
		lmp: '2025-12-20T00:00:00',
		eddLmp: '2026-09-26T00:00:00',
		gravidity: 2,
		parity: 2,
		miscarriages: 0,
		riskLevel: PregnancyDTORiskLevelEnum.Medium,
		status: PregnancyDTOStatusEnum.Completed,
		outcomeDate: '2026-09-24T14:00:00',
	},
	{
		id: 3016,
		patientCode: 20361,
		patientName: 'Bilong Martine',
		patientAge: 23,
		date: '2026-08-02T14:20:00',
		lmp: '2026-07-01T00:00:00',
		eddLmp: '2027-04-07T00:00:00',
		gravidity: 1,
		parity: 0,
		miscarriages: 0,
		riskLevel: PregnancyDTORiskLevelEnum.High,
		status: PregnancyDTOStatusEnum.Ongoing,
		nextVisitDate: '2026-10-16',
	},
	{
		id: 3015,
		patientCode: 20340,
		patientName: 'Manga Odile',
		patientAge: 38,
		date: '2026-05-03T08:00:00',
		lmp: '2026-04-11T00:00:00',
		eddLmp: '2027-01-16T00:00:00',
		gravidity: 5,
		parity: 3,
		miscarriages: 1,
		riskLevel: PregnancyDTORiskLevelEnum.Low,
		status: PregnancyDTOStatusEnum.Terminated,
		outcomeDate: '2026-06-30T10:00:00',
	},
	{
		id: 3014,
		patientCode: 20322,
		patientName: 'Owona Félicité',
		patientAge: 25,
		date: '2026-02-20T13:10:00',
		lmp: '2026-01-14T00:00:00',
		eddLmp: '2026-10-21T00:00:00',
		gravidity: 2,
		parity: 1,
		miscarriages: 0,
		riskLevel: PregnancyDTORiskLevelEnum.Low,
		status: PregnancyDTOStatusEnum.Ongoing,
		nextVisitDate: '2026-10-16',
	},
	{
		id: 3013,
		patientCode: 20310,
		patientName: 'Nkolo Clarisse',
		patientAge: 22,
		date: '2026-06-15T09:30:00',
		lmp: '2026-05-10T00:00:00',
		eddLmp: '2027-02-14T00:00:00',
		gravidity: 1,
		parity: 0,
		miscarriages: 0,
		riskLevel: PregnancyDTORiskLevelEnum.Low,
		status: PregnancyDTOStatusEnum.Ongoing,
		nextVisitDate: '2026-11-10',
	},
	{
		id: 3012,
		patientCode: 20298,
		patientName: 'Mballa Jeanne',
		patientAge: 36,
		date: '2026-03-01T10:00:00',
		lmp: '2026-01-25T00:00:00',
		eddLmp: '2026-11-01T00:00:00',
		gravidity: 4,
		parity: 3,
		miscarriages: 0,
		riskLevel: PregnancyDTORiskLevelEnum.High,
		status: PregnancyDTOStatusEnum.Ongoing,
		nextVisitDate: '2026-10-22',
	},
];

export const filterMockPregnancies = (params: {
	patientCode?: string | null;
	patientSearch?: string | null;
	status?: string | null;
	riskLevel?: string | null;
	fromDate?: string | null;
	toDate?: string | null;
	lmpDateFrom?: string | null;
	lmpDateTo?: string | null;
	ageFrom?: string | null;
	ageTo?: string | null;
}): PregnancyDTO[] => {
	const search = (params.patientSearch ?? '').trim().toLowerCase();
	const pCode = params.patientCode ? Number(params.patientCode) : null;
	const minAge = params.ageFrom ? Number(params.ageFrom) : null;
	const maxAge = params.ageTo ? Number(params.ageTo) : null;

	return pregnanciesDTO.filter((item) => {
		if (pCode !== null && !Number.isNaN(pCode) && item.patientCode !== pCode) {
			return false;
		}
		if (search) {
			const matchesName = (item.patientName ?? '')
				.toLowerCase()
				.includes(search);
			const matchesCode = String(item.patientCode ?? '').includes(search);
			if (!matchesName && !matchesCode) {
				return false;
			}
		}
		if (params.status && item.status !== params.status) {
			return false;
		}
		if (params.riskLevel && item.riskLevel !== params.riskLevel) {
			return false;
		}
		const regDate = (item.date ?? '').split('T')[0];
		if (params.fromDate && regDate < params.fromDate) {
			return false;
		}
		if (params.toDate && regDate > params.toDate) {
			return false;
		}
		const lmpDate = (item.lmp ?? '').split('T')[0];
		if (params.lmpDateFrom && lmpDate < params.lmpDateFrom) {
			return false;
		}
		if (params.lmpDateTo && lmpDate > params.lmpDateTo) {
			return false;
		}
		if (
			minAge !== null &&
			!Number.isNaN(minAge) &&
			(item.patientAge ?? 0) < minAge
		) {
			return false;
		}
		if (
			maxAge !== null &&
			!Number.isNaN(maxAge) &&
			(item.patientAge ?? 0) > maxAge
		) {
			return false;
		}
		return true;
	});
};

export const computeMockPregnancyStats = (items: PregnancyDTO[]) => {
	const ongoing = items.filter(
		(i) => i.status === PregnancyDTOStatusEnum.Ongoing,
	);
	const completed = items.filter(
		(i) => i.status === PregnancyDTOStatusEnum.Completed,
	);
	const terminated = items.filter(
		(i) => i.status === PregnancyDTOStatusEnum.Terminated,
	);
	const highRisk = ongoing.filter(
		(i) => i.riskLevel === PregnancyDTORiskLevelEnum.High,
	);
	return {
		totalCount: items.length,
		ongoingCount: ongoing.length,
		completedCount: completed.length,
		terminatedCount: terminated.length,
		highRiskCount: highRisk.length,
		dueIn14DaysCount: ongoing.filter(
			(i) => i.id === 3019 || i.id === 3014,
		).length,
		dueIn14DaysDates: ongoing
			.filter((i) => i.id === 3019 || i.id === 3014)
			.map((i) => (i.eddLmp ?? '').split('T')[0])
			.filter(Boolean),
		visitsThisWeekCount: ongoing.filter(
			(i) => i.id === 3019 || i.id === 3016 || i.id === 3014,
		).length,
	};
};

export const pregnancyVisitsByPregnancyId: Record<number, PregnancyVisitDTO[]> =
	{
		3021: [
			{
				id: 101,
				pregnancyId: 3021,
				visitDate: '2026-04-20T09:30:00',
				visitTypeCode: 'ANC1',
				visitTypeDescription: 'ANC 1',
				gestationalAge: '7+0',
				maternalWeight: 61.0,
				systolicBP: 110,
				diastolicBP: 70,
				edemaPresence: 'None',
				urineProtein: 'Neg',
				urineGlucose: 'Neg',
				nextAppointmentDate: '2026-06-15',
				clinicalNotes: 'Initial booking visit. Routine antenatal labs ordered.',
				postnatal: false,
			},
			{
				id: 102,
				pregnancyId: 3021,
				visitDate: '2026-06-15T10:00:00',
				visitTypeCode: 'ANC2',
				visitTypeDescription: 'ANC 2',
				gestationalAge: '15+0',
				maternalWeight: 63.0,
				systolicBP: 112,
				diastolicBP: 72,
				fundalHeight: 15,
				fetalHeartRate: 150,
				edemaPresence: 'None',
				urineProtein: 'Neg',
				urineGlucose: 'Neg',
				nextAppointmentDate: '2026-08-10',
				clinicalNotes: 'Fetal heartbeat strong. Iron and folate continued.',
				postnatal: false,
			},
			{
				id: 103,
				pregnancyId: 3021,
				visitDate: '2026-08-10T10:15:00',
				visitTypeCode: 'ANC3',
				visitTypeDescription: 'ANC 3',
				gestationalAge: '23+0',
				maternalWeight: 66.0,
				systolicBP: 118,
				diastolicBP: 76,
				fundalHeight: 23,
				fetalHeartRate: 146,
				edemaPresence: 'None',
				urineProtein: 'Neg',
				urineGlucose: 'Neg',
				nextAppointmentDate: '2026-10-13',
				clinicalNotes: 'Normal fetal growth. Ultrasound EDD 04/12/2026.',
				postnatal: false,
			},
			{
				id: 104,
				pregnancyId: 3021,
				visitDate: '2026-10-13T11:00:00',
				visitTypeCode: 'ANC4',
				visitTypeDescription: 'ANC 4',
				gestationalAge: '32+1',
				maternalWeight: 70.5,
				systolicBP: 142,
				diastolicBP: 92,
				fundalHeight: 31,
				fetalHeartRate: 142,
				fetalPresentation: 'Cephalic',
				edemaPresence: 'Mild',
				urineProtein: '+',
				urineGlucose: 'Neg',
				nextAppointmentDate: '2026-10-27',
				clinicalNotes:
					'Raised BP with proteinuria and mild ankle oedema; headache denied. Risk raised to High. Repeat BP in 2 weeks or sooner if symptoms; referral to doctor for review.',
				postnatal: false,
			},
		],
	};

export const pregnancyDeliveryByPregnancyId: Record<
	number,
	PregnancyDeliveryDTO
> = {};
