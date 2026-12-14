import type {
	PregnancyDTORiskLevelEnum,
	PregnancyDTOStatusEnum,
} from '../../../../generated';

export interface SelectedPatientInfo {
	code: number;
	name: string;
	age?: number;
	sex?: string;
}

export interface PregnancyFormValues {
	registrationDate: string; // YYYY-MM-DDTHH:mm
	lmp: string; // YYYY-MM-DD
	eddScan: string; // YYYY-MM-DD
	riskLevel: PregnancyDTORiskLevelEnum;
	status: PregnancyDTOStatusEnum;
	gravidity: number;
	parity: number;
	miscarriages: number;
	termDeliveries: number;
	pretermDeliveries: number;
	stillbirths: number;
	livingChildren: number;
	deceasedChildren: number;
	desiredChildren: number;
	breastfeeding: 'Y' | 'N';
	lastChildYears: number;
	lastChildMonths: number;
	lastChildWeeks: number;
	lastChildDays: number;
}
