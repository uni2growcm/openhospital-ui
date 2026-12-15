import { format, subMonths } from 'date-fns';
import {
	type HIVInfantCandidateDTO,
	type HIVInfantDTO,
	type HIVVisitDTO,
	HIVInfantFeedingType,
	HIVInfantStatus,
	HIVPCRResult,
	type PatientDTO,
	PatientDTOBloodTypeEnum,
	PatientDTOHasInsuranceEnum,
	PatientDTOSexEnum,
	PatientDTOStatusEnum,
} from '~/generated';

const date = (value: Date) => format(value, 'yyyy-MM-dd');

const patient = (
	code: number,
	firstName: string,
	secondName: string,
	birthDate: Date,
	sex: PatientDTOSexEnum,
): PatientDTO => ({
	code,
	firstName,
	secondName,
	name: `${firstName} ${secondName}`,
	birthDate: `${date(birthDate)}T00:00:00`,
	age: Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
	sex,
	city: 'Sample City',
	motherName: 'Sample mother',
	fatherName: 'Sample father',
	bloodType: PatientDTOBloodTypeEnum.A2,
	hasInsurance: PatientDTOHasInsuranceEnum.N,
	status: PatientDTOStatusEnum.O,
});

const infantVisits = (
	infantId: number,
	startingVisitId: number,
	entries: Array<{
		ageMonths: number;
		monthsAgo: number;
		weight: number;
		height: number;
		pcrResult: HIVPCRResult;
		adherence: number;
		treatment: string;
		nextAppointmentMonths: number;
	}>,
): HIVVisitDTO[] =>
	entries.map((entry, index) => ({
		id: startingVisitId + index,
		infantId,
		visitDate: `${date(subMonths(new Date(), entry.monthsAgo))}T09:00:00`,
		ageMonths: entry.ageMonths,
		weight: entry.weight,
		height: entry.height,
		pcrResult: entry.pcrResult,
		adherence: entry.adherence,
		notes: entry.treatment,
		nextAppointmentDate: date(
			subMonths(new Date(), entry.monthsAgo - entry.nextAppointmentMonths),
		),
		lock: 0,
	}));

export const seedHivInfants = (): HIVInfantDTO[] => {
	const now = new Date();
	const infantOneId = 9101;
	const infantTwoId = 9102;
	const infantThreeId = 9103;
	const firstVisits = infantVisits(infantOneId, 91011, [
		{
			ageMonths: 1,
			monthsAgo: 7,
			weight: 3.8,
			height: 52,
			pcrResult: HIVPCRResult.Pending,
			adherence: 100,
			treatment: 'Nevirapine prophylaxis',
			nextAppointmentMonths: 2,
		},
		{
			ageMonths: 4,
			monthsAgo: 4,
			weight: 5.9,
			height: 59,
			pcrResult: HIVPCRResult.Negative,
			adherence: 95,
			treatment: 'Nevirapine prophylaxis',
			nextAppointmentMonths: 3,
		},
		{
			ageMonths: 7,
			monthsAgo: 1,
			weight: 7.3,
			height: 66,
			pcrResult: HIVPCRResult.Negative,
			adherence: 100,
			treatment: 'Cotrimoxazole prophylaxis',
			nextAppointmentMonths: 2,
		},
	]);
	const secondVisits = infantVisits(infantTwoId, 91021, [
		{
			ageMonths: 6,
			monthsAgo: 10,
			weight: 6.4,
			height: 63,
			pcrResult: HIVPCRResult.Pending,
			adherence: 90,
			treatment: 'Nevirapine prophylaxis',
			nextAppointmentMonths: 2,
		},
		{
			ageMonths: 12,
			monthsAgo: 4,
			weight: 8.5,
			height: 73,
			pcrResult: HIVPCRResult.Negative,
			adherence: 85,
			treatment: 'Cotrimoxazole prophylaxis',
			nextAppointmentMonths: -2,
		},
	]);
	const thirdVisits = infantVisits(infantThreeId, 91031, [
		{
			ageMonths: 2,
			monthsAgo: 1,
			weight: 4.7,
			height: 56,
			pcrResult: HIVPCRResult.Pending,
			adherence: 100,
			treatment: 'Nevirapine prophylaxis',
			nextAppointmentMonths: 1,
		},
	]);

	return [
		{
			id: infantOneId,
			patient: patient(
				20901,
				'Ayo',
				'Mensah',
				subMonths(now, 8),
				PatientDTOSexEnum.M,
			),
			mother: patient(
				20911,
				'Akosua',
				'Mensah',
				subMonths(now, 288),
				PatientDTOSexEnum.F,
			),
			status: HIVInfantStatus.Active,
			feedingType: HIVInfantFeedingType.Maternal,
			registrationDate: `${date(subMonths(now, 7))}T09:00:00`,
			birthWeight: 3.1,
			gestationalAge: 38,
			followUpStartDate: date(subMonths(now, 7)),
			ageMonths: 8,
			lastVisitDate: firstVisits[2].visitDate,
			lastPCRResult: firstVisits[2].pcrResult,
			nextAppointmentDate: firstVisits[2].nextAppointmentDate,
			visits: firstVisits,
			lock: 0,
		},
		{
			id: infantTwoId,
			patient: patient(
				20902,
				'Kofi',
				'Boateng',
				subMonths(now, 16),
				PatientDTOSexEnum.M,
			),
			mother: patient(
				20912,
				'Ama',
				'Boateng',
				subMonths(now, 324),
				PatientDTOSexEnum.F,
			),
			status: HIVInfantStatus.Active,
			feedingType: HIVInfantFeedingType.Mixed,
			registrationDate: `${date(subMonths(now, 15))}T11:30:00`,
			birthWeight: 2.8,
			gestationalAge: 36,
			followUpStartDate: date(subMonths(now, 15)),
			ageMonths: 16,
			lastVisitDate: secondVisits[1].visitDate,
			lastPCRResult: secondVisits[1].pcrResult,
			nextAppointmentDate: secondVisits[1].nextAppointmentDate,
			visits: secondVisits,
			lock: 0,
		},
		{
			id: infantThreeId,
			patient: patient(
				20903,
				'Imani',
				'Kamau',
				subMonths(now, 3),
				PatientDTOSexEnum.F,
			),
			mother: patient(
				20913,
				'Wanjiku',
				'Kamau',
				subMonths(now, 252),
				PatientDTOSexEnum.F,
			),
			status: HIVInfantStatus.Transferred,
			feedingType: HIVInfantFeedingType.Artificial,
			registrationDate: `${date(subMonths(now, 2))}T08:15:00`,
			birthWeight: 2.5,
			gestationalAge: 35,
			followUpStartDate: date(subMonths(now, 2)),
			ageMonths: 3,
			lastVisitDate: thirdVisits[0].visitDate,
			lastPCRResult: thirdVisits[0].pcrResult,
			nextAppointmentDate: thirdVisits[0].nextAppointmentDate,
			visits: thirdVisits,
			lock: 0,
		},
	];
};

export const hivInfantCandidates = (): HIVInfantCandidateDTO[] => {
	const now = new Date();
	return [
		{
			patient: patient(
				20921,
				'Zuri',
				'Okafor',
				subMonths(now, 5),
				PatientDTOSexEnum.F,
			),
			ageMonths: 5,
		},
		{
			patient: patient(
				20922,
				'Biko',
				'Ndlovu',
				subMonths(now, 11),
				PatientDTOSexEnum.M,
			),
			ageMonths: 11,
		},
	];
};
