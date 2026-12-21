import type { PriceDTO } from '~/generated';

export type ItemPickerGroup = 'MED' | 'EXA' | 'OPE' | 'OTH';

export interface BillItemRow {
	localId: string;
	id?: number;
	isPrice: boolean;
	isVariable?: boolean;
	priceId: string;
	itemId: string;
	itemDisplayCode: string;
	itemDescription: string;
	group: ItemPickerGroup | 'CUSTOM';
	sourceLabel?: string;
	prescriptionId?: number;
	itemQuantity: number;
	itemAmount: number;
	availableStock?: number;
}

export interface BillPaymentRow {
	localId: string;
	id?: number;
	date: string;
	amount: number;
	user: string;
}

export interface BillTotals {
	itemCount: number;
	total: number;
	paid: number;
	balance: number;
	overpaid: number;
	status: 'O' | 'C';
}

export interface PrescriptionCandidate {
	key: string;
	prescriptionId?: number;
	group: 'MED' | 'EXA' | 'OPE';
	itemId: string;
	priceId: string;
	description: string;
	quantity: number;
	unitPrice: number;
	date?: string;
}

export type ActiveModal =
	| { type: 'picker'; group: ItemPickerGroup }
	| { type: 'custom' }
	| { type: 'prescriptions' }
	| { type: 'groups' }
	| { type: 'payment' }
	| { type: 'refund' }
	| { type: 'change' }
	| { type: 'history' }
	| {
			type: 'variablePrice';
			price: PriceDTO;
			qty?: number;
			sourceLabel?: string;
	  }
	| {
			type: 'medicalQty';
			price: PriceDTO;
			sourceLabel?: string;
			overrideAmount?: number;
	  }
	| { type: 'patient' }
	| null;
