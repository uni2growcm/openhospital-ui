import type { PregnancyVisitDTO } from '../../../../generated';
import {
	computeGestationalAgeFromLmp,
	extractIsoDate,
} from '../pregnanciesActivity/pregnancyUtils';
import { isHighBloodPressure, isPositiveFinding } from '../pregnancyDetailsActivity/pregnancyDetailsUtils';

export type VisitMode = 'PRENATAL' | 'POSTNATAL';

export interface PregnancyVisitFormValues {
	visitDate: string; // YYYY-MM-DDTHH:mm
	visitTypeCode: string;
	maternalWeight: string;
	systolicBP: string;
	diastolicBP: string;
	temperature: string;
	edemaPresence: string;
	conjunctivaStatus: string;
	lowerLimbs: string;
	breasts: string;
	fundalHeight: string;
	abdominalCircumference: string;
	fetalHeartRate: string;
	cephalicEngagement: string;
	fetalPresentation: string;
	urineProtein: string;
	urineGlucose: string;
	vaginalExam: string;
	nextAppointmentDate: string; // YYYY-MM-DD
	clinicalNotes: string;
}

export const EDEMA_OPTIONS = ['None', 'Mild', 'Moderate', 'Severe'] as const;
export const CONJUNCTIVA_OPTIONS = ['Normal', 'Pale', 'Jaundiced'] as const;
export const PRESENTATION_OPTIONS = [
	'Cephalic',
	'Breech',
	'Transverse',
	'Other',
] as const;
export const ENGAGEMENT_OPTIONS = ['Not engaged', 'Engaged', 'High'] as const;
export const DIPSTICK_OPTIONS = ['-', '+', '++', '+++'] as const;

