import {
	type PregnancyDTO,
	PregnancyDTORiskLevelEnum,
	PregnancyDTOStatusEnum,
} from '../../generated';

export const pregnanciesDTO: PregnancyDTO[] = [
	{
		id: 3021,
		patientCode: 20455,
		patientName: 'Mbida Christelle',
		patientAge: 27,
		patientSex: 'F',
		date: '2026-04-10T09:00:00',
		lmp: '2026-03-02T00:00:00',
		eddLmp: '2026-12-07T00:00:00',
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
