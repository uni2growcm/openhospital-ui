import { describe, expect, it } from 'vitest';
import {
	addDaysToDateInput,
	buildInitialVisitFormValues,
	buildVisitPayload,
	computeDaysSinceDelivery,
	computeVisitGestationalAge,
	hasFormHypertension,
} from './pregnancyVisitFormUtils';

describe('pregnancyVisitFormUtils', () => {
	it('builds initial values with +14 days next appointment in create mode', () => {
		const vals = buildInitialVisitFormValues(undefined, 'ANC1');
		expect(vals.visitTypeCode).toBe('ANC1');
		expect(vals.nextAppointmentDate).toBe(
			addDaysToDateInput(vals.visitDate, 14),
		);
	});

	it('populates existing values cleanly in edit mode', () => {
		const vals = buildInitialVisitFormValues({
			id: 104,
			visitDate: '2026-10-13T10:15:00',
			visitTypeCode: 'ANC4',
			maternalWeight: 70.5,
			systolicBP: 142,
			diastolicBP: 92,
			urineProtein: '+',
			urineGlucose: 'Neg',
			nextAppointmentDate: '2026-10-27',
			clinicalNotes: 'Monitor BP',
		});
		expect(vals.visitDate).toBe('2026-10-13T10:15');
		expect(vals.systolicBP).toBe('142');
		expect(vals.urineGlucose).toBe('-');
		expect(vals.nextAppointmentDate).toBe('2026-10-27');
	});

	it('builds prenatal payload with fetal measurements and postnatal payload without them', () => {
		const vals = buildInitialVisitFormValues(undefined, 'ANC4');
		vals.visitDate = '2026-10-13T10:15';
		vals.fundalHeight = '31';
		vals.fetalHeartRate = '142';
		vals.fetalPresentation = 'Cephalic';
		vals.systolicBP = '142';
		vals.diastolicBP = '92';

		const prenatal = buildVisitPayload(vals, 'PRENATAL', 3021);
		expect(prenatal.fundalHeight).toBe(31);
		expect(prenatal.fetalHeartRate).toBe(142);
		expect(prenatal.fetalPresentation).toBe('Cephalic');
		expect(prenatal.postnatal).toBe(false);

		const postnatal = buildVisitPayload(vals, 'POSTNATAL', 3021);
		expect(postnatal.fundalHeight).toBeUndefined();
		expect(postnatal.fetalHeartRate).toBeUndefined();
		expect(postnatal.fetalPresentation).toBeUndefined();
		expect(postnatal.postnatal).toBe(true);
	});

	it('computes gestational age, days since delivery, and hypertension flag', () => {
		expect(
			computeVisitGestationalAge('2026-03-02T00:00:00', '2026-10-13T10:15'),
		).toEqual({ weeks: 32, days: 1 });
		expect(
			computeDaysSinceDelivery('2026-10-07T08:00:00', '2026-10-13T10:15'),
		).toBe(6);
		expect(hasFormHypertension('142', '92')).toBe(true);
		expect(hasFormHypertension('120', '78')).toBe(false);
	});
});
