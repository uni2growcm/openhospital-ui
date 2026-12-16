import type {
	NewbornDTOCryTimeEnum,
	NewbornDTOHivStatusEnum,
	NewbornDTONeonatalStatusEnum,
	PregnancyDeliveryDTODeliveryModeEnum,
	PregnancyDeliveryDTOPerinealIntegrityEnum,
} from '../../../../generated';

export interface NewbornFormValues {
	id?: number;
	babyPatientCode?: number;
	firstName: string;
	secondName: string;
	babySex: 'F' | 'M';
	birthDate: string;
	birthWeight: string;
	birthLength: string;
	headCircumference: string;
	birthOrder: string;
	apgarScore1Min: string;
	apgarScore5Min: string;
	cryTime: NewbornDTOCryTimeEnum;
	resuscitationRequired: boolean;
	neonatalStatus: NewbornDTONeonatalStatusEnum;
	hivStatus: NewbornDTOHivStatusEnum;
	complication: string;
	congenitalAnomalies: string;
}

export interface DeliveryFormValues {
	deliveryTypeCode: string;
	laborOnsetDateTime: string;
	ruptureMembranesDateTime: string;
	deliveryDate: string;
	deliveryMode: PregnancyDeliveryDTODeliveryModeEnum;
	indication: string;
	anesthesiaUsed: string;
	perinealIntegrity: PregnancyDeliveryDTOPerinealIntegrityEnum | '';
	estimatedBloodLoss: string;
	attendingClinicianId: string;
	placentaComplete: boolean;
	placentaWeight: string;
	motherAlive: boolean;
	fatherName: string;
	fatherAge: string;
	fatherAlive: boolean;
	fatherBirthplace: string;
	fatherProfession: string;
	fatherPhone: string;
	fatherAddress: string;
	feedingMode: string;
	lochia: string;
	note: string;
	newborns: NewbornFormValues[];
}

export interface NewbornFormErrors {
	firstName?: string;
	secondName?: string;
	babySex?: string;
	birthDate?: string;
	birthWeight?: string;
	birthOrder?: string;
	apgarScore1Min?: string;
	apgarScore5Min?: string;
}

export interface DeliveryFormErrors {
	deliveryTypeCode?: string;
	deliveryDate?: string;
	laborOnsetDateTime?: string;
	ruptureMembranesDateTime?: string;
	estimatedBloodLoss?: string;
	placentaWeight?: string;
	fatherAge?: string;
	fatherPhone?: string;
	newborns?: Record<number, NewbornFormErrors>;
}

export interface DurationInfo {
	totalMinutes: number;
	hours: number;
	minutes: number;
	isNegative: boolean;
	isWarning: boolean;
	isBlocked: boolean;
}
