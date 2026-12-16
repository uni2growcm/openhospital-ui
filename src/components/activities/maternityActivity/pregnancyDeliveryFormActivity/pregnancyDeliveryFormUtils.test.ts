import { describe, expect, it } from 'vitest';
import {
	NewbornDTOCryTimeEnum,
	NewbornDTOHivStatusEnum,
	NewbornDTONeonatalStatusEnum,
	PregnancyDeliveryDTODeliveryModeEnum,
	PregnancyDeliveryDTOPerinealIntegrityEnum,
} from '../../../../generated';
import {
	buildDeliveryPayload,
	buildInitialDeliveryForm,
	computeDurationInfo,
	hasDeliveryFormErrors,
	validateDeliveryForm,
} from './pregnancyDeliveryFormUtils';

describe('pregnancyDeliveryFormUtils', () => {
	it('computes labour and ROM durations with 24h warning and 72h block', () => {
		const normal = computeDurationInfo('2026-10-17T22:00', '2026-10-18T07:40');
		expect(normal).toMatchObject({
			hours: 9,
			minutes: 40,
			isNegative: false,
			isWarning: false,
			isBlocked: false,
		});

		const warn = computeDurationInfo('2026-10-16T22:00', '2026-10-18T07:40');
		expect(warn?.isWarning).toBe(true);
		expect(warn?.isBlocked).toBe(false);

		const blocked = computeDurationInfo('2026-10-14T22:00', '2026-10-18T07:40');
		expect(blocked?.isBlocked).toBe(true);

		const neg = computeDurationInfo('2026-10-18T10:00', '2026-10-18T07:40');
		expect(neg?.isNegative).toBe(true);
	});

	it('validates required delivery and newborn fields and >72h duration', () => {
		const form = buildInitialDeliveryForm(
			null,
			{ patientCode: 20430, patientName: 'Ngo Nyemb Pauline' },
			'',
		);
		form.deliveryDate = '2026-10-18T07:40';
		form.laborOnsetDateTime = '2026-10-14T00:00';
		form.newborns[0].firstName = '';
		form.newborns[0].birthWeight = '';

		const errors = validateDeliveryForm(form, new Date('2026-10-18T12:00:00'));
		expect(hasDeliveryFormErrors(errors)).toBe(true);
		expect(errors.deliveryTypeCode).toBeTruthy();
		expect(errors.laborOnsetDateTime).toBeTruthy();
		expect(errors.newborns?.[0]?.firstName).toBeTruthy();
		expect(errors.newborns?.[0]?.birthWeight).toBeTruthy();
	});

	it('builds a clean PregnancyDeliveryDTO payload with newborns', () => {
		const form = buildInitialDeliveryForm(
			null,
			{ patientCode: 20430, patientName: 'Ngo Nyemb Pauline' },
			'DT_NORMAL',
		);
		form.deliveryDate = '2026-10-18T07:40';
		form.laborOnsetDateTime = '2026-10-17T22:00';
		form.ruptureMembranesDateTime = '2026-10-18T04:30';
		form.deliveryMode = PregnancyDeliveryDTODeliveryModeEnum.Svd;
		form.perinealIntegrity =
			PregnancyDeliveryDTOPerinealIntegrityEnum.FirstDegree;
		form.estimatedBloodLoss = '160';
		form.placentaWeight = '520';
		form.fatherName = 'Nyemb Jean-Pierre';
		form.fatherAge = '24';
		form.fatherPhone = '+237 699 00 11 22';
		form.newborns[0].firstName = 'Baby';
		form.newborns[0].secondName = 'Ngo Nyemb';
		form.newborns[0].birthDate = '2026-10-18T07:40';
		form.newborns[0].birthWeight = '3150';
		form.newborns[0].apgarScore1Min = '8';
		form.newborns[0].apgarScore5Min = '9';
		form.newborns[0].cryTime = NewbornDTOCryTimeEnum.Immediate;
		form.newborns[0].neonatalStatus = NewbornDTONeonatalStatusEnum.Alive;
		form.newborns[0].hivStatus = NewbornDTOHivStatusEnum.Unknown;

		const errors = validateDeliveryForm(form, new Date('2026-10-18T12:00:00'));
		expect(hasDeliveryFormErrors(errors)).toBe(false);

		const dto = buildDeliveryPayload(form, 3019);
		expect(dto.pregnancyId).toBe(3019);
		expect(dto.deliveryTypeCode).toBe('DT_NORMAL');
		expect(dto.estimatedBloodLoss).toBe(160);
		expect(dto.placentaWeight).toBe(520);
		expect(dto.fatherAge).toBe(24);
		expect(dto.fatherPhone).toBe('+237 699 00 11 22');
		expect(dto.newborns).toHaveLength(1);
		expect(dto.newborns?.[0]?.firstName).toBe('Baby');
		expect(dto.newborns?.[0]?.birthWeight).toBe(3150);
	});

	it('validates deliveryDate vs LMP, newborn birthDate, sex and birthOrder consistency', () => {
		const form = buildInitialDeliveryForm(
			null,
			{ patientCode: 20430, patientName: 'Ngo Nyemb Pauline' },
			'DT_NORMAL',
		);
		form.deliveryDate = '2026-02-01T07:40';
		form.newborns[0].firstName = 'Baby';
		form.newborns[0].secondName = 'Ngo';
		form.newborns[0].babySex = 'X' as 'F' | 'M';
		form.newborns[0].birthDate = '2026-02-01T07:00';
		form.newborns[0].birthWeight = '3100';
		form.newborns[0].birthOrder = '0';

		const errors = validateDeliveryForm(
			form,
			new Date('2026-10-18T12:00:00'),
			'2026-03-02T00:00:00',
		);
		expect(errors.deliveryDate).toBe(
			'maternity.delivery_form.errors.date_before_lmp',
		);
		expect(errors.newborns?.[0]?.babySex).toBe(
			'maternity.delivery_form.errors.sex_invalid',
		);
		expect(errors.newborns?.[0]?.birthDate).toBe(
			'maternity.delivery_form.errors.birth_date_before_delivery',
		);
		expect(errors.newborns?.[0]?.birthOrder).toBe(
			'maternity.delivery_form.errors.birth_order_invalid',
		);

		// Duplicate birthOrder + future newborn birthDate
		form.deliveryDate = '2026-10-18T07:40';
		form.newborns[0].babySex = 'F';
		form.newborns[0].birthDate = '2026-10-19T07:40';
		form.newborns[0].birthOrder = '1';
		form.newborns.push({
			...form.newborns[0],
			firstName: 'Baby2',
			birthDate: '2026-10-18T07:45',
			birthOrder: '1',
		});

		const dupErrors = validateDeliveryForm(
			form,
			new Date('2026-10-18T12:00:00'),
			'2026-03-02T00:00:00',
		);
		expect(dupErrors.newborns?.[0]?.birthDate).toBe(
			'maternity.delivery_form.errors.birth_date_future',
		);
		expect(dupErrors.newborns?.[1]?.birthOrder).toBe(
			'maternity.delivery_form.errors.birth_order_duplicate',
		);
	});
});
