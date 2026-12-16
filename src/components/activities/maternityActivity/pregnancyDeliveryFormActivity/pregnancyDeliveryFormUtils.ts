import {
	type NewbornDTO,
	NewbornDTOCryTimeEnum,
	NewbornDTOHivStatusEnum,
	NewbornDTONeonatalStatusEnum,
	type PregnancyDeliveryDTO,
	PregnancyDeliveryDTODeliveryModeEnum,
	type PregnancyDeliveryDTOPerinealIntegrityEnum,
	type PregnancyDTO,
} from '../../../../generated';
import type {
	DeliveryFormErrors,
	DeliveryFormValues,
	DurationInfo,
	NewbornFormErrors,
	NewbornFormValues,
} from './types';

export const formatLocalDateTimeInput = (date: Date): string => {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const toDateTimeInputValue = (iso?: string): string => {
	if (!iso) return '';
	return iso.slice(0, 16);
};

export const toIsoDateTimeOrUndefined = (val: string): string | undefined => {
	if (!val.trim()) return undefined;
	return val.length === 16 ? `${val}:00` : val;
};

export const buildDefaultNewborn = (
	_motherName: string | undefined,
	deliveryDate: string,
	index: number,
): NewbornFormValues => ({
	firstName: '',
	secondName: '',
	babySex: 'F',
	birthDate: deliveryDate,
	birthWeight: '',
	birthLength: '',
	headCircumference: '',
	birthOrder: String(index + 1),
	apgarScore1Min: '',
	apgarScore5Min: '',
	cryTime: NewbornDTOCryTimeEnum.Immediate,
	resuscitationRequired: false,
	neonatalStatus: NewbornDTONeonatalStatusEnum.Alive,
	hivStatus: NewbornDTOHivStatusEnum.Unknown,
	complication: '',
	congenitalAnomalies: '',
});

const mapNewbornDtoToForm = (nb: NewbornDTO, index: number): NewbornFormValues => {
	const fallbackParts = (nb.babyName ?? '').trim().split(/\s+/);
	const firstName = nb.firstName ?? fallbackParts[0] ?? '';
	const secondName =
		nb.secondName ??
		(fallbackParts.length > 1 ? fallbackParts.slice(1).join(' ') : '');

	return {
		id: nb.id,
		babyPatientCode: nb.babyPatientCode,
		firstName,
		secondName,
		babySex: nb.babySex?.toUpperCase() === 'M' ? 'M' : 'F',
		birthDate: toDateTimeInputValue(nb.birthDate),
		birthWeight: nb.birthWeight != null ? String(nb.birthWeight) : '',
		birthLength: nb.birthLength != null ? String(nb.birthLength) : '',
		headCircumference:
			nb.headCircumference != null ? String(nb.headCircumference) : '',
		birthOrder: nb.birthOrder ?? String(index + 1),
		apgarScore1Min: nb.apgarScore1Min != null ? String(nb.apgarScore1Min) : '',
		apgarScore5Min: nb.apgarScore5Min != null ? String(nb.apgarScore5Min) : '',
		cryTime: nb.cryTime ?? NewbornDTOCryTimeEnum.Immediate,
		resuscitationRequired: Boolean(nb.resuscitationRequired),
		neonatalStatus: nb.neonatalStatus ?? NewbornDTONeonatalStatusEnum.Alive,
		hivStatus: nb.hivStatus ?? NewbornDTOHivStatusEnum.Unknown,
		complication: nb.complication ?? '',
		congenitalAnomalies: nb.congenitalAnomalies ?? '',
	};
};

export const buildInitialDeliveryForm = (
	delivery: PregnancyDeliveryDTO | null | undefined,
	pregnancy: PregnancyDTO | undefined,
	defaultDeliveryTypeCode = '',
): DeliveryFormValues => {
	const nowStr = formatLocalDateTimeInput(new Date());
	if (!delivery) {
		return {
			deliveryTypeCode: defaultDeliveryTypeCode,
			laborOnsetDateTime: '',
			ruptureMembranesDateTime: '',
			deliveryDate: nowStr,
			deliveryMode: PregnancyDeliveryDTODeliveryModeEnum.Svd,
			indication: '',
			anesthesiaUsed: '',
			perinealIntegrity: '',
			estimatedBloodLoss: '',
			attendingClinicianId: '',
			placentaComplete: true,
			placentaWeight: '',
			motherAlive: true,
			fatherName: '',
			fatherAge: '',
			fatherAlive: true,
			fatherBirthplace: '',
			fatherProfession: '',
			fatherPhone: '',
			fatherAddress: '',
			feedingMode: '',
			lochia: '',
			note: '',
			newborns: [buildDefaultNewborn(pregnancy?.patientName, nowStr, 0)],
		};
	}

	const deliveryDateStr = toDateTimeInputValue(delivery.deliveryDate) || nowStr;
	const newborns =
		delivery.newborns && delivery.newborns.length > 0
			? delivery.newborns.map((nb, idx) => mapNewbornDtoToForm(nb, idx))
			: [buildDefaultNewborn(pregnancy?.patientName, deliveryDateStr, 0)];

	return {
		deliveryTypeCode: delivery.deliveryTypeCode ?? defaultDeliveryTypeCode,
		laborOnsetDateTime: toDateTimeInputValue(delivery.laborOnsetDateTime),
		ruptureMembranesDateTime: toDateTimeInputValue(
			delivery.ruptureMembranesDateTime,
		),
		deliveryDate: deliveryDateStr,
		deliveryMode:
			delivery.deliveryMode ?? PregnancyDeliveryDTODeliveryModeEnum.Svd,
		indication: delivery.indication ?? '',
		anesthesiaUsed: delivery.anesthesiaUsed ?? '',
		perinealIntegrity: delivery.perinealIntegrity ?? '',
		estimatedBloodLoss:
			delivery.estimatedBloodLoss != null
				? String(delivery.estimatedBloodLoss)
				: '',
		attendingClinicianId: delivery.attendingClinicianId ?? '',
		placentaComplete: delivery.placentaComplete ?? true,
		placentaWeight:
			delivery.placentaWeight != null ? String(delivery.placentaWeight) : '',
		motherAlive: delivery.motherAlive ?? true,
		fatherName: delivery.fatherName ?? '',
		fatherAge: delivery.fatherAge != null ? String(delivery.fatherAge) : '',
		fatherAlive: delivery.fatherAlive ?? true,
		fatherBirthplace: delivery.fatherBirthplace ?? '',
		fatherProfession: delivery.fatherProfession ?? '',
		fatherPhone: delivery.fatherPhone ?? '',
		fatherAddress: delivery.fatherAddress ?? '',
		feedingMode: delivery.feedingMode ?? '',
		lochia: delivery.lochia ?? '',
		note: delivery.note ?? '',
		newborns,
	};
};

export const computeDurationInfo = (
	startStr: string,
	endStr: string,
): DurationInfo | null => {
	if (!startStr || !endStr) return null;
	const start = new Date(startStr);
	const end = new Date(endStr);
	if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
		return null;
	}
	const diffMs = end.getTime() - start.getTime();
	const totalMinutes = Math.round(diffMs / 60000);
	const isNegative = totalMinutes < 0;
	const absMin = Math.abs(totalMinutes);
	const hours = Math.floor(absMin / 60);
	const minutes = absMin % 60;
	const totalHours = diffMs / 3600000;

	return {
		totalMinutes,
		hours,
		minutes,
		isNegative,
		isWarning: !isNegative && totalHours > 24 && totalHours <= 72,
		isBlocked: !isNegative && totalHours > 72,
	};
};