export const toDateTimeLocalString = (date: Date): string => {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const toDateInputString = (date: Date): string => {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const addDaysToDateInput = (
	baseDateTime: string,
	days: number,
): string => {
	const iso = extractIsoDate(baseDateTime);
	const base = iso ? new Date(`${iso}T00:00:00`) : new Date();
	if (Number.isNaN(base.getTime())) {
		return '';
	}
	base.setDate(base.getDate() + days);
	return toDateInputString(base);
};

export const buildInitialVisitFormValues = (
	existing?: PregnancyVisitDTO | null,
	defaultTypologyCode = '',
): PregnancyVisitFormValues => {
	if (existing) {
		const normalizedDate = existing.visitDate
			? existing.visitDate.slice(0, 16)
			: toDateTimeLocalString(new Date());
		return {
			visitDate: normalizedDate,
			visitTypeCode: existing.visitTypeCode ?? defaultTypologyCode,
			maternalWeight:
				existing.maternalWeight != null ? String(existing.maternalWeight) : '',
			systolicBP: existing.systolicBP != null ? String(existing.systolicBP) : '',
			diastolicBP:
				existing.diastolicBP != null ? String(existing.diastolicBP) : '',
			temperature:
				existing.temperature != null ? String(existing.temperature) : '',
			edemaPresence: existing.edemaPresence ?? '',
			conjunctivaStatus: existing.conjunctivaStatus ?? '',
			lowerLimbs: existing.lowerLimbs ?? '',
			breasts: existing.breasts ?? '',
			fundalHeight:
				existing.fundalHeight != null ? String(existing.fundalHeight) : '',
			abdominalCircumference:
				existing.abdominalCircumference != null
					? String(existing.abdominalCircumference)
					: '',
			fetalHeartRate:
				existing.fetalHeartRate != null ? String(existing.fetalHeartRate) : '',
			cephalicEngagement: existing.cephalicEngagement ?? '',
			fetalPresentation: existing.fetalPresentation ?? '',
			urineProtein: normalizeDipstickForForm(existing.urineProtein),
			urineGlucose: normalizeDipstickForForm(existing.urineGlucose),
			vaginalExam: existing.vaginalExam ?? '',
			nextAppointmentDate: extractIsoDate(existing.nextAppointmentDate),
			clinicalNotes: existing.clinicalNotes ?? '',
		};
	}

	const now = new Date();
	const nowStr = toDateTimeLocalString(now);
	return {
		visitDate: nowStr,
		visitTypeCode: defaultTypologyCode,
		maternalWeight: '',
		systolicBP: '',
		diastolicBP: '',
		temperature: '',
		edemaPresence: 'None',
		conjunctivaStatus: 'Normal',
		lowerLimbs: '',
		breasts: '',
		fundalHeight: '',
		abdominalCircumference: '',
		fetalHeartRate: '',
		cephalicEngagement: '',
		fetalPresentation: '',
		urineProtein: '-',
		urineGlucose: '-',
		vaginalExam: '',
		nextAppointmentDate: addDaysToDateInput(nowStr, 14),
		clinicalNotes: '',
	};
};

const normalizeDipstickForForm = (value?: string | null): string => {
	if (!value) return '';
	const trimmed = value.trim();
	if (trimmed.toLowerCase() === 'neg' || trimmed.toLowerCase() === 'negative') {
		return '-';
	}
	return trimmed;
};

const parseOptionalNumber = (value: string): number | undefined => {
	const trimmed = value.trim();
	if (!trimmed) return undefined;
	const num = Number(trimmed);
	return Number.isNaN(num) ? undefined : num;
};

const parseOptionalInt = (value: string): number | undefined => {
	const num = parseOptionalNumber(value);
	return num !== undefined ? Math.round(num) : undefined;
};

export const buildVisitPayload = (
	values: PregnancyVisitFormValues,
	mode: VisitMode,
	pregnancyId: number,
	existingId?: number,
	lock?: number,
): PregnancyVisitDTO => {
	const visitDateIso =
		values.visitDate.length === 16
			? `${values.visitDate}:00`
			: values.visitDate;

	const isPostnatal = mode === 'POSTNATAL';

	return {
		id: existingId,
		pregnancyId,
		visitDate: visitDateIso,
		visitTypeCode: values.visitTypeCode,
		maternalWeight: parseOptionalNumber(values.maternalWeight),
		systolicBP: parseOptionalInt(values.systolicBP),
		diastolicBP: parseOptionalInt(values.diastolicBP),
		temperature: parseOptionalNumber(values.temperature),
		edemaPresence: values.edemaPresence || undefined,
		conjunctivaStatus: values.conjunctivaStatus || undefined,
		lowerLimbs: values.lowerLimbs.trim() || undefined,
		breasts: values.breasts.trim() || undefined,
		fundalHeight: isPostnatal
			? undefined
			: parseOptionalNumber(values.fundalHeight),
		abdominalCircumference: isPostnatal
			? undefined
			: parseOptionalNumber(values.abdominalCircumference),
		fetalHeartRate: isPostnatal
			? undefined
			: parseOptionalInt(values.fetalHeartRate),
		cephalicEngagement: isPostnatal
			? undefined
			: values.cephalicEngagement || undefined,
		fetalPresentation: isPostnatal
			? undefined
			: values.fetalPresentation || undefined,
		urineProtein: values.urineProtein || undefined,
		urineGlucose: values.urineGlucose || undefined,
		vaginalExam: values.vaginalExam.trim() || undefined,
		nextAppointmentDate: values.nextAppointmentDate || undefined,
		clinicalNotes: values.clinicalNotes.trim() || undefined,
		postnatal: isPostnatal,
		lock,
	};
};

export const computeVisitGestationalAge = (
	lmpIso?: string,
	visitDateTime?: string,
): { weeks: number; days: number } | null => {
	if (!lmpIso || !visitDateTime) return null;
	const visitDate = new Date(`${extractIsoDate(visitDateTime)}T00:00:00`);
	if (Number.isNaN(visitDate.getTime())) return null;
	return computeGestationalAgeFromLmp(lmpIso, visitDate);
};

export const computeDaysSinceDelivery = (
	deliveryDateTime?: string,
	visitDateTime?: string,
): number | null => {
	if (!deliveryDateTime || !visitDateTime) return null;
	const deliveryDate = new Date(`${extractIsoDate(deliveryDateTime)}T00:00:00`);
	const visitDate = new Date(`${extractIsoDate(visitDateTime)}T00:00:00`);
	if (Number.isNaN(deliveryDate.getTime()) || Number.isNaN(visitDate.getTime())) {
		return null;
	}
	return Math.max(
		0,
		Math.round(
			(visitDate.getTime() - deliveryDate.getTime()) / (1000 * 60 * 60 * 24),
		),
	);
};

export const hasFormHypertension = (
	systolic: string,
	diastolic: string,
): boolean => {
	return isHighBloodPressure(
		parseOptionalInt(systolic),
		parseOptionalInt(diastolic),
	);
};

export const isFormDipstickPositive = (value: string): boolean => {
	return isPositiveFinding(value);
};
