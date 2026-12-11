import type { PregnancyVisitDTO } from '../../../../generated';
import {
	computeGestationalAgeFromLmp,
	extractIsoDate,
	formatShortDate,
} from '../pregnanciesActivity/pregnancyUtils';
import type {
	BloodPressurePoint,
	ClinicalAlertInfo,
	FundalHeightPoint,
	VisitPhaseFilter,
} from './types';

export const SYSTOLIC_BP_LIMIT = 140;
export const DIASTOLIC_BP_LIMIT = 90;

export const parseGestationalAge = (
	gestationalAge?: string,
	lmpIso?: string,
	visitDateIso?: string,
): { weeks: number; days: number } => {
	if (gestationalAge) {
		const match = gestationalAge.trim().match(/^(\d+)\s*[+w]\s*(\d+)/i);
		if (match) {
			return {
				weeks: Number(match[1]),
				days: Number(match[2]),
			};
		}
	}
	if (lmpIso && visitDateIso) {
		const visitDate = new Date(`${extractIsoDate(visitDateIso)}T00:00:00`);
		if (!Number.isNaN(visitDate.getTime())) {
			return computeGestationalAgeFromLmp(lmpIso, visitDate);
		}
	}
	return { weeks: 0, days: 0 };
};

export const getTrimester = (weeks: number): 1 | 2 | 3 => {
	if (weeks < 14) {
		return 1;
	}
	if (weeks < 28) {
		return 2;
	}
	return 3;
};

export const getDaysToEdd = (
	eddIso?: string,
	referenceDate: Date = new Date(),
): number | null => {
	const iso = extractIsoDate(eddIso);
	if (!iso) {
		return null;
	}
	const eddDate = new Date(`${iso}T00:00:00`);
	if (Number.isNaN(eddDate.getTime())) {
		return null;
	}
	const refDay = new Date(
		referenceDate.getFullYear(),
		referenceDate.getMonth(),
		referenceDate.getDate(),
	);
	return Math.round(
		(eddDate.getTime() - refDay.getTime()) / (1000 * 60 * 60 * 24),
	);
};

export const isHighBloodPressure = (
	systolic?: number | null,
	diastolic?: number | null,
): boolean => {
	return (
		(systolic != null && systolic >= SYSTOLIC_BP_LIMIT) ||
		(diastolic != null && diastolic >= DIASTOLIC_BP_LIMIT)
	);
};

export const isPositiveFinding = (value?: string): boolean => {
	if (!value) {
		return false;
	}
	const normalized = value.trim().toLowerCase();
	if (!normalized) {
		return false;
	}
	return ![
		'neg',
		'negative',
		'nég',
		'négatif',
		'none',
		'aucun',
		'aucune',
		'no',
		'non',
		'normal',
		'absent',
		'absente',
		'-',
		'0',
	].includes(normalized);
};

export const isPostnatalVisit = (visit: PregnancyVisitDTO): boolean => {
	if (visit.postnatal === true) {
		return true;
	}
	const typeText = `${visit.visitTypeCode ?? ''} ${visit.visitTypeDescription ?? ''}`.toLowerCase();
	return (
		typeText.includes('postnatal') ||
		typeText.includes('post-natal') ||
		typeText.includes('pnc') ||
		typeText.includes('cpn post')
	);
};

export const filterVisitsByPhase = (
	visits: PregnancyVisitDTO[],
	filter: VisitPhaseFilter,
): PregnancyVisitDTO[] => {
	if (filter === 'ALL') {
		return visits;
	}
	return visits.filter((visit) => {
		const postnatal = isPostnatalVisit(visit);
		return filter === 'POSTNATAL' ? postnatal : !postnatal;
	});
};

export const sortVisitsChronologically = (
	visits: PregnancyVisitDTO[],
): PregnancyVisitDTO[] => {
	return [...visits].sort((a, b) => {
		const timeA = a.visitDate ? new Date(a.visitDate).getTime() : 0;
		const timeB = b.visitDate ? new Date(b.visitDate).getTime() : 0;
		return timeA - timeB;
	});
};

export const getLastVisitAlert = (
	visits: PregnancyVisitDTO[],
): ClinicalAlertInfo | null => {
	const sorted = sortVisitsChronologically(visits);
	const latest = sorted[sorted.length - 1];
	if (!latest) {
		return null;
	}
	const hasHighBp = isHighBloodPressure(latest.systolicBP, latest.diastolicBP);
	const hasProteinuria = isPositiveFinding(latest.urineProtein);
	const hasEdema = isPositiveFinding(latest.edemaPresence);

	if (!hasHighBp && !hasProteinuria && !hasEdema) {
		return null;
	}

	return {
		visitDateShort: latest.visitDate
			? formatShortDate(extractIsoDate(latest.visitDate))
			: '',
		hasHighBp,
		systolicBP: latest.systolicBP,
		diastolicBP: latest.diastolicBP,
		urineProtein: hasProteinuria ? latest.urineProtein : undefined,
		edemaPresence: hasEdema ? latest.edemaPresence : undefined,
	};
};

export const buildBloodPressureSeries = (
	visits: PregnancyVisitDTO[],
	lmpIso?: string,
	weekSuffix = 'w',
): BloodPressurePoint[] => {
	return sortVisitsChronologically(visits)
		.filter(
			(v) =>
				!isPostnatalVisit(v) &&
				v.systolicBP != null &&
				v.diastolicBP != null,
		)
		.map((v) => {
			const { weeks } = parseGestationalAge(
				v.gestationalAge,
				lmpIso,
				v.visitDate,
			);
			const systolic = v.systolicBP as number;
			const diastolic = v.diastolicBP as number;
			return {
				label: `${weeks} ${weekSuffix}`,
				weeks,
				systolic,
				diastolic,
				isHigh: isHighBloodPressure(systolic, diastolic),
			};
		});
};

export const buildFundalHeightSeries = (
	visits: PregnancyVisitDTO[],
	lmpIso?: string,
	weekSuffix = 'w',
): FundalHeightPoint[] => {
	const measuredPoints: FundalHeightPoint[] = sortVisitsChronologically(visits)
		.filter((v) => !isPostnatalVisit(v) && v.fundalHeight !== undefined && v.fundalHeight !== null)
		.map((v) => {
			const { weeks } = parseGestationalAge(
				v.gestationalAge,
				lmpIso,
				v.visitDate,
			);
			return {
				label: `${weeks} ${weekSuffix}`,
				weeks,
				measured: v.fundalHeight as number,
				expectedMin: Math.max(0, weeks - 2),
				expectedMax: weeks + 2,
			};
		});

	if (measuredPoints.length > 0) {
		const lastWeek = measuredPoints[measuredPoints.length - 1].weeks;
		if (lastWeek < 40) {
			measuredPoints.push({
				label: `40 ${weekSuffix}`,
				weeks: 40,
				measured: null,
				expectedMin: 38,
				expectedMax: 42,
			});
		}
	}

	return measuredPoints;
};

export const formatLastChildAge = (
	years?: number,
	months?: number,
	weeks?: number,
	days?: number,
	units: { y: string; m: string; w: string; d: string } = {
		y: 'y',
		m: 'm',
		w: 'w',
		d: 'd',
	},
): string => {
	const parts: string[] = [];
	if (years && years > 0) parts.push(`${years} ${units.y}`);
	if (months && months > 0) parts.push(`${months} ${units.m}`);
	if (weeks && weeks > 0) parts.push(`${weeks} ${units.w}`);
	if (days && days > 0) parts.push(`${days} ${units.d}`);
	return parts.length > 0 ? parts.join(' ') : '—';
};