const toIntOrUndefined = (val: string): number | undefined => {
	const trimmed = val.trim();
	if (!trimmed) return undefined;
	const parsed = Number.parseInt(trimmed, 10);
	return Number.isNaN(parsed) ? undefined : parsed;
};

const toFloatOrUndefined = (val: string): number | undefined => {
	const trimmed = val.trim();
	if (!trimmed) return undefined;
	const parsed = Number.parseFloat(trimmed);
	return Number.isNaN(parsed) ? undefined : parsed;
};

export const buildDeliveryPayload = (
	values: DeliveryFormValues,
	pregnancyId: number,
): PregnancyDeliveryDTO => ({
	pregnancyId,
	deliveryTypeCode: values.deliveryTypeCode,
	deliveryDate: toIsoDateTimeOrUndefined(values.deliveryDate),
	laborOnsetDateTime: toIsoDateTimeOrUndefined(values.laborOnsetDateTime),
	ruptureMembranesDateTime: toIsoDateTimeOrUndefined(
		values.ruptureMembranesDateTime,
	),
	deliveryMode: values.deliveryMode,
	indication: values.indication.trim() || undefined,
	anesthesiaUsed: values.anesthesiaUsed.trim() || undefined,
	perinealIntegrity:
		(values.perinealIntegrity as PregnancyDeliveryDTOPerinealIntegrityEnum) ||
		undefined,
	estimatedBloodLoss: toIntOrUndefined(values.estimatedBloodLoss),
	attendingClinicianId: values.attendingClinicianId.trim() || undefined,
	placentaComplete: values.placentaComplete,
	placentaWeight: toIntOrUndefined(values.placentaWeight),
	motherAlive: values.motherAlive,
	fatherName: values.fatherName.trim() || undefined,
	fatherAge: toIntOrUndefined(values.fatherAge),
	fatherAlive: values.fatherAlive,
	fatherBirthplace: values.fatherBirthplace.trim() || undefined,
	fatherProfession: values.fatherProfession.trim() || undefined,
	fatherPhone: values.fatherPhone.trim() || undefined,
	fatherAddress: values.fatherAddress.trim() || undefined,
	feedingMode: values.feedingMode.trim() || undefined,
	lochia: values.lochia.trim() || undefined,
	note: values.note.trim() || undefined,
	newborns: values.newborns.map((nb) => ({
		id: nb.id,
		babyPatientCode: nb.babyPatientCode,
		firstName: nb.firstName.trim(),
		secondName: nb.secondName.trim(),
		babyName: `${nb.firstName.trim()} ${nb.secondName.trim()}`.trim(),
		babySex: nb.babySex,
		birthDate: toIsoDateTimeOrUndefined(nb.birthDate),
		birthWeight: toFloatOrUndefined(nb.birthWeight),
		birthLength: toFloatOrUndefined(nb.birthLength),
		headCircumference: toFloatOrUndefined(nb.headCircumference),
		birthOrder: nb.birthOrder.trim() || undefined,
		apgarScore1Min: toIntOrUndefined(nb.apgarScore1Min),
		apgarScore5Min: toIntOrUndefined(nb.apgarScore5Min),
		cryTime: nb.cryTime,
		resuscitationRequired: nb.resuscitationRequired,
		neonatalStatus: nb.neonatalStatus,
		hivStatus: nb.hivStatus,
		complication: nb.complication.trim() || undefined,
		congenitalAnomalies: nb.congenitalAnomalies.trim() || undefined,
	})),
});

