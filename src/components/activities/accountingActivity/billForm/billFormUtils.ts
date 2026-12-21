import type {
	BillDTO,
	BillItemsDTO,
	BillPaymentsDTO,
	FullBillDTO,
	PatientDTO,
	PriceDTO,
} from '~/generated';
import type {
	BillItemRow,
	BillPaymentRow,
	BillTotals,
	ItemPickerGroup,
} from './types';

let seq = 1;
export const nextLocalId = (prefix = 'row'): string => `${prefix}-${seq++}`;

export const toDateTimeLocal = (input?: Date | string | null): string => {
	const d = input ? new Date(input) : new Date();
	if (Number.isNaN(d.getTime())) {
		return toDateTimeLocal(new Date());
	}
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const toIsoDateTime = (localValue: string): string => {
	if (!localValue) return new Date().toISOString();
	const d = new Date(localValue);
	return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

export const formatAmount = (value: number): string => {
	const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
	return new Intl.NumberFormat('fr-FR', {
		minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
		maximumFractionDigits: 2,
	}).format(rounded);
};

export const getPatientFullName = (patient?: PatientDTO | null): string => {
	if (!patient) return '';
	const parts = [patient.firstName, patient.secondName].filter(Boolean);
	return parts.length > 0 ? parts.join(' ') : (patient.name ?? '');
};

export const getPatientInitials = (patient?: PatientDTO | null): string => {
	const name = getPatientFullName(patient).trim();
	if (!name) return '?';
	const words = name.split(/\s+/);
	if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
	return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
};

export const buildPriceId = (group: string, item: string): string =>
	`${group.toUpperCase()}${item}`;

export const inferItemGroup = (
	priceId?: string,
): ItemPickerGroup | 'CUSTOM' => {
	const upper = (priceId ?? '').toUpperCase();
	if (upper.startsWith('MED')) return 'MED';
	if (upper.startsWith('EXA')) return 'EXA';
	if (upper.startsWith('OPE')) return 'OPE';
	if (upper.startsWith('OTH')) return 'OTH';
	return 'CUSTOM';
};

export const computeBillTotals = (
	items: BillItemRow[],
	payments: BillPaymentRow[],
): BillTotals => {
	const total = items.reduce(
		(sum, item) => sum + item.itemQuantity * item.itemAmount,
		0,
	);
	const paid = payments.reduce((sum, p) => sum + p.amount, 0);
	const diff = Math.round((total - paid + Number.EPSILON) * 100) / 100;
	const balance = Math.max(0, diff);
	const overpaid = Math.max(0, -diff);
	return {
		itemCount: items.length,
		total,
		paid,
		balance,
		overpaid,
		status: diff === 0 ? 'C' : 'O',
	};
};

export const repriceItemsForList = (
	items: BillItemRow[],
	listId: number,
	prices: PriceDTO[],
): BillItemRow[] => {
	const listPrices = prices.filter((p) => p.list?.id === listId);
	return items.map((item) => {
		if (!item.isPrice || item.isVariable || item.group === 'CUSTOM') {
			return item;
		}
		const match = listPrices.find(
			(p) =>
				buildPriceId(p.group, p.item).toUpperCase() ===
					item.priceId.toUpperCase() ||
				(p.group.toUpperCase() === item.group &&
					p.item === item.itemId &&
					item.itemId !== ''),
		);
		if (!match || match.variable) {
			return item;
		}
		return {
			...item,
			itemAmount: match.price,
			itemDescription: match.description || item.itemDescription,
		};
	});
};

export const computeChangeDue = (tendered: number, toPay: number): number => {
	if (Number.isNaN(tendered) || Number.isNaN(toPay)) return 0;
	return Math.max(0, tendered - toPay);
};

export interface ValidateBillOptions {
	wardCode?: string;
	guarantorUsername?: string;
	allowBillGuarantor?: boolean;
	partnersModuleEnabled?: boolean;
	patientHasPartners?: boolean;
}

export const validateBillForm = (
	patient: PatientDTO | null,
	items: BillItemRow[],
	priceListId: number | null,
	billDate: string,
	payments: BillPaymentRow[] = [],
	options?: ValidateBillOptions,
): string | null => {
	if (!patient?.code) {
		return 'accounting.billForm.errors.patientRequired';
	}
	if (!billDate) {
		return 'accounting.billForm.errors.dateRequired';
	}
	if (!priceListId) {
		return 'accounting.billForm.errors.priceListRequired';
	}
	if (options?.wardCode !== undefined && !options.wardCode.trim()) {
		return 'accounting.billForm.errors.wardRequired';
	}
	if (items.length === 0) {
		return 'accounting.billForm.errors.itemsRequired';
	}
	for (const item of items) {
		if (item.itemQuantity <= 0 || Number.isNaN(item.itemQuantity)) {
			return 'accounting.billForm.errors.invalidQuantity';
		}
		if (item.itemAmount < 0 || Number.isNaN(item.itemAmount)) {
			return 'accounting.billForm.errors.invalidPrice';
		}
	}
	const totals = computeBillTotals(items, payments);
	if (totals.overpaid > 0) {
		return 'accounting.billForm.errors.refundRequired';
	}
	if (totals.balance > 0 && options) {
		const guarantorEnabled = Boolean(options.allowBillGuarantor);
		const partnersEnabled = Boolean(options.partnersModuleEnabled);
		const hasGuarantor = Boolean(options.guarantorUsername?.trim());
		const hasPartner = Boolean(options.patientHasPartners);
		if (partnersEnabled && guarantorEnabled) {
			if (!hasPartner && !hasGuarantor) {
				return 'accounting.billForm.errors.partnerOrGuarantorRequired';
			}
		} else if (partnersEnabled) {
			if (!hasPartner) {
				return 'accounting.billForm.errors.partnerRequired';
			}
		} else if (guarantorEnabled) {
			if (!hasGuarantor) {
				return 'accounting.billForm.errors.guarantorRequired';
			}
		}
	}
	return null;
};

export const buildFullBillPayload = (params: {
	existingBill: BillDTO | null;
	patient: PatientDTO;
	billDate: string;
	priceListId: number;
	priceListName: string;
	wardCode: string;
	guarantorUsername: string;
	currentUser: string;
	items: BillItemRow[];
	payments: BillPaymentRow[];
}): FullBillDTO => {
	const totals = computeBillTotals(params.items, params.payments);
	const nowIso = new Date().toISOString();
	const billId = params.existingBill?.id;

	const bill: BillDTO = {
		...(billId ? { id: billId } : {}),
		patient: params.patient,
		listId: params.priceListId,
		date: toIsoDateTime(params.billDate),
		update: nowIso,
		list: true,
		listName: params.priceListName,
		patientTrue: true,
		patName: getPatientFullName(params.patient),
		status: totals.status,
		amount: totals.total,
		balance: totals.balance,
		user: params.existingBill?.user ?? (params.currentUser || 'admin'),
		lock: params.existingBill?.lock ?? 0,
		wardCode: params.wardCode || undefined,
		guarantorUsername: params.guarantorUsername || undefined,
	};

	const billItems: BillItemsDTO[] = params.items.map((item) => ({
		...(item.id ? { id: item.id } : {}),
		...(billId ? { billId } : {}),
		...(item.prescriptionId ? { prescriptionId: item.prescriptionId } : {}),
		price: item.isPrice,
		priceId: item.priceId,
		itemDescription: item.itemDescription,
		itemAmount: item.itemAmount,
		itemQuantity: item.itemQuantity,
		itemDisplayCode: item.itemDisplayCode || item.itemId || item.priceId,
		itemId: item.itemId || item.priceId,
	}));

	const billPayments: BillPaymentsDTO[] = params.payments.map((payment) => ({
		...(payment.id ? { id: payment.id } : {}),
		billId: billId ?? 0,
		date: toIsoDateTime(payment.date),
		amount: payment.amount,
		user: payment.user || params.currentUser || 'admin',
	}));

	return { bill, billItems, billPayments };
};

export const mapBillItemsDtoToRows = (dtos: BillItemsDTO[]): BillItemRow[] =>
	dtos.map((dto) => {
		const group = inferItemGroup(dto.priceId);
		return {
			localId: nextLocalId('item'),
			id: dto.id,
			isPrice: Boolean(dto.price),
			priceId: dto.priceId ?? '',
			itemId: dto.itemId ?? '',
			itemDisplayCode: dto.itemDisplayCode ?? '',
			itemDescription: dto.itemDescription ?? '',
			group,
			prescriptionId: dto.prescriptionId,
			itemQuantity: dto.itemQuantity ?? 1,
			itemAmount: dto.itemAmount ?? 0,
		};
	});

export const mapBillPaymentsDtoToRows = (
	dtos: BillPaymentsDTO[],
): BillPaymentRow[] =>
	dtos.map((dto) => ({
		localId: nextLocalId('pay'),
		id: dto.id,
		date: toDateTimeLocal(dto.date),
		amount: dto.amount ?? 0,
		user: dto.user ?? 'admin',
	}));
