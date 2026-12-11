import type { PregnancyDTO, PregnancyStatsDTO } from '../../../../generated';
import type {
	PregnancyRecord,
	PregnancyRiskLevel,
	PregnancyStats,
	PregnancyStatus,
	PregnancyStatusCounts,
} from './types';

export const extractIsoDate = (dateTime?: string): string => {
	if (!dateTime) {
		return '';
	}
	return dateTime.includes('T') ? dateTime.split('T')[0] : dateTime;
};

export const computeGestationalAgeFromLmp = (
	lmpIso?: string,
	referenceDate: Date = new Date(),
): { weeks: number; days: number } => {
	if (!lmpIso) {
		return { weeks: 0, days: 0 };
	}
	const lmpDate = new Date(`${extractIsoDate(lmpIso)}T00:00:00`);
	if (Number.isNaN(lmpDate.getTime())) {
		return { weeks: 0, days: 0 };
	}
	const diffMs = referenceDate.getTime() - lmpDate.getTime();
	const totalDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
	return {
		weeks: Math.floor(totalDays / 7),
		days: totalDays % 7,
	};
};

export const mapPregnancyDtoToRecord = (
	dto: PregnancyDTO,
	referenceDate: Date = new Date(),
): PregnancyRecord => {
	const lmp = extractIsoDate(dto.lmp);
	const edd = extractIsoDate(dto.eddScan ?? dto.eddLmp);
	const registrationDate = extractIsoDate(dto.date);
	const { weeks, days } = computeGestationalAgeFromLmp(lmp, referenceDate);

	let dueIn14Days = false;
	if (edd && dto.status === 'ONGOING') {
		const eddDate = new Date(`${edd}T00:00:00`);
		if (!Number.isNaN(eddDate.getTime())) {
			const diffDays = Math.floor(
				(eddDate.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24),
			);
			dueIn14Days = diffDays >= 0 && diffDays <= 14;
		}
	}

	return {
		id: dto.id ?? 0,
		patientCode: dto.patientCode ?? 0,
		patientName: dto.patientName ?? '',
		patientAge: dto.patientAge ?? 0,
		gravidity: dto.gravidity ?? 0,
		parity: dto.parity ?? 0,
		registrationDate,
		lmp,
		edd,
		gestationalWeeks: weeks,
		gestationalDays: days,
		riskLevel: (dto.riskLevel ?? 'LOW') as PregnancyRiskLevel,
		status: (dto.status ?? 'ONGOING') as PregnancyStatus,
		nextVisit: dto.nextVisitDate ? extractIsoDate(dto.nextVisitDate) : undefined,
		outcomeDate: dto.outcomeDate ? extractIsoDate(dto.outcomeDate) : undefined,
		dueIn14Days,
	};
};

export const mapPregnancyStatsDto = (
	dto?: PregnancyStatsDTO,
): { stats: PregnancyStats; statusCounts: PregnancyStatusCounts } => {
	const dueDates = (dto?.dueIn14DaysDates ?? []).map((d) =>
		formatShortDate(extractIsoDate(d)),
	);
	return {
		stats: {
			ongoingCount: dto?.ongoingCount ?? 0,
			highRiskCount: dto?.highRiskCount ?? 0,
			dueIn14DaysCount: dto?.dueIn14DaysCount ?? 0,
			dueIn14DaysDates: dueDates,
			visitsThisWeekCount: dto?.visitsThisWeekCount ?? 0,
		},
		statusCounts: {
			ALL: dto?.totalCount ?? 0,
			ONGOING: dto?.ongoingCount ?? 0,
			COMPLETED: dto?.completedCount ?? 0,
			TERMINATED: dto?.terminatedCount ?? 0,
		},
	};
};

export const formatDate = (isoDate?: string): string => {
	if (!isoDate) {
		return '—';
	}
	const parts = isoDate.split('-');
	if (parts.length !== 3) {
		return isoDate;
	}
	const [year, month, day] = parts;
	return `${day}/${month}/${year}`;
};

export const formatShortDate = (isoDate: string): string => {
	const parts = isoDate.split('-');
	if (parts.length !== 3) {
		return isoDate;
	}
	const [, month, day] = parts;
	return `${day}/${month}`;
};

export const getGestationalProgressPercent = (
	weeks: number,
	days: number,
): number => {
	const totalDays = weeks * 7 + days;
	const maxDays = 40 * 7;
	return Math.min(100, Math.max(0, Math.round((totalDays / maxDays) * 100)));
};