export const validateDeliveryForm = (
	values: DeliveryFormValues,
	now: Date = new Date(),
	pregnancyLmp?: string,
): DeliveryFormErrors => {
	const errors: DeliveryFormErrors = {};

	if (!values.deliveryTypeCode.trim()) {
		errors.deliveryTypeCode = 'maternity.delivery_form.errors.type_required';
	}

	let parsedDeliveryDate: Date | null = null;
	if (!values.deliveryDate.trim()) {
		errors.deliveryDate = 'maternity.delivery_form.errors.date_required';
	} else {
		const deliveryDate = new Date(values.deliveryDate);
		if (!Number.isNaN(deliveryDate.getTime())) {
			parsedDeliveryDate = deliveryDate;
			if (deliveryDate.getTime() > now.getTime()) {
				errors.deliveryDate = 'maternity.delivery_form.errors.date_future';
			} else if (pregnancyLmp) {
				const lmpIso = pregnancyLmp.slice(0, 10);
				const deliveryIso = values.deliveryDate.slice(0, 10);
				if (lmpIso && deliveryIso && deliveryIso < lmpIso) {
					errors.deliveryDate =
						'maternity.delivery_form.errors.date_before_lmp';
				}
			}
		}
	}

	const laborDur = computeDurationInfo(
		values.laborOnsetDateTime,
		values.deliveryDate,
	);
	if (laborDur) {
		if (laborDur.isNegative) {
			errors.laborOnsetDateTime =
				'maternity.delivery_form.errors.labor_after_delivery';
		} else if (laborDur.isBlocked) {
			errors.laborOnsetDateTime =
				'maternity.delivery_form.errors.duration_exceeds_72h';
		}
	}

	const romDur = computeDurationInfo(
		values.ruptureMembranesDateTime,
		values.deliveryDate,
	);
	if (romDur) {
		if (romDur.isNegative) {
			errors.ruptureMembranesDateTime =
				'maternity.delivery_form.errors.rom_after_delivery';
		} else if (romDur.isBlocked) {
			errors.ruptureMembranesDateTime =
				'maternity.delivery_form.errors.duration_exceeds_72h';
		}
	}

	if (values.laborOnsetDateTime && values.ruptureMembranesDateTime) {
		const laborTime = new Date(values.laborOnsetDateTime).getTime();
		const romTime = new Date(values.ruptureMembranesDateTime).getTime();
		if (romTime < laborTime) {
			errors.ruptureMembranesDateTime =
				'maternity.delivery_form.errors.rom_before_labor';
		}
	}

	if (values.estimatedBloodLoss.trim()) {
		const bl = Number(values.estimatedBloodLoss);
		if (Number.isNaN(bl) || bl < 0) {
			errors.estimatedBloodLoss =
				'maternity.delivery_form.errors.blood_loss_positive';
		}
	}

	if (values.placentaWeight.trim()) {
		const pw = Number(values.placentaWeight);
		if (Number.isNaN(pw) || pw < 0) {
			errors.placentaWeight = 'maternity.delivery_form.errors.non_negative';
		}
	}

	if (values.fatherAge.trim()) {
		const fa = Number(values.fatherAge);
		if (Number.isNaN(fa) || fa < 0 || fa > 120) {
			errors.fatherAge = 'maternity.delivery_form.errors.invalid_age';
		}
	}

	if (values.fatherPhone.trim()) {
		const phone = values.fatherPhone.trim();
		const digits = phone.replace(/\D/g, '');
		if (!/^[0-9+\s\-().]+$/.test(phone) || digits.length < 6) {
			errors.fatherPhone = 'common.incorrectformat';
		}
	}

	const nbErrors: Record<number, NewbornFormErrors> = {};
	const seenBirthOrders = new Set<number>();
	values.newborns.forEach((nb, idx) => {
		const e: NewbornFormErrors = {};
		if (!nb.firstName.trim()) {
			e.firstName = 'maternity.delivery_form.errors.first_name_required';
		}
		if (!nb.secondName.trim()) {
			e.secondName = 'maternity.delivery_form.errors.last_name_required';
		}
		if (nb.babySex !== 'M' && nb.babySex !== 'F') {
			e.babySex = 'maternity.delivery_form.errors.sex_invalid';
		}
		if (!nb.birthDate.trim()) {
			e.birthDate = 'maternity.delivery_form.errors.birth_date_required';
		} else {
			const nbBirthDate = new Date(nb.birthDate);
			if (!Number.isNaN(nbBirthDate.getTime())) {
				if (nbBirthDate.getTime() > now.getTime()) {
					e.birthDate = 'maternity.delivery_form.errors.birth_date_future';
				} else if (
					parsedDeliveryDate &&
					nbBirthDate.getTime() < parsedDeliveryDate.getTime()
				) {
					e.birthDate =
						'maternity.delivery_form.errors.birth_date_before_delivery';
				}
			}
		}
		if (!nb.birthWeight.trim()) {
			e.birthWeight = 'maternity.delivery_form.errors.weight_required';
		} else {
			const w = Number(nb.birthWeight);
			if (Number.isNaN(w) || w <= 0) {
				e.birthWeight = 'maternity.delivery_form.errors.weight_positive';
			}
		}
		if (nb.birthOrder.trim()) {
			const order = Number(nb.birthOrder.trim());
			if (!Number.isInteger(order) || order < 1) {
				e.birthOrder = 'maternity.delivery_form.errors.birth_order_invalid';
			} else if (seenBirthOrders.has(order)) {
				e.birthOrder = 'maternity.delivery_form.errors.birth_order_duplicate';
			} else {
				seenBirthOrders.add(order);
			}
		}
		if (nb.apgarScore1Min.trim()) {
			const a1 = Number(nb.apgarScore1Min);
			if (Number.isNaN(a1) || a1 < 0 || a1 > 10) {
				e.apgarScore1Min = 'maternity.delivery_form.errors.apgar_range';
			}
		}
		if (nb.apgarScore5Min.trim()) {
			const a5 = Number(nb.apgarScore5Min);
			if (Number.isNaN(a5) || a5 < 0 || a5 > 10) {
				e.apgarScore5Min = 'maternity.delivery_form.errors.apgar_range';
			}
		}
		if (Object.keys(e).length > 0) {
			nbErrors[idx] = e;
		}
	});

	if (Object.keys(nbErrors).length > 0) {
		errors.newborns = nbErrors;
	}

	return errors;
};

export const hasDeliveryFormErrors = (errors: DeliveryFormErrors): boolean =>
	Object.keys(errors).length > 0;
