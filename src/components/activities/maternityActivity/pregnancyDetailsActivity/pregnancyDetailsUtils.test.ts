import { describe, expect, it } from 'vitest';
import type { PregnancyVisitDTO } from '../../../../generated';
import {
	buildBloodPressureSeries,
	buildFundalHeightSeries,
	filterVisitsByPhase,
	formatLastChildAge,
	getDaysToEdd,
	getLastVisitAlert,
	getTrimester,
	isHighBloodPressure,
	isPositiveFinding,
	parseGestationalAge,
} from './pregnancyDetailsUtils';

const sampleVisits: PregnancyVisitDTO[] = [
	{
		id: 1,
		visitDate: '2026-04-20T09:00:00',
		visitTypeCode: 'ANC1',
		visitTypeDescription: 'ANC 1',
		gestationalAge: '7+0',
		systolicBP: 110,
		diastolicBP: 70,
		edemaPresence: 'None',
		urineProtein: 'Neg',
		urineGlucose: 'Neg',
		postnatal: false,
	},
	{
		id: 2,
		visitDate: '2026-08-10T10:00:00',
		visitTypeCode: 'ANC3',
		visitTypeDescription: 'ANC 3',
		gestationalAge: '23+0',
		systolicBP: 118,
		diastolicBP: 76,
		fundalHeight: 23,
		edemaPresence: 'None',
		urineProtein: 'Neg',
		urineGlucose: 'Neg',
		postnatal: false,
	},
	{
		id: 3,
		visitDate: '2026-10-13T11:00:00',
		visitTypeCode: 'ANC4',
		visitTypeDescription: 'ANC 4',
		gestationalAge: '32+1',
		systolicBP: 142,
		diastolicBP: 92,
		fundalHeight: 31,
		edemaPresence: 'Mild',
		urineProtein: '+',
		urineGlucose: 'Neg',
		postnatal: false,
	},
	{
		id: 4,
		visitDate: '2026-12-20T09:00:00',
		visitTypeCode: 'PNC1',
		visitTypeDescription: 'PNC 1',
		systolicBP: 118,
		diastolicBP: 74,
		postnatal: true,
	},
];

describe('pregnancyDetailsUtils', () => {
	it('parses gestational age from string and falls back to LMP calculation', () => {
		expect(parseGestationalAge('32+1')).toEqual({ weeks: 32, days: 1 });
		expect(
			parseGestationalAge(undefined, '2026-03-02', '2026-04-20T09:00:00'),
		).toEqual({ weeks: 7, days: 0 });
	});

	it('computes trimester accurately', () => {
		expect(getTrimester(7)).toBe(1);
		expect(getTrimester(14)).toBe(2);
		expect(getTrimester(28)).toBe(3);
	});

	it('computes days to EDD', () => {
		const ref = new Date(2026, 9, 13);
		expect(getDaysToEdd('2026-12-07T00:00:00', ref)).toBe(55);
	});

	it('detects high blood pressure and positive clinical findings', () => {
		expect(isHighBloodPressure(142, 92)).toBe(true);
		expect(isHighBloodPressure(140, 80)).toBe(true);
		expect(isHighBloodPressure(120, 90)).toBe(true);
		expect(isHighBloodPressure(118, 76)).toBe(false);

		expect(isPositiveFinding('+')).toBe(true);
		expect(isPositiveFinding('Mild')).toBe(true);
		expect(isPositiveFinding('Neg')).toBe(false);
		expect(isPositiveFinding('None')).toBe(false);
		expect(isPositiveFinding(undefined)).toBe(false);
	});

	it('builds clinical alert from latest prenatal visit with abnormal findings', () => {
		const alert = getLastVisitAlert(sampleVisits.slice(0, 3));
		expect(alert).toEqual({
			visitDateShort: '13/10',
			hasHighBp: true,
			systolicBP: 142,
			diastolicBP: 92,
			urineProtein: '+',
			edemaPresence: 'Mild',
		});

		expect(getLastVisitAlert(sampleVisits.slice(0, 2))).toBeNull();
	});

	it('filters visits by ALL, PRENATAL, and POSTNATAL', () => {
		expect(filterVisitsByPhase(sampleVisits, 'ALL')).toHaveLength(4);
		expect(filterVisitsByPhase(sampleVisits, 'PRENATAL')).toHaveLength(3);
		expect(filterVisitsByPhase(sampleVisits, 'POSTNATAL')).toHaveLength(1);
	});

	it('builds blood pressure series excluding postnatal visits', () => {
		const series = buildBloodPressureSeries(sampleVisits, '2026-03-02');
		expect(series).toHaveLength(3);
		expect(series[2]).toEqual({
			label: '32 w',
			weeks: 32,
			systolic: 142,
			diastolic: 92,
			isHigh: true,
		});
	});

	it('builds fundal height series with expected band and 40w projection', () => {
		const series = buildFundalHeightSeries(sampleVisits, '2026-03-02');
		expect(series).toHaveLength(3);
		expect(series[0]).toEqual({
			label: '23 w',
			weeks: 23,
			measured: 23,
			expectedMin: 21,
			expectedMax: 25,
		});
		expect(series[2]).toEqual({
			label: '40 w',
			weeks: 40,
			measured: null,
			expectedMin: 38,
			expectedMax: 42,
		});
	});

	it('formats last child age cleanly', () => {
		expect(formatLastChildAge(3, 2, 0, 0)).toBe('3 y 2 m');
		expect(formatLastChildAge(0, 0, 0, 0)).toBe('—');
	});
});
