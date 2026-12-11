import {
	type PregnancyDTO,
	PregnancyDTORiskLevelEnum,
	PregnancyDTOStatusEnum,
} from '../../../../generated';
import type { PregnancyFormValues } from './types';

const pad = (n: number): string => String(n).padStart(2, '0');

export const getCurrentDateIso = (now: Date = new Date()): string => {
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const getCurrentDateTimeLocal = (now: Date = new Date()): string => {
	return `${getCurrentDateIso(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

export const getInitialFormValues = (
	now: Date = new Date(),
): PregnancyFormValues => ({
	registrationDate: getCurrentDateTimeLocal(now),
	lmp: '',
	eddScan: '',
	riskLevel: PregnancyDTORiskLevelEnum.Low,
	status: PregnancyDTOStatusEnum.Ongoing,
	gravidity: 1,
	parity: 0,
	miscarriages: 0,
	termDeliveries: 0,
	pretermDeliveries: 0,
	stillbirths: 0,
	livingChildren: 0,
	deceasedChildren: 0,
	desiredChildren: 0,
	breastfeeding: 'N',
	lastChildYears: 0,
	lastChildMonths: 0,
	lastChildWeeks: 0,
	lastChildDays: 0,
});

export const extractDatePart = (dateTime?: string): string => {
	if (!dateTime) {
		return '';
	}
	return dateTime.includes('T') ? dateTime.split('T')[0] : dateTime.slice(0, 10);
};

export const extractDateTimeLocal = (dateTime?: string): string => {
	if (!dateTime) {
		return getCurrentDateTimeLocal();
	}
	if (dateTime.includes('T')) {
		return dateTime.slice(0, 16);
	}
	return `${dateTime.slice(0, 10)}T00:00`;
};

export const computeEddFromLmp = (lmpDate?: string): string => {
	const iso = extractDatePart(lmpDate);
	if (!iso) {
		return '';
	}
	const parts = iso.split('-').map(Number);
	if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
		return '';
	}
	const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
	date.setUTCDate(date.getUTCDate() + 280);
	return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

export const computeGestationalAge = (
	lmpDate?: string,
	referenceDate: Date = new Date(),
): { weeks: number; days: number; trimester: 1 | 2 | 3 } | null => {
	const iso = extractDatePart(lmpDate);
	if (!iso) {
		return null;
	}
	const lmp = new Date(`${iso}T00:00:00`);
	if (Number.isNaN(lmp.getTime())) {
		return null;
	}
	const diffMs = referenceDate.getTime() - lmp.getTime();
	const totalDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
	const weeks = Math.floor(totalDays / 7);
	const days = totalDays % 7;
	const trimester: 1 | 2 | 3 = weeks < 13 ? 1 : weeks < 28 ? 2 : 3;
	return { weeks, days, trimester };
};

export const formatDisplayDate = (isoDate?: string): string => {
	const iso = extractDatePart(isoDate);
	if (!iso) {
		return '—';
	}
	const parts = iso.split('-');
	if (parts.length !== 3) {
		return iso;
	}
	return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

export const getPatientInitials = (name?: string): string => {
	if (!name?.trim()) {
		return '?';
	}
	const parts = name.trim().split(/\s+/);
	if (parts.length === 1) {
		return parts[0].slice(0, 2).toUpperCase();
	}
	return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const checkObstetricHistoryConsistency = (
	values: Pick<
		PregnancyFormValues,
		'gravidity' | 'parity' | 'miscarriages' | 'termDeliveries' | 'pretermDeliveries'
	>,
): { isConsistent: boolean; parityMatches: boolean; gravidityValid: boolean } => {
	const parityMatches =
		values.termDeliveries + values.pretermDeliveries === values.parity;
	const gravidityValid =
		values.gravidity >= values.parity + values.miscarriages;
	return {
		isConsistent: parityMatches && gravidityValid,
		parityMatches,
		gravidityValid,
	};
};

export const mapDtoToFormValues = (dto: PregnancyDTO): PregnancyFormValues => ({
	registrationDate: extractDateTimeLocal(dto.date),
	lmp: extractDatePart(dto.lmp),
	eddScan: extractDatePart(dto.eddScan),
	riskLevel: dto.riskLevel ?? PregnancyDTORiskLevelEnum.Low,
	status: dto.status ?? PregnancyDTOStatusEnum.Ongoing,
	gravidity: dto.gravidity ?? 0,
	parity: dto.parity ?? 0,
	miscarriages: dto.miscarriages ?? 0,
	termDeliveries: dto.termDeliveries ?? 0,
	pretermDeliveries: dto.pretermDeliveries ?? 0,
	stillbirths: dto.stillbirths ?? 0,
	livingChildren: dto.livingChildren ?? 0,
	deceasedChildren: dto.deceasedChildren ?? 0,
	desiredChildren: dto.desiredChildren ?? 0,
	breastfeeding: dto.breastfeeding === 'Y' ? 'Y' : 'N',
	lastChildYears: dto.lastChildYears ?? 0,
	lastChildMonths: dto.lastChildMonths ?? 0,
	lastChildWeeks: dto.lastChildWeeks ?? 0,
	lastChildDays: dto.lastChildDays ?? 0,
});

export const mapFormValuesToDto = (
	values: PregnancyFormValues,
	patientCode: number,
	id?: number,
	lock?: number,
): PregnancyDTO => {
	const eddLmpIso = computeEddFromLmp(values.lmp);
	return {
		id,
		lock,
		patientCode,
		date: values.registrationDate
			? `${values.registrationDate}:00`
			: `${getCurrentDateTimeLocal()}:00`,
		lmp: values.lmp ? `${values.lmp}T00:00:00` : undefined,
		eddLmp: eddLmpIso ? `${eddLmpIso}T00:00:00` : undefined,
		eddScan: values.eddScan ? `${values.eddScan}T00:00:00` : undefined,
		gravidity: values.gravidity,
		parity: values.parity,
		miscarriages: values.miscarriages,
		termDeliveries: values.termDeliveries,
		pretermDeliveries: values.pretermDeliveries,
		stillbirths: values.stillbirths,
		livingChildren: values.livingChildren,
		deceasedChildren: values.deceasedChildren,
		desiredChildren: values.desiredChildren,
		breastfeeding: values.breastfeeding,
		lastChildYears: values.lastChildYears,
		lastChildMonths: values.lastChildMonths,
		lastChildWeeks: values.lastChildWeeks,
		lastChildDays: values.lastChildDays,
		riskLevel: values.riskLevel,
		status: values.status,
	};
};
