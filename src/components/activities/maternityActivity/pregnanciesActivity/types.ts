export type PregnancyStatus = 'ONGOING' | 'COMPLETED' | 'TERMINATED';

export type PregnancyRiskLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export type PregnancyStatusFilter = 'ALL' | PregnancyStatus;

export type PregnancyRiskFilter = 'ALL' | PregnancyRiskLevel;

export interface PregnancyRecord {
	id: number;
	patientCode: number;
	patientName: string;
	patientAge: number;
	gravidity: number;
	parity: number;
	registrationDate: string; // YYYY-MM-DD
	lmp: string; // YYYY-MM-DD
	edd: string; // YYYY-MM-DD
	gestationalWeeks: number;
	gestationalDays: number;
	riskLevel: PregnancyRiskLevel;
	status: PregnancyStatus;
	outcomeLabel?: string;
	outcomeDate?: string; // YYYY-MM-DD
	nextVisit?: string; // YYYY-MM-DD
	dueIn14Days?: boolean;
	visitThisWeek?: boolean;
}

export interface PregnancyFilters {
	patient: string;
	lmpFrom: string;
	lmpTo: string;
	riskLevel: PregnancyRiskFilter;
	registrationDateFrom: string;
	registrationDateTo: string;
	ageFrom: string;
	ageTo: string;
	status: PregnancyStatusFilter;
}

export interface PregnancyStatusCounts {
	ALL: number;
	ONGOING: number;
	COMPLETED: number;
	TERMINATED: number;
}

export interface PregnancyStats {
	ongoingCount: number;
	highRiskCount: number;
	dueIn14DaysCount: number;
	dueIn14DaysDates: string[];
	visitsThisWeekCount: number;
}
