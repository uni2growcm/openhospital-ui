import { describe, expect, it } from 'vitest';
import {
	type PregnancyDTO,
	PregnancyDTORiskLevelEnum,
	PregnancyDTOStatusEnum,
	type PregnancyStatsDTO,
} from '../../../../generated';
import {
	computeGestationalAgeFromLmp,
	extractIsoDate,
	formatDate,
	formatShortDate,
	getGestationalProgressPercent,
	mapPregnancyDtoToRecord,
	mapPregnancyStatsDto,
} from './pregnancyUtils';

describe('pregnancyUtils', () => {
	it('should extract ISO date from datetime or plain date strings', () => {
		expect(extractIsoDate('2026-03-02T14:30:00')).toBe('2026-03-02');
		expect(extractIsoDate('2026-03-02')).toBe('2026-03-02');
		expect(extractIsoDate(undefined)).toBe('');
	});

	it('should compute gestational age from LMP and reference date', () => {
		const ref = new Date('2026-10-13T12:00:00');
		expect(computeGestationalAgeFromLmp('2026-03-02', ref)).toEqual({
			weeks: 32,
			days: 1,
		});
		expect(computeGestationalAgeFromLmp(undefined, ref)).toEqual({
			weeks: 0,
			days: 0,
		});
	});

	it('should map PregnancyDTO to PregnancyRecord and flag dueIn14Days', () => {
		const ref = new Date('2026-10-13T12:00:00');
		const dto: PregnancyDTO = {
			id: 3019,
			patientCode: 20430,
			patientName: 'Ngo Nyemb Pauline',
			patientAge: 19,
			gravidity: 1,
			parity: 0,
			date: '2026-02-14T08:00:00',
			lmp: '2026-01-10T00:00:00',
			eddLmp: '2026-10-17T00:00:00',
			riskLevel: PregnancyDTORiskLevelEnum.Medium,
			status: PregnancyDTOStatusEnum.Ongoing,
			nextVisitDate: '2026-10-15T09:00:00',
			outcomeDate: '2026-09-24T14:00:00',
		};

		const record = mapPregnancyDtoToRecord(dto, ref);
		expect(record.id).toBe(3019);
		expect(record.patientCode).toBe(20430);
		expect(record.patientName).toBe('Ngo Nyemb Pauline');
		expect(record.lmp).toBe('2026-01-10');
		expect(record.edd).toBe('2026-10-17');
		expect(record.nextVisit).toBe('2026-10-15');
		expect(record.outcomeDate).toBe('2026-09-24');
		expect(record.dueIn14Days).toBe(true);
		expect(record.gestationalWeeks).toBe(39);
		expect(record.gestationalDays).toBe(3);
	});

	it('should map PregnancyStatsDTO to stats and statusCounts', () => {
		const dto: PregnancyStatsDTO = {
			totalCount: 8,
			ongoingCount: 6,
			completedCount: 1,
			terminatedCount: 1,
			highRiskCount: 2,
			dueIn14DaysCount: 2,
			dueIn14DaysDates: ['2026-10-17', '2026-10-21'],
			visitsThisWeekCount: 3,
		};

		const mapped = mapPregnancyStatsDto(dto);
		expect(mapped.stats).toEqual({
			ongoingCount: 6,
			highRiskCount: 2,
			dueIn14DaysCount: 2,
			dueIn14DaysDates: ['17/10', '21/10'],
			visitsThisWeekCount: 3,
		});
		expect(mapped.statusCounts).toEqual({
			ALL: 8,
			ONGOING: 6,
			COMPLETED: 1,
			TERMINATED: 1,
		});
	});

	it('should format dates and gestational progress cleanly', () => {
		expect(formatDate('2026-12-07')).toBe('07/12/2026');
		expect(formatDate(undefined)).toBe('—');
		expect(formatShortDate('2026-10-17')).toBe('17/10');
		expect(getGestationalProgressPercent(20, 0)).toBe(50);
		expect(getGestationalProgressPercent(42, 0)).toBe(100);
	});
});
