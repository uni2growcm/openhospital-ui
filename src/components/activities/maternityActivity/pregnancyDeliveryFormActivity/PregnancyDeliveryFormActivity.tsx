import AddIcon from '@mui/icons-material/Add';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import CloseIcon from '@mui/icons-material/Close';
import { CircularProgress, TextField } from '@mui/material';
import { type FC, type FormEvent, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import checkIcon from '~/assets/check-icon.png';
import warningIcon from '~/assets/warning-icon.png';
import { resolveApiErrorMessage } from '~/libraries/apiUtils/resolveApiErrorMessage';
import { useAppDispatch, useAppSelector } from '~/libraries/hooks/redux';
import { PATHS } from '../../../../consts';
import {
	NewbornDTOCryTimeEnum,
	NewbornDTOHivStatusEnum,
	NewbornDTONeonatalStatusEnum,
	PregnancyDeliveryDTODeliveryModeEnum,
	PregnancyDeliveryDTOPerinealIntegrityEnum,
} from '../../../../generated';
import {
	createPregnancyDelivery,
	createPregnancyDeliveryReset,
	getDeliveryTypologies,
	getPregnancyById,
	getPregnancyByIdReset,
	getPregnancyDelivery,
	getPregnancyDeliveryReset,
	updatePregnancyDelivery,
	updatePregnancyDeliveryReset,
} from '../../../../state/pregnancies';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import InfoBox from '../../../accessories/infoBox/InfoBox';
import {
	computeGestationalAgeFromLmp,
	extractIsoDate,
} from '../pregnanciesActivity/pregnancyUtils';
import {
	buildDefaultNewborn,
	buildDeliveryPayload,
	buildInitialDeliveryForm,
	computeDurationInfo,
	formatLocalDateTimeInput,
	hasDeliveryFormErrors,
	validateDeliveryForm,
} from './pregnancyDeliveryFormUtils';
import './styles.scss';
import type {
	DeliveryFormErrors,
	DeliveryFormValues,
	NewbornFormValues,
} from './types';

const DELIVERY_MODES: {
	value: PregnancyDeliveryDTODeliveryModeEnum;
	labelKey: string;
}[] = [
	{
		value: PregnancyDeliveryDTODeliveryModeEnum.Svd,
		labelKey: 'maternity.delivery_form.modes.svd',
	},
	{
		value: PregnancyDeliveryDTODeliveryModeEnum.Vacuum,
		labelKey: 'maternity.delivery_form.modes.vacuum',
	},
	{
		value: PregnancyDeliveryDTODeliveryModeEnum.Forceps,
		labelKey: 'maternity.delivery_form.modes.forceps',
	},
	{
		value: PregnancyDeliveryDTODeliveryModeEnum.CSectionElective,
		labelKey: 'maternity.delivery_form.modes.c_section_elective',
	},
	{
		value: PregnancyDeliveryDTODeliveryModeEnum.CSectionEmergency,
		labelKey: 'maternity.delivery_form.modes.c_section_emergency',
	},
];

const PERINEAL_OPTIONS: {
	value: PregnancyDeliveryDTOPerinealIntegrityEnum;
	labelKey: string;
}[] = [
	{
		value: PregnancyDeliveryDTOPerinealIntegrityEnum.Intact,
		labelKey: 'maternity.delivery_form.perineal.intact',
	},
	{
		value: PregnancyDeliveryDTOPerinealIntegrityEnum.FirstDegree,
		labelKey: 'maternity.delivery_form.perineal.first_degree',
	},
	{
		value: PregnancyDeliveryDTOPerinealIntegrityEnum.SecondDegree,
		labelKey: 'maternity.delivery_form.perineal.second_degree',
	},
	{
		value: PregnancyDeliveryDTOPerinealIntegrityEnum.ThirdDegree,
		labelKey: 'maternity.delivery_form.perineal.third_degree',
	},
	{
		value: PregnancyDeliveryDTOPerinealIntegrityEnum.FourthDegree,
		labelKey: 'maternity.delivery_form.perineal.fourth_degree',
	},
	{
		value: PregnancyDeliveryDTOPerinealIntegrityEnum.Episiotomy,
		labelKey: 'maternity.delivery_form.perineal.episiotomy',
	},
];

const ANESTHESIA_OPTIONS = [
	{ value: 'None', labelKey: 'maternity.delivery_form.anesthesia.none' },
	{ value: 'Local', labelKey: 'maternity.delivery_form.anesthesia.local' },
	{ value: 'Epidural', labelKey: 'maternity.delivery_form.anesthesia.epidural' },
	{ value: 'Spinal', labelKey: 'maternity.delivery_form.anesthesia.spinal' },
	{ value: 'General', labelKey: 'maternity.delivery_form.anesthesia.general' },
];

const CRY_TIME_OPTIONS: {
	value: NewbornDTOCryTimeEnum;
	labelKey: string;
}[] = [
	{
		value: NewbornDTOCryTimeEnum.Immediate,
		labelKey: 'maternity.delivery_form.cry_time.immediate',
	},
	{
		value: NewbornDTOCryTimeEnum.Delayed,
		labelKey: 'maternity.delivery_form.cry_time.delayed',
	},
	{
		value: NewbornDTOCryTimeEnum.NoCry,
		labelKey: 'maternity.delivery_form.cry_time.no_cry',
	},
	{
		value: NewbornDTOCryTimeEnum.Unknown,
		labelKey: 'maternity.delivery_form.cry_time.unknown',
	},
];

const NEONATAL_STATUS_OPTIONS: {
	value: NewbornDTONeonatalStatusEnum;
	labelKey: string;
}[] = [
	{
		value: NewbornDTONeonatalStatusEnum.Alive,
		labelKey: 'maternity.delivery_form.neonatal_status.alive',
	},
	{
		value: NewbornDTONeonatalStatusEnum.Stillborn,
		labelKey: 'maternity.delivery_form.neonatal_status.stillborn',
	},
	{
		value: NewbornDTONeonatalStatusEnum.EarlyNeonatalDeath,
		labelKey: 'maternity.delivery_form.neonatal_status.early_neonatal_death',
	},
	{
		value: NewbornDTONeonatalStatusEnum.Transferred,
		labelKey: 'maternity.delivery_form.neonatal_status.transferred',
	},
	{
		value: NewbornDTONeonatalStatusEnum.Critical,
		labelKey: 'maternity.delivery_form.neonatal_status.critical',
	},
];

const HIV_STATUS_OPTIONS: {
	value: NewbornDTOHivStatusEnum;
	labelKey: string;
}[] = [
	{
		value: NewbornDTOHivStatusEnum.Unknown,
		labelKey: 'maternity.delivery_form.hiv_status.unknown',
	},
	{
		value: NewbornDTOHivStatusEnum.Negative,
		labelKey: 'maternity.delivery_form.hiv_status.negative',
	},
	{
		value: NewbornDTOHivStatusEnum.Positive,
		labelKey: 'maternity.delivery_form.hiv_status.positive',
	},
];

const FEEDING_MODE_OPTIONS = [
	{
		value: 'Exclusive breastfeeding',
		labelKey: 'maternity.delivery_form.feeding.exclusive_breastfeeding',
	},
	{
		value: 'Mixed feeding',
		labelKey: 'maternity.delivery_form.feeding.mixed',
	},
	{
		value: 'Formula',
		labelKey: 'maternity.delivery_form.feeding.formula',
	},
	{
		value: 'Other',
		labelKey: 'maternity.delivery_form.feeding.other',
	},
];

const LOCHIA_OPTIONS = [
	{ value: 'Normal', labelKey: 'maternity.delivery_form.lochia.normal' },
	{ value: 'Heavy', labelKey: 'maternity.delivery_form.lochia.heavy' },
	{
		value: 'Foul-smelling',
		labelKey: 'maternity.delivery_form.lochia.foul_smelling',
	},
	{ value: 'Absent', labelKey: 'maternity.delivery_form.lochia.absent' },
];

export const PregnancyDeliveryFormActivity: FC = () => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();
	const navigate = useNavigate();
	const { id } = useParams<{ id: string }>();

	const pregnancyId = Number(id);

	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const detailState = useAppSelector((state) => state.pregnancies.detail);
	const deliveryState = useAppSelector((state) => state.pregnancies.delivery);
	const typologiesState = useAppSelector(
		(state) => state.pregnancies.deliveryTypologies,
	);
	const createState = useAppSelector(
		(state) => state.pregnancies.createDelivery,
	);
	const updateState = useAppSelector(
		(state) => state.pregnancies.updateDelivery,
	);

	const pregnancy = detailState.data;
	const existingDelivery = deliveryState.data ?? null;
	const isEditMode = Boolean(existingDelivery?.id);
	const deliveryTypes = typologiesState.data ?? [];

	const [values, setValues] = useState<DeliveryFormValues>(() =>
		buildInitialDeliveryForm(null, undefined),
	);
	const [initialized, setInitialized] = useState(false);
	const [activeNewbornIdx, setActiveNewbornIdx] = useState(0);
	const [errors, setErrors] = useState<DeliveryFormErrors>({});
	const [showSaveConfirm, setShowSaveConfirm] = useState(false);
	const [showCancelConfirm, setShowCancelConfirm] = useState(false);

	useEffect(() => {
		if (!Number.isNaN(pregnancyId) && pregnancyId > 0) {
			dispatch(getPregnancyById(pregnancyId));
			dispatch(getPregnancyDelivery(pregnancyId));
		}
		dispatch(getDeliveryTypologies());

		return () => {
			dispatch(getPregnancyByIdReset());
			dispatch(getPregnancyDeliveryReset());
			dispatch(createPregnancyDeliveryReset());
			dispatch(updatePregnancyDeliveryReset());
		};
	}, [dispatch, pregnancyId]);

	useEffect(() => {
		const pregnancyReady =
			detailState.status === 'SUCCESS' || detailState.status === 'FAIL';
		const deliveryReady =
			deliveryState.status === 'SUCCESS' || deliveryState.status === 'FAIL';
		const typesReady =
			typologiesState.status === 'SUCCESS' ||
			typologiesState.status === 'FAIL';

		if (!initialized && pregnancyReady && deliveryReady && typesReady) {
			const defaultTypeCode = deliveryTypes[0]?.code ?? '';
			setValues(
				buildInitialDeliveryForm(existingDelivery, pregnancy, defaultTypeCode),
			);
			setInitialized(true);
		}
	}, [
		initialized,
		detailState.status,
		deliveryState.status,
		typologiesState.status,
		existingDelivery,
		pregnancy,
		deliveryTypes,
	]);

	const activeSubmitState = isEditMode ? updateState : createState;
	const isSaving = activeSubmitState.status === 'LOADING';

	useEffect(() => {
		if (activeSubmitState.status === 'SUCCESS') {
			navigate(`${PATHS.maternity_pregnancies}/${pregnancyId}`);
		}
	}, [activeSubmitState.status, navigate, pregnancyId]);

	const laborDuration = useMemo(
		() => computeDurationInfo(values.laborOnsetDateTime, values.deliveryDate),
		[values.laborOnsetDateTime, values.deliveryDate],
	);

	const romDuration = useMemo(
		() =>
			computeDurationInfo(
				values.ruptureMembranesDateTime,
				values.deliveryDate,
			),
		[values.ruptureMembranesDateTime, values.deliveryDate],
	);

	const bloodLossNum = Number(values.estimatedBloodLoss);
	const isPph =
		values.estimatedBloodLoss.trim() !== '' &&
		!Number.isNaN(bloodLossNum) &&
		bloodLossNum >= 500;

	const gestationalAge = useMemo(() => {
		if (!pregnancy?.lmp) return null;
		return computeGestationalAgeFromLmp(extractIsoDate(pregnancy.lmp));
	}, [pregnancy?.lmp]);

	const maxDateTime = formatLocalDateTimeInput(new Date());

	const breadcrumbMap = {
		[t('nav.maternity')]: PATHS.maternity,
		[t('maternity.pregnancy_care')]: PATHS.maternity_pregnancies,
		[pregnancy?.patientName
			? `${pregnancy.patientName} (#${pregnancyId})`
			: `#${pregnancyId}`]: `${PATHS.maternity_pregnancies}/${pregnancyId}`,
		[isEditMode
			? t('maternity.delivery_form.edit_title')
			: t('maternity.delivery_form.new_title')]: isEditMode
			? `${PATHS.maternity_pregnancies}/${pregnancyId}/delivery/edit`
			: `${PATHS.maternity_pregnancies}/${pregnancyId}/delivery/new`,
	};

	const updateField = <K extends keyof DeliveryFormValues>(
		key: K,
		value: DeliveryFormValues[K],
	) => {
		setValues((prev) => ({ ...prev, [key]: value }));
		setErrors((prev) => {
			if (!(key in prev)) return prev;
			const next = { ...prev };
			delete next[key as keyof DeliveryFormErrors];
			return next;
		});
	};

	const updateNewbornField = <K extends keyof NewbornFormValues>(
		index: number,
		key: K,
		value: NewbornFormValues[K],
	) => {
		setValues((prev) => {
			const nextNewborns = prev.newborns.map((nb, idx) =>
				idx === index ? { ...nb, [key]: value } : nb,
			);
			return { ...prev, newborns: nextNewborns };
		});
		setErrors((prev) => {
			if (!prev.newborns?.[index]) return prev;
			const nextNbErr = { ...prev.newborns[index] };
			delete nextNbErr[key as keyof typeof nextNbErr];
			const nextNewbornsErr = { ...prev.newborns };
			if (Object.keys(nextNbErr).length === 0) {
				delete nextNewbornsErr[index];
			} else {
				nextNewbornsErr[index] = nextNbErr;
			}
			return {
				...prev,
				newborns:
					Object.keys(nextNewbornsErr).length > 0 ? nextNewbornsErr : undefined,
			};
		});
	};

	const handleAddNewborn = () => {
		setValues((prev) => {
			const nextIdx = prev.newborns.length;
			const added = buildDefaultNewborn(
				pregnancy?.patientName,
				prev.deliveryDate,
				nextIdx,
			);
			return { ...prev, newborns: [...prev.newborns, added] };
		});
		setActiveNewbornIdx(values.newborns.length);
	};

	const handleRemoveNewborn = (index: number) => {
		if (values.newborns.length <= 1) return;
		setValues((prev) => ({
			...prev,
			newborns: prev.newborns
				.filter((_, idx) => idx !== index)
				.map((nb, idx) => ({ ...nb, birthOrder: String(idx + 1) })),
		}));
		setActiveNewbornIdx((prevIdx) =>
			prevIdx >= index ? Math.max(0, prevIdx - 1) : prevIdx,
		);
	};

	const scrollToSection = (sectionId: string) => {
		const el = document.getElementById(sectionId);
		el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	};

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const validationErrors = validateDeliveryForm(
			values,
			new Date(),
			pregnancy?.lmp,
		);
		setErrors(validationErrors);

		if (hasDeliveryFormErrors(validationErrors)) {
			if (validationErrors.newborns) {
				const firstBadIdx = Number(Object.keys(validationErrors.newborns)[0]);
				if (!Number.isNaN(firstBadIdx)) {
					setActiveNewbornIdx(firstBadIdx);
				}
			}
			return;
		}
		setShowSaveConfirm(true);
	};

	const handleConfirmSave = () => {
		setShowSaveConfirm(false);
		const payload = buildDeliveryPayload(values, pregnancyId);
		if (isEditMode) {
			dispatch(
				updatePregnancyDelivery({
					id: pregnancyId,
					pregnancyDeliveryDTO: payload,
				}),
			);
		} else {
			dispatch(
				createPregnancyDelivery({
					id: pregnancyId,
					pregnancyDeliveryDTO: payload,
				}),
			);
		}
	};

	const activeNewborn = values.newborns[activeNewbornIdx] ?? values.newborns[0];
	const activeNbErrors = errors.newborns?.[activeNewbornIdx] ?? {};

	const isLoading =
		!initialized &&
		(detailState.status === 'LOADING' ||
			deliveryState.status === 'LOADING' ||
			typologiesState.status === 'LOADING');

	return (
		<div data-cy="delivery-form-activity" className="delivery-form">
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={breadcrumbMap}
			/>
			<div className="delivery-form__background">
				<div className="delivery-form__container">
					<header className="delivery-form__header">
						<button
							type="button"
							className="delivery-form__back-btn"
							aria-label={t('common.back')}
							onClick={() => setShowCancelConfirm(true)}
						>
							<ArrowBackIosNewIcon fontSize="small" />
						</button>
						<div>
							<h1 className="delivery-form__title" data-cy="delivery-form-title">
								{isEditMode
									? t('maternity.delivery_form.edit_title')
									: t('maternity.delivery_form.new_title')}
							</h1>
							{pregnancy && (
								<p className="delivery-form__subtitle">
									{pregnancy.patientName} · {t('maternity.details.pregnancy')} #
									{pregnancyId} · G{pregnancy.gravidity ?? 0} P
									{pregnancy.parity ?? 0}
									{gestationalAge
										? ` · ${gestationalAge.weeks}${t('maternity.table.weeks_short')} ${gestationalAge.days}${t('maternity.table.days_short')}`
										: ''}
									{pregnancy.riskLevel
										? ` · ${t(`maternity.risk.${pregnancy.riskLevel.toLowerCase()}`)}`
										: ''}
								</p>
							)}
						</div>
					</header>

					{activeSubmitState.status === 'FAIL' && (
						<InfoBox
							type="error"
							message={resolveApiErrorMessage(activeSubmitState.error, t)}
						/>
					)}

					{isLoading ? (
						<div className="delivery-form__loading">
							<CircularProgress />
						</div>
					) : (
						<form
							onSubmit={handleSubmit}
							className="delivery-form__layout"
							noValidate
						>
							<aside className="delivery-form__sidebar">
								<nav className="delivery-form__nav">
									<button
										type="button"
										className="delivery-form__nav-item"
										onClick={() => scrollToSection('section-labour')}
									>
										<span className="delivery-form__nav-num">1</span>
										<span>{t('maternity.delivery_form.sections.labour')}</span>
									</button>
									<button
										type="button"
										className="delivery-form__nav-item"
										onClick={() => scrollToSection('section-newborns')}
									>
										<span className="delivery-form__nav-num">2</span>
										<span>
											{t('maternity.delivery_form.sections.newborns')}
										</span>
										<span
											className="delivery-form__nav-badge"
											data-cy="delivery-newborns-count"
										>
											{values.newborns.length}
										</span>
									</button>
									<button
										type="button"
										className="delivery-form__nav-item"
										onClick={() => scrollToSection('section-father')}
									>
										<span className="delivery-form__nav-num">3</span>
										<span>{t('maternity.delivery_form.sections.father')}</span>
									</button>
									<button
										type="button"
										className="delivery-form__nav-item"
										onClick={() => scrollToSection('section-other')}
									>
										<span className="delivery-form__nav-num">4</span>
										<span>{t('maternity.delivery_form.sections.other')}</span>
									</button>
								</nav>
								<p className="delivery-form__sidebar-note">
									{t('maternity.delivery_form.sidebar_note')}
								</p>
							</aside>

							<div className="delivery-form__main">
								{/* Section 1: Labour and delivery */}
								<section
									id="section-labour"
									className="delivery-form__card"
									data-cy="delivery-section-labour"
								>
									<h2 className="delivery-form__card-title">
										1 · {t('maternity.delivery_form.sections.labour')}
									</h2>

									<div className="delivery-form__grid delivery-form__grid--4">
										<TextField
											id="delivery-type"
											select
											required
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.delivery_type')}
											value={values.deliveryTypeCode}
											onChange={(e) =>
												updateField('deliveryTypeCode', e.target.value)
											}
											error={Boolean(errors.deliveryTypeCode)}
											helperText={
												errors.deliveryTypeCode
													? t(errors.deliveryTypeCode)
													: undefined
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-type-select' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="">
												{t('maternity.delivery_form.select_placeholder')}
											</option>
											{deliveryTypes.map((dt) => (
												<option key={dt.code} value={dt.code}>
													{dt.description}
												</option>
											))}
										</TextField>

										<TextField
											id="delivery-labor-onset"
											type="datetime-local"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.labour_onset')}
											value={values.laborOnsetDateTime}
											onChange={(e) =>
												updateField('laborOnsetDateTime', e.target.value)
											}
											error={Boolean(errors.laborOnsetDateTime)}
											helperText={
												errors.laborOnsetDateTime
													? t(errors.laborOnsetDateTime)
													: undefined
											}
											slotProps={{
												htmlInput: {
													max: maxDateTime,
													'data-cy': 'delivery-labor-onset',
												},
												inputLabel: { shrink: true },
											}}
										/>

										<TextField
											id="delivery-rom"
											type="datetime-local"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.rom')}
											value={values.ruptureMembranesDateTime}
											onChange={(e) =>
												updateField('ruptureMembranesDateTime', e.target.value)
											}
											error={Boolean(errors.ruptureMembranesDateTime)}
											helperText={
												errors.ruptureMembranesDateTime
													? t(errors.ruptureMembranesDateTime)
													: undefined
											}
											slotProps={{
												htmlInput: {
													max: maxDateTime,
													'data-cy': 'delivery-rom',
												},
												inputLabel: { shrink: true },
											}}
										/>

										<TextField
											id="delivery-date"
											type="datetime-local"
											required
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.delivery_date')}
											value={values.deliveryDate}
											onChange={(e) =>
												updateField('deliveryDate', e.target.value)
											}
											error={Boolean(errors.deliveryDate)}
											helperText={
												errors.deliveryDate ? t(errors.deliveryDate) : undefined
											}
											slotProps={{
												htmlInput: {
													max: maxDateTime,
													'data-cy': 'delivery-date',
												},
												inputLabel: { shrink: true },
											}}
										/>
									</div>

									{(laborDuration || romDuration) && (
										<div className="delivery-form__durations">
											{laborDuration && !laborDuration.isNegative && (
												<span
													className={`delivery-form__duration-pill ${
														laborDuration.isBlocked
															? 'delivery-form__duration-pill--danger'
															: laborDuration.isWarning
																? 'delivery-form__duration-pill--warning'
																: ''
													}`}
												>
													{t('maternity.delivery_form.labour_duration', {
														hours: laborDuration.hours,
														minutes: laborDuration.minutes,
													})}
												</span>
											)}
											{romDuration && !romDuration.isNegative && (
												<span
													className={`delivery-form__duration-pill ${
														romDuration.isBlocked
															? 'delivery-form__duration-pill--danger'
															: romDuration.isWarning
																? 'delivery-form__duration-pill--warning'
																: ''
													}`}
												>
													{t('maternity.delivery_form.rom_duration', {
														hours: romDuration.hours,
														minutes: romDuration.minutes,
													})}
												</span>
											)}
											<span className="delivery-form__helper">
												{t('maternity.delivery_form.duration_hint')}
											</span>
										</div>
									)}

									<div className="delivery-form__grid delivery-form__grid--2">
										<TextField
											id="delivery-mode"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.delivery_mode')}
											value={values.deliveryMode}
											onChange={(e) =>
												updateField(
													'deliveryMode',
													e.target.value as PregnancyDeliveryDTODeliveryModeEnum,
												)
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-mode-select' },
												inputLabel: { shrink: true },
											}}
										>
											{DELIVERY_MODES.map((mode) => (
												<option key={mode.value} value={mode.value}>
													{t(mode.labelKey)}
												</option>
											))}
										</TextField>

										<TextField
											id="delivery-indication"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.indication')}
											value={values.indication}
											onChange={(e) =>
												updateField('indication', e.target.value)
											}
											slotProps={{
												htmlInput: { 'data-cy': 'delivery-indication' },
											}}
										/>
									</div>

									<div className="delivery-form__grid delivery-form__grid--4">
										<TextField
											id="delivery-anesthesia"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.anesthesia')}
											value={values.anesthesiaUsed}
											onChange={(e) =>
												updateField('anesthesiaUsed', e.target.value)
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-anesthesia' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="">
												{t('maternity.delivery_form.select_placeholder')}
											</option>
											{ANESTHESIA_OPTIONS.map((opt) => (
												<option key={opt.value} value={opt.value}>
													{t(opt.labelKey)}
												</option>
											))}
										</TextField>

										<TextField
											id="delivery-perineal"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t(
												'maternity.delivery_form.fields.perineal_integrity',
											)}
											value={values.perinealIntegrity}
											onChange={(e) =>
												updateField(
													'perinealIntegrity',
													e.target
														.value as PregnancyDeliveryDTOPerinealIntegrityEnum | '',
												)
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-perineal' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="">
												{t('maternity.delivery_form.select_placeholder')}
											</option>
											{PERINEAL_OPTIONS.map((opt) => (
												<option key={opt.value} value={opt.value}>
													{t(opt.labelKey)}
												</option>
											))}
										</TextField>

										<TextField
											id="delivery-blood-loss"
											type="number"
											fullWidth
											size="small"
											variant="outlined"
											label={`${t('maternity.delivery_form.fields.blood_loss')} (ml)`}
											value={values.estimatedBloodLoss}
											onChange={(e) =>
												updateField('estimatedBloodLoss', e.target.value)
											}
											error={Boolean(errors.estimatedBloodLoss)}
											helperText={
												errors.estimatedBloodLoss ? (
													t(errors.estimatedBloodLoss)
												) : (
													<span
														className={
															isPph ? 'delivery-form__helper--warning' : ''
														}
													>
														{t('maternity.delivery_form.pph_hint')}
													</span>
												)
											}
											slotProps={{
												htmlInput: {
													min: 0,
													'data-cy': 'delivery-blood-loss',
												},
											}}
										/>

										<TextField
											id="delivery-clinician"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.clinician')}
											value={values.attendingClinicianId}
											onChange={(e) =>
												updateField('attendingClinicianId', e.target.value)
											}
											slotProps={{
												htmlInput: { 'data-cy': 'delivery-clinician' },
											}}
										/>
									</div>

									<div className="delivery-form__grid delivery-form__grid--3">
										<TextField
											id="delivery-placenta-complete"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t(
												'maternity.delivery_form.fields.placenta_complete',
											)}
											value={values.placentaComplete ? 'YES' : 'NO'}
											onChange={(e) =>
												updateField(
													'placentaComplete',
													e.target.value === 'YES',
												)
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-placenta-complete' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="YES">{t('common.yes')}</option>
											<option value="NO">{t('common.no')}</option>
										</TextField>

										<TextField
											id="delivery-placenta-weight"
											type="number"
											fullWidth
											size="small"
											variant="outlined"
											label={`${t('maternity.delivery_form.fields.placenta_weight')} (g)`}
											value={values.placentaWeight}
											onChange={(e) =>
												updateField('placentaWeight', e.target.value)
											}
											error={Boolean(errors.placentaWeight)}
											helperText={
												errors.placentaWeight
													? t(errors.placentaWeight)
													: undefined
											}
											slotProps={{
												htmlInput: {
													min: 0,
													'data-cy': 'delivery-placenta-weight',
												},
											}}
										/>

										<TextField
											id="delivery-mother-alive"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.mother_alive')}
											value={values.motherAlive ? 'YES' : 'NO'}
											onChange={(e) =>
												updateField('motherAlive', e.target.value === 'YES')
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-mother-alive' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="YES">{t('common.yes')}</option>
											<option value="NO">{t('common.no')}</option>
										</TextField>
									</div>
								</section>

								{/* Section 2: Newborns */}
								<section
									id="section-newborns"
									className="delivery-form__card"
									data-cy="delivery-section-newborns"
								>
									<div className="delivery-form__card-header">
										<h2 className="delivery-form__card-title">
											2 · {t('maternity.delivery_form.sections.newborns')}
										</h2>
										<button
											type="button"
											data-cy="add-newborn-button"
											className="delivery-form__add-newborn-btn"
											onClick={handleAddNewborn}
										>
											<AddIcon fontSize="small" />
											<span>{t('maternity.delivery_form.add_newborn')}</span>
										</button>
									</div>

									<div className="delivery-form__newborn-tabs">
										{values.newborns.map((nb, idx) => {
											const isActive = idx === activeNewbornIdx;
											const hasErr = Boolean(errors.newborns?.[idx]);
											const sexLabel =
												nb.babySex === 'M'
													? t('common.male')
													: t('common.female');
											const weightLabel = nb.birthWeight
												? ` · ${nb.birthWeight} kg`
												: '';
											return (
												<div
													key={`newborn-tab-${nb.id ?? idx}`}
													className={`delivery-form__newborn-tab ${
														isActive ? 'delivery-form__newborn-tab--active' : ''
													} ${hasErr ? 'delivery-form__newborn-tab--error' : ''}`}
												>
													<button
														type="button"
														className="delivery-form__newborn-tab-btn"
														onClick={() => setActiveNewbornIdx(idx)}
													>
														{t('maternity.details.delivery.newborn')} {idx + 1}{' '}
														· {sexLabel}
														{weightLabel}
													</button>
													{values.newborns.length > 1 && (
														<button
															type="button"
															className="delivery-form__newborn-remove"
															aria-label={t('common.delete')}
															onClick={() => handleRemoveNewborn(idx)}
														>
															<CloseIcon fontSize="small" />
														</button>
													)}
												</div>
											);
										})}
									</div>

									{activeNewborn && (
										<>
											<div className="delivery-form__grid delivery-form__grid--4">
												<TextField
													id="nb-first-name"
													required
													fullWidth
													size="small"
													variant="outlined"
													label={t('maternity.delivery_form.fields.first_name')}
													value={activeNewborn.firstName}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'firstName',
															e.target.value,
														)
													}
													error={Boolean(activeNbErrors.firstName)}
													helperText={
														activeNbErrors.firstName
															? t(activeNbErrors.firstName)
															: undefined
													}
													slotProps={{
														htmlInput: { 'data-cy': 'newborn-first-name' },
													}}
												/>

												<TextField
													id="nb-last-name"
													required
													fullWidth
													size="small"
													variant="outlined"
													label={t('maternity.delivery_form.fields.last_name')}
													value={activeNewborn.secondName}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'secondName',
															e.target.value,
														)
													}
													error={Boolean(activeNbErrors.secondName)}
													helperText={
														activeNbErrors.secondName
															? t(activeNbErrors.secondName)
															: undefined
													}
													slotProps={{
														htmlInput: { 'data-cy': 'newborn-last-name' },
													}}
												/>

												<TextField
													id="nb-sex"
													select
													required
													fullWidth
													size="small"
													variant="outlined"
													label={t('maternity.delivery_form.fields.sex')}
													value={activeNewborn.babySex}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'babySex',
															e.target.value as 'F' | 'M',
														)
													}
													slotProps={{
														select: { native: true },
														htmlInput: { 'data-cy': 'newborn-sex' },
														inputLabel: { shrink: true },
													}}
												>
													<option value="F">{t('common.female')}</option>
													<option value="M">{t('common.male')}</option>
												</TextField>

												<TextField
													id="nb-birth-date"
													type="datetime-local"
													required
													fullWidth
													size="small"
													variant="outlined"
													label={t('maternity.delivery_form.fields.birth_date')}
													value={activeNewborn.birthDate}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'birthDate',
															e.target.value,
														)
													}
													error={Boolean(activeNbErrors.birthDate)}
													helperText={
														activeNbErrors.birthDate
															? t(activeNbErrors.birthDate)
															: undefined
													}
													slotProps={{
														htmlInput: {
															max: maxDateTime,
															'data-cy': 'newborn-birth-date',
														},
														inputLabel: { shrink: true },
													}}
												/>
											</div>

											<div className="delivery-form__grid delivery-form__grid--4">
												<TextField
													id="nb-weight"
													type="number"
													required
													fullWidth
													size="small"
													variant="outlined"
													label={`${t('maternity.delivery_form.fields.birth_weight')} (kg)`}
													value={activeNewborn.birthWeight}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'birthWeight',
															e.target.value,
														)
													}
													error={Boolean(activeNbErrors.birthWeight)}
													helperText={
														activeNbErrors.birthWeight
															? t(activeNbErrors.birthWeight)
															: undefined
													}
													slotProps={{
														htmlInput: {
															min: 0.01,
															step: '0.01',
															'data-cy': 'newborn-birth-weight',
														},
													}}
												/>

												<TextField
													id="nb-length"
													type="number"
													fullWidth
													size="small"
													variant="outlined"
													label={`${t('maternity.delivery_form.fields.birth_length')} (cm)`}
													value={activeNewborn.birthLength}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'birthLength',
															e.target.value,
														)
													}
													slotProps={{
														htmlInput: {
															min: 0,
															step: '0.1',
															'data-cy': 'newborn-birth-length',
														},
													}}
												/>

												<TextField
													id="nb-head-circ"
													type="number"
													fullWidth
													size="small"
													variant="outlined"
													label={`${t('maternity.delivery_form.fields.head_circumference')} (cm)`}
													value={activeNewborn.headCircumference}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'headCircumference',
															e.target.value,
														)
													}
													slotProps={{
														htmlInput: {
															min: 0,
															step: '0.1',
															'data-cy': 'newborn-head-circumference',
														},
													}}
												/>

												<TextField
													id="nb-birth-order"
													fullWidth
													size="small"
													variant="outlined"
													label={t(
														'maternity.delivery_form.fields.birth_order',
													)}
													value={activeNewborn.birthOrder}
													error={Boolean(activeNbErrors.birthOrder)}
													helperText={
														activeNbErrors.birthOrder
															? t(activeNbErrors.birthOrder)
															: undefined
													}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'birthOrder',
															e.target.value,
														)
													}
													slotProps={{
														htmlInput: { 'data-cy': 'newborn-birth-order' },
													}}
												/>
											</div>

											<div className="delivery-form__apgar-layout">
												<div className="delivery-form__apgar-box">
													<span className="delivery-form__apgar-title">
														{t('maternity.delivery_form.fields.apgar_score')}
													</span>
													<div className="delivery-form__apgar-inputs">
														<TextField
															id="nb-apgar-1"
															type="number"
															fullWidth
															size="small"
															variant="outlined"
															label="1 min"
															value={activeNewborn.apgarScore1Min}
															onChange={(e) =>
																updateNewbornField(
																	activeNewbornIdx,
																	'apgarScore1Min',
																	e.target.value,
																)
															}
															error={Boolean(activeNbErrors.apgarScore1Min)}
															slotProps={{
																htmlInput: {
																	min: 0,
																	max: 10,
																	'data-cy': 'newborn-apgar-1',
																},
															}}
														/>
														<TextField
															id="nb-apgar-5"
															type="number"
															fullWidth
															size="small"
															variant="outlined"
															label="5 min"
															value={activeNewborn.apgarScore5Min}
															onChange={(e) =>
																updateNewbornField(
																	activeNewbornIdx,
																	'apgarScore5Min',
																	e.target.value,
																)
															}
															error={Boolean(activeNbErrors.apgarScore5Min)}
															slotProps={{
																htmlInput: {
																	min: 0,
																	max: 10,
																	'data-cy': 'newborn-apgar-5',
																},
															}}
														/>
													</div>
													{(activeNbErrors.apgarScore1Min ||
														activeNbErrors.apgarScore5Min) && (
														<span className="delivery-form__error">
															{t(
																activeNbErrors.apgarScore1Min ??
																	activeNbErrors.apgarScore5Min ??
																	'',
															)}
														</span>
													)}
													<span className="delivery-form__helper">
														{t('maternity.delivery_form.apgar_hint')}
													</span>
												</div>

												<div className="delivery-form__grid delivery-form__grid--2">
													<TextField
														id="nb-cry-time"
														select
														fullWidth
														size="small"
														variant="outlined"
														label={t('maternity.delivery_form.fields.cry_time')}
														value={activeNewborn.cryTime}
														onChange={(e) =>
															updateNewbornField(
																activeNewbornIdx,
																'cryTime',
																e.target.value as NewbornDTOCryTimeEnum,
															)
														}
														slotProps={{
															select: { native: true },
															htmlInput: { 'data-cy': 'newborn-cry-time' },
															inputLabel: { shrink: true },
														}}
													>
														{CRY_TIME_OPTIONS.map((opt) => (
															<option key={opt.value} value={opt.value}>
																{t(opt.labelKey)}
															</option>
														))}
													</TextField>

													<TextField
														id="nb-neonatal-status"
														select
														fullWidth
														size="small"
														variant="outlined"
														label={t(
															'maternity.delivery_form.fields.neonatal_status',
														)}
														value={activeNewborn.neonatalStatus}
														onChange={(e) =>
															updateNewbornField(
																activeNewbornIdx,
																'neonatalStatus',
																e.target.value as NewbornDTONeonatalStatusEnum,
															)
														}
														slotProps={{
															select: { native: true },
															htmlInput: {
																'data-cy': 'newborn-neonatal-status',
															},
															inputLabel: { shrink: true },
														}}
													>
														{NEONATAL_STATUS_OPTIONS.map((opt) => (
															<option key={opt.value} value={opt.value}>
																{t(opt.labelKey)}
															</option>
														))}
													</TextField>

													<TextField
														id="nb-resuscitation"
														select
														fullWidth
														size="small"
														variant="outlined"
														label={t(
															'maternity.delivery_form.fields.resuscitation',
														)}
														value={
															activeNewborn.resuscitationRequired ? 'YES' : 'NO'
														}
														onChange={(e) =>
															updateNewbornField(
																activeNewbornIdx,
																'resuscitationRequired',
																e.target.value === 'YES',
															)
														}
														slotProps={{
															select: { native: true },
															htmlInput: { 'data-cy': 'newborn-resuscitation' },
															inputLabel: { shrink: true },
														}}
													>
														<option value="NO">{t('common.no')}</option>
														<option value="YES">{t('common.yes')}</option>
													</TextField>

													<TextField
														id="nb-hiv-status"
														select
														fullWidth
														size="small"
														variant="outlined"
														label={t(
															'maternity.delivery_form.fields.hiv_status',
														)}
														value={activeNewborn.hivStatus}
														onChange={(e) =>
															updateNewbornField(
																activeNewbornIdx,
																'hivStatus',
																e.target.value as NewbornDTOHivStatusEnum,
															)
														}
														slotProps={{
															select: { native: true },
															htmlInput: { 'data-cy': 'newborn-hiv-status' },
															inputLabel: { shrink: true },
														}}
													>
														{HIV_STATUS_OPTIONS.map((opt) => (
															<option key={opt.value} value={opt.value}>
																{t(opt.labelKey)}
															</option>
														))}
													</TextField>
												</div>
											</div>

											<div className="delivery-form__grid delivery-form__grid--2">
												<TextField
													id="nb-complication"
													fullWidth
													size="small"
													variant="outlined"
													label={t(
														'maternity.delivery_form.fields.complication',
													)}
													value={activeNewborn.complication}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'complication',
															e.target.value,
														)
													}
													slotProps={{
														htmlInput: { 'data-cy': 'newborn-complication' },
													}}
												/>

												<TextField
													id="nb-anomalies"
													fullWidth
													size="small"
													variant="outlined"
													label={t(
														'maternity.delivery_form.fields.congenital_anomalies',
													)}
													value={activeNewborn.congenitalAnomalies}
													onChange={(e) =>
														updateNewbornField(
															activeNewbornIdx,
															'congenitalAnomalies',
															e.target.value,
														)
													}
													slotProps={{
														htmlInput: { 'data-cy': 'newborn-anomalies' },
													}}
												/>
											</div>
										</>
									)}
								</section>

								{/* Section 3: Father */}
								<section
									id="section-father"
									className="delivery-form__card"
									data-cy="delivery-section-father"
								>
									<h2 className="delivery-form__card-title">
										3 · {t('maternity.delivery_form.sections.father')}
										<span>
											({t('maternity.delivery_form.father_subtitle')})
										</span>
									</h2>

									<div className="delivery-form__grid delivery-form__grid--4">
										<TextField
											id="father-name"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.father_name')}
											value={values.fatherName}
											onChange={(e) =>
												updateField('fatherName', e.target.value)
											}
											slotProps={{
												htmlInput: { 'data-cy': 'delivery-father-name' },
											}}
										/>

										<TextField
											id="father-age"
											type="number"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.father_age')}
											value={values.fatherAge}
											onChange={(e) => updateField('fatherAge', e.target.value)}
											error={Boolean(errors.fatherAge)}
											helperText={
												errors.fatherAge ? t(errors.fatherAge) : undefined
											}
											slotProps={{
												htmlInput: {
													min: 0,
													max: 120,
													'data-cy': 'delivery-father-age',
												},
											}}
										/>

										<TextField
											id="father-alive"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.father_alive')}
											value={values.fatherAlive ? 'YES' : 'NO'}
											onChange={(e) =>
												updateField('fatherAlive', e.target.value === 'YES')
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-father-alive' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="YES">{t('common.yes')}</option>
											<option value="NO">{t('common.no')}</option>
										</TextField>

										<TextField
											id="father-birthplace"
											fullWidth
											size="small"
											variant="outlined"
											label={t(
												'maternity.delivery_form.fields.father_birthplace',
											)}
											value={values.fatherBirthplace}
											onChange={(e) =>
												updateField('fatherBirthplace', e.target.value)
											}
											slotProps={{
												htmlInput: { 'data-cy': 'delivery-father-birthplace' },
											}}
										/>
									</div>

									<div className="delivery-form__grid delivery-form__grid--3">
										<TextField
											id="father-profession"
											fullWidth
											size="small"
											variant="outlined"
											label={t(
												'maternity.delivery_form.fields.father_profession',
											)}
											value={values.fatherProfession}
											onChange={(e) =>
												updateField('fatherProfession', e.target.value)
											}
											slotProps={{
												htmlInput: { 'data-cy': 'delivery-father-profession' },
											}}
										/>

										<TextField
											id="father-phone"
											type="tel"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.father_phone')}
											value={values.fatherPhone}
											error={Boolean(errors.fatherPhone)}
											helperText={
												errors.fatherPhone ? t(errors.fatherPhone) : undefined
											}
											onChange={(e) =>
												updateField(
													'fatherPhone',
													e.target.value.replace(/[^0-9+\s\-()]/g, ''),
												)
											}
											slotProps={{
												htmlInput: {
													inputMode: 'tel',
													'data-cy': 'delivery-father-phone',
												},
											}}
										/>

										<TextField
											id="father-address"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.father_address')}
											value={values.fatherAddress}
											onChange={(e) =>
												updateField('fatherAddress', e.target.value)
											}
											slotProps={{
												htmlInput: { 'data-cy': 'delivery-father-address' },
											}}
										/>
									</div>
								</section>

								{/* Section 4: Other information */}
								<section
									id="section-other"
									className="delivery-form__card"
									data-cy="delivery-section-other"
								>
									<h2 className="delivery-form__card-title">
										4 · {t('maternity.delivery_form.sections.other')}
									</h2>

									<div className="delivery-form__grid delivery-form__grid--2">
										<TextField
											id="delivery-feeding-mode"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.feeding_mode')}
											value={values.feedingMode}
											onChange={(e) =>
												updateField('feedingMode', e.target.value)
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-feeding-mode' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="">
												{t('maternity.delivery_form.select_placeholder')}
											</option>
											{FEEDING_MODE_OPTIONS.map((opt) => (
												<option key={opt.value} value={opt.value}>
													{t(opt.labelKey)}
												</option>
											))}
										</TextField>

										<TextField
											id="delivery-lochia"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.delivery_form.fields.lochia')}
											value={values.lochia}
											onChange={(e) => updateField('lochia', e.target.value)}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'delivery-lochia' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="">
												{t('maternity.delivery_form.select_placeholder')}
											</option>
											{LOCHIA_OPTIONS.map((opt) => (
												<option key={opt.value} value={opt.value}>
													{t(opt.labelKey)}
												</option>
											))}
										</TextField>
									</div>

									<TextField
										id="delivery-note"
										multiline
										rows={3}
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.delivery_form.fields.note')}
										value={values.note}
										onChange={(e) => updateField('note', e.target.value)}
										slotProps={{
											htmlInput: { 'data-cy': 'delivery-note' },
										}}
									/>
								</section>

								<div className="delivery-form__footer">
									<button
										type="button"
										data-cy="delivery-cancel-button"
										className="delivery-form__btn delivery-form__btn--secondary"
										onClick={() => setShowCancelConfirm(true)}
									>
										{t('common.cancel')}
									</button>
									<button
										type="submit"
										data-cy="delivery-save-button"
										className="delivery-form__btn delivery-form__btn--primary"
										disabled={isSaving}
									>
										{isEditMode
											? t('maternity.delivery_form.update_delivery')
											: t('maternity.delivery_form.save_delivery')}
									</button>
								</div>
							</div>
						</form>
					)}
				</div>
			</div>

			<ConfirmationDialog
				isOpen={showSaveConfirm}
				title={
					isEditMode
						? t('maternity.delivery_form.edit_title')
						: t('maternity.delivery_form.new_title')
				}
				info={t('maternity.delivery_form.confirm_save')}
				icon={checkIcon}
				primaryButtonLabel={t('common.save')}
				secondaryButtonLabel={t('common.cancel')}
				handlePrimaryButtonClick={handleConfirmSave}
				handleSecondaryButtonClick={() => setShowSaveConfirm(false)}
			/>

			<ConfirmationDialog
				isOpen={showCancelConfirm}
				title={t('common.cancel')}
				info={t('maternity.delivery_form.confirm_cancel')}
				icon={warningIcon}
				primaryButtonLabel={t('common.yes')}
				secondaryButtonLabel={t('common.no')}
				handlePrimaryButtonClick={() => {
					setShowCancelConfirm(false);
					navigate(`${PATHS.maternity_pregnancies}/${pregnancyId}`);
				}}
				handleSecondaryButtonClick={() => setShowCancelConfirm(false)}
			/>

			<Footer />
		</div>
	);
};

export default PregnancyDeliveryFormActivity;
