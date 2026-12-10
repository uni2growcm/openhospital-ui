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
		date: '2026-04-20T09:30:00',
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
		riskLevel: PregnancyDTORiskLevelEnum.Medium,
		status: PregnancyDTOStatusEnum.Ongoing,
	},
];
