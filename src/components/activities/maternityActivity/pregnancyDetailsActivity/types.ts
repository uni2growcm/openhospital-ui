export type VisitPhaseFilter = 'ALL' | 'PRENATAL' | 'POSTNATAL';

export interface BloodPressurePoint {
	label: string;
	weeks: number;
	systolic: number;
	diastolic: number;
	isHigh: boolean;
}

export interface FundalHeightPoint {
	label: string;
	weeks: number;
	measured: number | null;
	expectedMin: number;
	expectedMax: number;
}

export interface ClinicalAlertInfo {
	visitDateShort: string;
	hasHighBp: boolean;
	systolicBP?: number;
	diastolicBP?: number;
	urineProtein?: string;
	edemaPresence?: string;
}
