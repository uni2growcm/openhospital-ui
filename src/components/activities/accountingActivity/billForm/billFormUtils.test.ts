import { describe, expect, it } from 'vitest';
import {
	type PatientDTO,
	PatientDTOBloodTypeEnum,
	PatientDTOSexEnum,
	type PriceDTO,
} from '../../../../generated';
import {
	buildFullBillPayload,
	computeBillTotals,
	computeChangeDue,
	getPatientInitials,
	repriceItemsForList,
	validateBillForm,
} from './billFormUtils';
import type { BillItemRow, BillPaymentRow } from './types';

const samplePatient: PatientDTO = {
	code: 18822,
	firstName: 'Tchoumi',
	secondName: 'Paul',
	name: 'Tchoumi Paul',
	sex: PatientDTOSexEnum.M,
	age: 47,
	city: 'Yaounde',
	motherName: '',
	fatherName: '',
	bloodType: PatientDTOBloodTypeEnum._02,
};

const sampleItems: BillItemRow[] = [
	{
		localId: '1',
		isPrice: true,
		priceId: 'OTH01',
		itemId: '01',
		itemDisplayCode: '01',
		itemDescription: 'General consultation',
		group: 'OTH',
		itemQuantity: 1,
		itemAmount: 5000,
	},
	{
		localId: '2',
		isPrice: true,
		priceId: 'MED12',
		itemId: '12',
		itemDisplayCode: '12',
		itemDescription: 'Paracetamol 500 mg',
		group: 'MED',
		itemQuantity: 20,
		itemAmount: 100,
	},
];

describe('billFormUtils', () => {
	it('computes totals, balance, and open/closed status', () => {
		const unpaid = computeBillTotals(sampleItems, []);
		expect(unpaid).toEqual({
			itemCount: 2,
			total: 7000,
			paid: 0,
			balance: 7000,
			overpaid: 0,
			status: 'O',
		});

		const payments: BillPaymentRow[] = [
			{ localId: 'p1', date: '2026-10-13T09:12', amount: 7000, user: 'admin' },
		];
		const paid = computeBillTotals(sampleItems, payments);
		expect(paid.balance).toBe(0);
		expect(paid.overpaid).toBe(0);
		expect(paid.status).toBe('C');

		const overpaid = computeBillTotals(sampleItems, [
			{ localId: 'p2', date: '2026-10-13T09:15', amount: 9000, user: 'admin' },
		]);
		expect(overpaid.overpaid).toBe(2000);
		expect(overpaid.status).toBe('O');
	});

	it('reprices price-list items when switching price lists and keeps custom items intact', () => {
		const prices: PriceDTO[] = [
			{
				id: 1,
				list: { id: 2, name: 'VIP' },
				group: 'OTH',
				item: '01',
				description: 'General consultation',
				price: 10000,
			},
			{
				id: 2,
				list: { id: 2, name: 'VIP' },
				group: 'MED',
				item: '12',
				description: 'Paracetamol 500 mg',
				price: 150,
			},
		];
		const withCustom: BillItemRow[] = [
			...sampleItems,
			{
				localId: '3',
				isPrice: false,
				priceId: '',
				itemId: '',
				itemDisplayCode: '',
				itemDescription: 'Special fee',
				group: 'CUSTOM',
				itemQuantity: 1,
				itemAmount: 2500,
			},
		];
		const repriced = repriceItemsForList(withCustom, 2, prices);
		expect(repriced[0].itemAmount).toBe(10000);
		expect(repriced[1].itemAmount).toBe(150);
		expect(repriced[2].itemAmount).toBe(2500);
	});

	it('validates required fields and computes change due', () => {
		expect(validateBillForm(null, sampleItems, 1, '2026-10-13T09:12')).toBe(
			'accounting.billForm.errors.patientRequired',
		);
		expect(validateBillForm(samplePatient, [], 1, '2026-10-13T09:12')).toBe(
			'accounting.billForm.errors.itemsRequired',
		);
		expect(
			validateBillForm(samplePatient, sampleItems, 1, '2026-10-13T09:12'),
		).toBeNull();
		expect(
			validateBillForm(
				samplePatient,
				sampleItems,
				1,
				'2026-10-13T09:12',
				[],
				{
					wardCode: 'OPD',
					guarantorUsername: '',
					allowBillGuarantor: true,
					partnersModuleEnabled: false,
					patientHasPartners: false,
				},
			),
		).toBe('accounting.billForm.errors.guarantorRequired');
		expect(
			validateBillForm(
				samplePatient,
				sampleItems,
				1,
				'2026-10-13T09:12',
				[{ localId: 'p1', date: '2026-10-13T09:12', amount: 7000, user: 'admin' }],
				{
					wardCode: 'OPD',
					guarantorUsername: '',
					allowBillGuarantor: true,
					partnersModuleEnabled: false,
					patientHasPartners: false,
				},
			),
		).toBeNull();
		expect(computeChangeDue(10000, 7000)).toBe(3000);
		expect(computeChangeDue(5000, 7000)).toBe(0);
		expect(getPatientInitials(samplePatient)).toBe('TP');
	});

	it('builds FullBillDTO payload omitting id on create and including ward/guarantor', () => {
		const payload = buildFullBillPayload({
			existingBill: null,
			patient: samplePatient,
			billDate: '2026-10-13T09:12',
			priceListId: 1,
			priceListName: 'Standard',
			wardCode: 'PHARM',
			guarantorUsername: 'admin',
			currentUser: 'admin',
			items: sampleItems,
			payments: [],
		});
		expect(payload.bill.id).toBeUndefined();
		expect(payload.bill.amount).toBe(7000);
		expect(payload.bill.balance).toBe(7000);
		expect(payload.bill.status).toBe('O');
		expect(payload.bill.wardCode).toBe('PHARM');
		expect(payload.bill.guarantorUsername).toBe('admin');
		expect(payload.billItems).toHaveLength(2);
	});
});
