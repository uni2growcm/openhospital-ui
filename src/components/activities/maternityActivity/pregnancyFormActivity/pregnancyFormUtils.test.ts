import { describe, expect, it } from 'vitest';
import {
	type PregnancyDTO,
	PregnancyDTORiskLevelEnum,
	PregnancyDTOStatusEnum,
} from '../../../../generated';
import {
	checkObstetricHistoryConsistency,
	computeEddFromLmp,
	computeGestationalAge,
	formatDisplayDate,
	getInitialFormValues,
	getPatientInitials,
	mapDtoToFormValues,
	mapFormValuesToDto,
} from './pregnancyFormUtils';

describe('pregnancyFormUtils', () => {
	it('should compute EDD as LMP + 280 days', () => {
		expect(computeEddFromLmp('2026-03-02')).toBe('2026-12-07');
		expect(computeEddFromLmp('')).toBe('');
	});

	it('should compute gestational age and trimester from LMP', () => {
		const ref = new Date('2026-04-20T12:00:00');
		expect(computeGestationalAge('2026-03-02', ref)).toEqual({
			weeks: 7,
			days: 0,
			trimester: 1,
		});

		const ref2 = new Date('2026-07-06T12:00:00');
		expect(computeGestationalAge('2026-03-02', ref2)?.trimester).toBe(2);

		const ref3 = new Date('2026-10-12T12:00:00');
		expect(computeGestationalAge('2026-03-02', ref3)?.trimester).toBe(3);

		expect(computeGestationalAge('')).toBeNull();
	});

	it('should format display dates and patient initials', () => {
		expect(formatDisplayDate('2026-12-07')).toBe('07/12/2026');
		expect(formatDisplayDate('')).toBe('—');
		expect(getPatientInitials('Mbida Christelle')).toBe('MC');
		expect(getPatientInitials('Christelle')).toBe('CH');
		expect(getPatientInitials('')).toBe('?');
	});

	it('should validate obstetric history consistency', () => {
		expect(
			checkObstetricHistoryConsistency({
				gravidity: 3,
				parity: 2,
				miscarriages: 0,
				termDeliveries: 2,
				pretermDeliveries: 0,
			}),
		).toEqual({
			isConsistent: true,
			parityMatches: true,
			gravidityValid: true,
		});

		expect(
			checkObstetricHistoryConsistency({
				gravidity: 1,
				parity: 2,
				miscarriages: 0,
				termDeliveries: 1,
				pretermDeliveries: 0,
			}),
		).toEqual({
			isConsistent: false,
			parityMatches: false,
			gravidityValid: false,
		});
	});

	it('should map between PregnancyDTO and PregnancyFormValues cleanly', () => {
		const dto: PregnancyDTO = {
			id: 3021,
			patientCode: 20455,
			date: '2026-04-20T09:30:00',
			lmp: '2026-03-02T00:00:00',
			eddLmp: '2026-12-07T00:00:00',
			eddScan: '2026-12-05T00:00:00',
			gravidity: 3,
			parity: 2,
			miscarriages: 0,
			termDeliveries: 2,
			pretermDeliveries: 0,
			stillbirths: 0,
			livingChildren: 2,
			deceasedChildren: 0,
			desiredChildren: 4,
			breastfeeding: 'Y',
			lastChildYears: 3,
			lastChildMonths: 2,
			lastChildWeeks: 1,
			lastChildDays: 4,
			riskLevel: PregnancyDTORiskLevelEnum.Medium,
			status: PregnancyDTOStatusEnum.Ongoing,
			lock: 1,
		};

		const formValues = mapDtoToFormValues(dto);
		expect(formValues.lmp).toBe('2026-03-02');
		expect(formValues.eddScan).toBe('2026-12-05');
		expect(formValues.breastfeeding).toBe('Y');
		expect(formValues.lastChildYears).toBe(3);
		expect(formValues.desiredChildren).toBe(4);

		const roundTripped = mapFormValuesToDto(formValues, 20455, 3021, 1);
		expect(roundTripped.id).toBe(3021);
		expect(roundTripped.patientCode).toBe(20455);
		expect(roundTripped.eddLmp).toBe('2026-12-07T00:00:00');
		expect(roundTripped.breastfeeding).toBe('Y');
		expect(roundTripped.riskLevel).toBe(PregnancyDTORiskLevelEnum.Medium);
	});

	it('should provide sensible defaults for a new pregnancy', () => {
		const defaults = getInitialFormValues(new Date('2026-04-20T09:30:00'));
		expect(defaults.registrationDate).toBe('2026-04-20T09:30');
		expect(defaults.gravidity).toBe(1);
		expect(defaults.parity).toBe(0);
		expect(defaults.breastfeeding).toBe('N');
		expect(defaults.riskLevel).toBe(PregnancyDTORiskLevelEnum.Low);
		expect(defaults.status).toBe(PregnancyDTOStatusEnum.Ongoing);
	});
});
