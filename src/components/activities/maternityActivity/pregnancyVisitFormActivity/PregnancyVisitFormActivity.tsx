import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import { CircularProgress, TextField } from '@mui/material';
import type { FC, FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { resolveApiErrorMessage } from '~/libraries/apiUtils/resolveApiErrorMessage';
import { useAppDispatch, useAppSelector } from '~/libraries/hooks/redux';
import checkIcon from '../../../../assets/check-icon.png';
import warningIcon from '../../../../assets/warning-icon.png';
import { PATHS } from '../../../../consts';
import {
	createPregnancyVisit,
	createPregnancyVisitReset,
	getPregnancyById,
	getPregnancyDelivery,
	getPregnancyVisitById,
	getPregnancyVisitByIdReset,
	getVisitTypologies,
	updatePregnancyVisit,
	updatePregnancyVisitReset,
} from '../../../../state/pregnancies';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import Button from '../../../accessories/button/Button';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import InfoBox from '../../../accessories/infoBox/InfoBox';
import { extractIsoDate } from '../pregnanciesActivity/pregnancyUtils';
import {
	addDaysToDateInput,
	buildInitialVisitFormValues,
	buildVisitPayload,
	CONJUNCTIVA_OPTIONS,
	computeDaysSinceDelivery,
	computeVisitGestationalAge,
	DIPSTICK_OPTIONS,
	EDEMA_OPTIONS,
	ENGAGEMENT_OPTIONS,
	hasFormHypertension,
	isFormDipstickPositive,
	type PregnancyVisitFormValues,
	PRESENTATION_OPTIONS,
	toDateTimeLocalString,
	type VisitMode,
} from './pregnancyVisitFormUtils';
import './styles.scss';

export const PregnancyVisitFormActivity: FC = () => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();
	const navigate = useNavigate();
	const { id, visitId } = useParams<{ id: string; visitId?: string }>();

	const pregnancyId = Number(id);
	const parsedVisitId = visitId ? Number(visitId) : undefined;
	const isEditMode = parsedVisitId !== undefined && !Number.isNaN(parsedVisitId);

	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const detailState = useAppSelector((state) => state.pregnancies.detail);
	const deliveryState = useAppSelector((state) => state.pregnancies.delivery);
	const visitDetailState = useAppSelector(
		(state) => state.pregnancies.visitDetail,
	);
	const typologiesState = useAppSelector(
		(state) => state.pregnancies.visitTypologies,
	);
	const createState = useAppSelector((state) => state.pregnancies.createVisit);
	const updateState = useAppSelector((state) => state.pregnancies.updateVisit);

	const [mode, setMode] = useState<VisitMode>('PRENATAL');
	const [values, setValues] = useState<PregnancyVisitFormValues>(() =>
		buildInitialVisitFormValues(),
	);
	const [initialized, setInitialized] = useState(false);
	const [validationError, setValidationError] = useState<string | null>(null);
	const [openCancelDialog, setOpenCancelDialog] = useState(false);

	useEffect(() => {
		if (!Number.isNaN(pregnancyId) && pregnancyId > 0) {
			dispatch(getPregnancyById(pregnancyId));
			dispatch(getPregnancyDelivery(pregnancyId));
			dispatch(getVisitTypologies());
			if (isEditMode && parsedVisitId) {
				dispatch(
					getPregnancyVisitById({ id: pregnancyId, visitId: parsedVisitId }),
				);
			}
		}
		return () => {
			dispatch(getPregnancyVisitByIdReset());
			dispatch(createPregnancyVisitReset());
			dispatch(updatePregnancyVisitReset());
		};
	}, [dispatch, pregnancyId, isEditMode, parsedVisitId]);

	const pregnancy = detailState.data;
	const delivery =
		deliveryState.data?.pregnancyId === pregnancyId
			? deliveryState.data
			: null;
	const existingVisit = visitDetailState.data;
	const typologies = typologiesState.data ?? [];

	const isPregnancyCompleted =
		(pregnancy?.status ?? '').toUpperCase() === 'COMPLETED';
	const canPostnatal =
		isPregnancyCompleted || (isEditMode && Boolean(existingVisit?.postnatal));

	useEffect(() => {
		if (!canPostnatal && mode === 'POSTNATAL') {
			setMode('PRENATAL');
		}
	}, [canPostnatal, mode]);

	useEffect(() => {
		if (initialized) return;
		if (isEditMode) {
			if (visitDetailState.status === 'SUCCESS' && existingVisit) {
				setValues(buildInitialVisitFormValues(existingVisit));
				setMode(existingVisit.postnatal ? 'POSTNATAL' : 'PRENATAL');
				setInitialized(true);
			}
		} else if (
			typologiesState.status !== 'LOADING' &&
			detailState.status !== 'LOADING'
		) {
			const defaultCode = typologies[0]?.code ?? '';
			setValues((prev) => ({
				...prev,
				visitTypeCode: prev.visitTypeCode || defaultCode,
			}));
			if (isPregnancyCompleted) {
				setMode('POSTNATAL');
			}
			if (
				typologiesState.status === 'SUCCESS' ||
				typologiesState.status === 'FAIL'
			) {
				setInitialized(true);
			}
		}
	}, [
		initialized,
		isEditMode,
		visitDetailState.status,
		existingVisit,
		typologiesState.status,
		detailState.status,
		typologies,
		isPregnancyCompleted,
	]);

	const saveState = isEditMode ? updateState : createState;

	const handleConfirmSuccess = () => {
		dispatch(createPregnancyVisitReset());
		dispatch(updatePregnancyVisitReset());
		navigate(`${PATHS.maternity_pregnancies}/${pregnancyId}`, {
			replace: true,
		});
	};

	const handleConfirmCancel = () => {
		setOpenCancelDialog(false);
		navigate(`${PATHS.maternity_pregnancies}/${pregnancyId}`);
	};

	const breadcrumbMap = useMemo(
		() => ({
			[t('nav.maternity')]: PATHS.maternity,
			[`#${id ?? ''}`]: `${PATHS.maternity_pregnancies}/${id ?? ''}`,
			[isEditMode
				? t('maternity.visit_form.edit_title')
				: t('maternity.visit_form.new_title')]: `${PATHS.maternity_pregnancies}/${id ?? ''}/visits/new`,
		}),
		[t, id, isEditMode],
	);

	const ga = useMemo(
		() => computeVisitGestationalAge(pregnancy?.lmp, values.visitDate),
		[pregnancy?.lmp, values.visitDate],
	);

	const daysSinceDelivery = useMemo(
		() => computeDaysSinceDelivery(delivery?.deliveryDate, values.visitDate),
		[delivery?.deliveryDate, values.visitDate],
	);

	const hypertension = useMemo(
		() => hasFormHypertension(values.systolicBP, values.diastolicBP),
		[values.systolicBP, values.diastolicBP],
	);

	const proteinPositive = isFormDipstickPositive(values.urineProtein);
	const glucosePositive = isFormDipstickPositive(values.urineGlucose);

	const maxDateTime = useMemo(() => toDateTimeLocalString(new Date()), []);

	const updateField = <K extends keyof PregnancyVisitFormValues>(
		field: K,
		value: PregnancyVisitFormValues[K],
	) => {
		setValidationError(null);
		setValues((prev) => ({ ...prev, [field]: value }));
	};

	const applyAppointmentOffset = (days: number) => {
		updateField(
			'nextAppointmentDate',
			addDaysToDateInput(values.visitDate, days),
		);
	};

	const activeAppointmentOffset = useMemo(() => {
		for (const days of [7, 14, 28]) {
			if (
				values.nextAppointmentDate &&
				values.nextAppointmentDate === addDaysToDateInput(values.visitDate, days)
			) {
				return days;
			}
		}
		return null;
	}, [values.visitDate, values.nextAppointmentDate]);

	const handleSubmit = (e: FormEvent) => {
		e.preventDefault();
		setValidationError(null);

		if (!values.visitDate) {
			setValidationError(t('maternity.visit_form.errors.visit_date_required'));
			return;
		}
		const chosenDate = new Date(values.visitDate);
		if (chosenDate.getTime() > Date.now()) {
			setValidationError(t('maternity.visit_form.errors.visit_date_future'));
			return;
		}
		if (pregnancy?.date) {
			const regIso = extractIsoDate(pregnancy.date);
			const visitIso = extractIsoDate(values.visitDate);
			if (regIso && visitIso && visitIso < regIso) {
				setValidationError(
					t('maternity.visit_form.errors.visit_date_before_pregnancy'),
				);
				return;
			}
		}
		if (!values.visitTypeCode) {
			setValidationError(t('maternity.visit_form.errors.typology_required'));
			return;
		}

		const payload = buildVisitPayload(
			values,
			mode,
			pregnancyId,
			isEditMode ? parsedVisitId : undefined,
			existingVisit?.lock,
		);

		if (isEditMode && parsedVisitId) {
			dispatch(
				updatePregnancyVisit({
					id: pregnancyId,
					visitId: parsedVisitId,
					pregnancyVisitDTO: payload,
				}),
			);
		} else {
			dispatch(
				createPregnancyVisit({
					id: pregnancyId,
					pregnancyVisitDTO: payload,
				}),
			);
		}
	};

	const isLoading =
		detailState.status === 'LOADING' ||
		(isEditMode && visitDetailState.status === 'LOADING');

	const apiError =
		saveState.status === 'FAIL'
			? resolveApiErrorMessage(saveState.error, t)
			: null;

	const riskKey = (pregnancy?.riskLevel ?? 'LOW').toLowerCase();

	return (
		<div
			className="pregnancy-visit-form"
			data-cy="pregnancy-visit-form-activity"
		>
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={breadcrumbMap}
			/>

			<div className="pregnancy-visit-form__background">
				<div className="pregnancy-visit-form__content">
					{isLoading ? (
						<div className="pregnancy-visit-form__loading">
							<CircularProgress size={32} />
						</div>
					) : (
						<form
							onSubmit={handleSubmit}
							className="pregnancy-visit-form__form"
							noValidate
						>
							{/* Header */}
							<div className="pregnancy-visit-form__header">
								<div className="pregnancy-visit-form__header-left">
									<button
										type="button"
										className="pregnancy-visit-form__back-btn"
										onClick={() => setOpenCancelDialog(true)}
										aria-label={t('common.back')}
										data-cy="visit-form-back"
									>
										<ArrowBackIosNewIcon fontSize="small" />
									</button>
									<div>
										<h1
											className="pregnancy-visit-form__title"
											data-cy="visit-form-title"
										>
											{isEditMode
												? t('maternity.visit_form.edit_title')
												: t('maternity.visit_form.new_title')}
										</h1>
										{pregnancy && (
											<p className="pregnancy-visit-form__subtitle">
												{pregnancy.patientName} ·{' '}
												{t('maternity.visit_form.subtitle_meta', {
													id: pregnancy.id,
													g: pregnancy.gravidity ?? 0,
													p: pregnancy.parity ?? 0,
													risk: t(`maternity.details.risk_badge.${riskKey}`),
												})}
											</p>
										)}
									</div>
								</div>

								<div
									className="pregnancy-visit-form__mode-toggle"
									role="tablist"
								>
									<button
										type="button"
										role="tab"
										aria-selected={mode === 'PRENATAL'}
										data-cy="visit-mode-prenatal"
										className={`pregnancy-visit-form__mode-btn ${
											mode === 'PRENATAL'
												? 'pregnancy-visit-form__mode-btn--active'
												: ''
										}`}
										onClick={() => setMode('PRENATAL')}
									>
										{t('maternity.details.visits.prenatal')}
									</button>
									<button
										type="button"
										role="tab"
										aria-selected={mode === 'POSTNATAL'}
										data-cy="visit-mode-postnatal"
										disabled={!canPostnatal}
										title={
											!canPostnatal
												? t('maternity.visit_form.postnatal_only_completed')
												: undefined
										}
										className={`pregnancy-visit-form__mode-btn ${
											mode === 'POSTNATAL'
												? 'pregnancy-visit-form__mode-btn--active'
												: ''
										}`}
										onClick={() => {
											if (canPostnatal) {
												setMode('POSTNATAL');
											}
										}}
									>
										{t('maternity.details.visits.postnatal')}
									</button>
								</div>
							</div>

							{(validationError || apiError) && (
								<InfoBox
									type="error"
									message={validationError || apiError || ''}
								/>
							)}

							{/* 1. Visit information */}
							<section className="pregnancy-visit-form__card">
								<h2 className="pregnancy-visit-form__section-title">
									{t('maternity.visit_form.sections.visit_info')}
								</h2>
								<div className="pregnancy-visit-form__grid-3">
									<TextField
										id="visitDate"
										type="datetime-local"
										required
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.visit_form.fields.visit_date')}
										value={values.visitDate}
										onChange={(e) => updateField('visitDate', e.target.value)}
										slotProps={{
											htmlInput: {
												max: maxDateTime,
												'data-cy': 'visit-date-input',
											},
											inputLabel: { shrink: true },
										}}
									/>

									<TextField
										id="visitTypeCode"
										select
										required
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.visit_form.fields.typology')}
										value={values.visitTypeCode}
										onChange={(e) =>
											updateField('visitTypeCode', e.target.value)
										}
										slotProps={{
											select: { native: true },
											htmlInput: { 'data-cy': 'visit-typology-select' },
											inputLabel: { shrink: true },
										}}
									>
										<option value="">
											{t('maternity.visit_form.placeholders.select_typology')}
										</option>
										{typologies.map((tp) => (
											<option key={tp.code} value={tp.code}>
												{tp.description}
											</option>
										))}
									</TextField>

									<TextField
										fullWidth
										size="small"
										variant="outlined"
										label={
											mode === 'PRENATAL'
												? t('maternity.details.gestational_age')
												: t('maternity.visit_form.fields.days_since_delivery')
										}
										value={
											mode === 'PRENATAL'
												? ga
													? t('maternity.visit_form.ga_from_lmp', {
															weeks: ga.weeks,
															days: ga.days,
														})
													: '—'
												: daysSinceDelivery !== null
													? t('maternity.visit_form.days_count', {
															count: daysSinceDelivery,
														})
													: '—'
										}
										slotProps={{
											htmlInput: {
												readOnly: true,
												'data-cy': 'visit-ga-readonly',
											},
											inputLabel: { shrink: true },
										}}
									/>
								</div>
							</section>

							{/* 2. Mother */}
							<section className="pregnancy-visit-form__card">
								<h2 className="pregnancy-visit-form__section-title">
									{t('maternity.visit_form.sections.mother')}
								</h2>
								<div className="pregnancy-visit-form__grid-4">
									<TextField
										id="maternalWeight"
										type="number"
										fullWidth
										size="small"
										variant="outlined"
										label={`${t('maternity.visit_form.fields.weight')} (kg)`}
										value={values.maternalWeight}
										onChange={(e) =>
											updateField('maternalWeight', e.target.value)
										}
										slotProps={{
											htmlInput: {
												step: '0.1',
												min: '0',
												'data-cy': 'visit-weight-input',
											},
										}}
									/>

									<TextField
										id="systolicBP"
										type="number"
										fullWidth
										size="small"
										variant="outlined"
										error={hypertension}
										label={`${t('maternity.visit_form.fields.bp_systolic')} (mmHg)`}
										value={values.systolicBP}
										onChange={(e) => updateField('systolicBP', e.target.value)}
										slotProps={{
											htmlInput: {
												min: '0',
												'data-cy': 'visit-systolic-input',
											},
										}}
									/>

									<TextField
										id="diastolicBP"
										type="number"
										fullWidth
										size="small"
										variant="outlined"
										error={hypertension}
										label={`${t('maternity.visit_form.fields.bp_diastolic')} (mmHg)`}
										value={values.diastolicBP}
										onChange={(e) => updateField('diastolicBP', e.target.value)}
										slotProps={{
											htmlInput: {
												min: '0',
												'data-cy': 'visit-diastolic-input',
											},
										}}
									/>

									<TextField
										id="temperature"
										type="number"
										fullWidth
										size="small"
										variant="outlined"
										label={`${t('maternity.visit_form.fields.temperature')} (°C)`}
										value={values.temperature}
										onChange={(e) => updateField('temperature', e.target.value)}
										slotProps={{
											htmlInput: {
												step: '0.1',
												min: '30',
												max: '45',
												'data-cy': 'visit-temperature-input',
											},
										}}
									/>
								</div>

								{hypertension && (
									<div
										className="pregnancy-visit-form__hypertension-alert"
										role="alert"
										data-cy="visit-hypertension-alert"
									>
										<strong>
											{t('maternity.visit_form.hypertension_title')}:
										</strong>{' '}
										{t('maternity.visit_form.hypertension_desc')}
									</div>
								)}

								<div className="pregnancy-visit-form__grid-4 pregnancy-visit-form__mt">
									<TextField
										id="edemaPresence"
										select
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.visit_form.fields.oedema')}
										value={values.edemaPresence}
										onChange={(e) =>
											updateField('edemaPresence', e.target.value)
										}
										slotProps={{
											select: { native: true },
											htmlInput: { 'data-cy': 'visit-edema-select' },
											inputLabel: { shrink: true },
										}}
									>
										<option value="">—</option>
										{EDEMA_OPTIONS.map((opt) => (
											<option key={opt} value={opt}>
												{t(`maternity.visit_form.edema.${opt.toLowerCase()}`)}
											</option>
										))}
									</TextField>

									<TextField
										id="conjunctivaStatus"
										select
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.visit_form.fields.conjunctiva')}
										value={values.conjunctivaStatus}
										onChange={(e) =>
											updateField('conjunctivaStatus', e.target.value)
										}
										slotProps={{
											select: { native: true },
											inputLabel: { shrink: true },
										}}
									>
										<option value="">—</option>
										{CONJUNCTIVA_OPTIONS.map((opt) => (
											<option key={opt} value={opt}>
												{t(
													`maternity.visit_form.conjunctiva.${opt.toLowerCase()}`,
												)}
											</option>
										))}
									</TextField>

									<TextField
										id="lowerLimbs"
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.visit_form.fields.lower_limbs')}
										value={values.lowerLimbs}
										onChange={(e) => updateField('lowerLimbs', e.target.value)}
									/>

									<TextField
										id="breasts"
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.visit_form.fields.breasts')}
										value={values.breasts}
										onChange={(e) => updateField('breasts', e.target.value)}
									/>
								</div>
							</section>

							{/* 3. Fetus (Prenatal) */}
							{mode === 'PRENATAL' ? (
								<section
									className="pregnancy-visit-form__card"
									data-cy="visit-fetus-section"
								>
									<h2 className="pregnancy-visit-form__section-title">
										{t('maternity.visit_form.sections.fetus')}
									</h2>
									<div className="pregnancy-visit-form__grid-4">
										<TextField
											id="fundalHeight"
											type="number"
											fullWidth
											size="small"
											variant="outlined"
											label={`${t('maternity.visit_form.fields.fundal_height')} (cm)`}
											value={values.fundalHeight}
											onChange={(e) =>
												updateField('fundalHeight', e.target.value)
											}
											helperText={
												ga && ga.weeks >= 12
													? t('maternity.visit_form.hints.expected_fh', {
															min: Math.max(0, ga.weeks - 2),
															max: ga.weeks + 2,
														})
													: undefined
											}
											slotProps={{
												htmlInput: {
													step: '0.5',
													min: '0',
													'data-cy': 'visit-fundal-height-input',
												},
											}}
										/>

										<TextField
											id="abdominalCircumference"
											type="number"
											fullWidth
											size="small"
											variant="outlined"
											label={`${t('maternity.visit_form.fields.abdominal_circ')} (cm)`}
											value={values.abdominalCircumference}
											onChange={(e) =>
												updateField('abdominalCircumference', e.target.value)
											}
											slotProps={{
												htmlInput: { step: '0.5', min: '0' },
											}}
										/>

										<TextField
											id="fetalHeartRate"
											type="number"
											fullWidth
											size="small"
											variant="outlined"
											label={`${t('maternity.visit_form.fields.fetal_heart_rate')} (bpm)`}
											value={values.fetalHeartRate}
											onChange={(e) =>
												updateField('fetalHeartRate', e.target.value)
											}
											helperText={t('maternity.visit_form.hints.normal_fhr')}
											slotProps={{
												htmlInput: {
													min: '0',
													'data-cy': 'visit-fhr-input',
												},
											}}
										/>

										<TextField
											id="cephalicEngagement"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t(
												'maternity.visit_form.fields.cephalic_engagement',
											)}
											value={values.cephalicEngagement}
											onChange={(e) =>
												updateField('cephalicEngagement', e.target.value)
											}
											slotProps={{
												select: { native: true },
												inputLabel: { shrink: true },
											}}
										>
											<option value="">—</option>
											{ENGAGEMENT_OPTIONS.map((opt) => (
												<option key={opt} value={opt}>
													{t(
														`maternity.visit_form.engagement.${opt.toLowerCase().replace(/\s+/g, '_')}`,
													)}
												</option>
											))}
										</TextField>
									</div>

									<div className="pregnancy-visit-form__mt">
										<TextField
											id="fetalPresentation"
											select
											fullWidth
											size="small"
											variant="outlined"
											label={t(
												'maternity.visit_form.fields.fetal_presentation',
											)}
											value={values.fetalPresentation}
											onChange={(e) =>
												updateField('fetalPresentation', e.target.value)
											}
											slotProps={{
												select: { native: true },
												htmlInput: { 'data-cy': 'visit-presentation-select' },
												inputLabel: { shrink: true },
											}}
										>
											<option value="">—</option>
											{PRESENTATION_OPTIONS.map((opt) => (
												<option key={opt} value={opt}>
													{t(
														`maternity.visit_form.presentation.${opt.toLowerCase()}`,
													)}
												</option>
											))}
										</TextField>
									</div>
								</section>
							) : null}

							{/* 4. Examination and tests */}
							<section className="pregnancy-visit-form__card">
								<h2 className="pregnancy-visit-form__section-title">
									{t('maternity.visit_form.sections.examination')}
								</h2>
								<div className="pregnancy-visit-form__grid-3">
									<TextField
										id="urineProtein"
										select
										fullWidth
										size="small"
										variant="outlined"
										error={proteinPositive}
										label={t('maternity.visit_form.fields.urine_protein')}
										value={values.urineProtein}
										onChange={(e) =>
											updateField('urineProtein', e.target.value)
										}
										slotProps={{
											select: { native: true },
											htmlInput: { 'data-cy': 'visit-urine-protein-select' },
											inputLabel: { shrink: true },
										}}
									>
										<option value="">—</option>
										{DIPSTICK_OPTIONS.map((opt) => (
											<option key={opt} value={opt}>
												{opt === '-'
													? t('maternity.visit_form.dipstick_negative')
													: opt}
											</option>
										))}
									</TextField>

									<TextField
										id="urineGlucose"
										select
										fullWidth
										size="small"
										variant="outlined"
										error={glucosePositive}
										label={t('maternity.visit_form.fields.urine_glucose')}
										value={values.urineGlucose}
										onChange={(e) =>
											updateField('urineGlucose', e.target.value)
										}
										slotProps={{
											select: { native: true },
											htmlInput: { 'data-cy': 'visit-urine-glucose-select' },
											inputLabel: { shrink: true },
										}}
									>
										<option value="">—</option>
										{DIPSTICK_OPTIONS.map((opt) => (
											<option key={opt} value={opt}>
												{opt === '-'
													? t('maternity.visit_form.dipstick_negative')
													: opt}
											</option>
										))}
									</TextField>

									<TextField
										id="vaginalExam"
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.visit_form.fields.vaginal_exam')}
										placeholder={t(
											'maternity.visit_form.placeholders.vaginal_exam',
										)}
										value={values.vaginalExam}
										onChange={(e) => updateField('vaginalExam', e.target.value)}
									/>
								</div>
							</section>

							{/* 5. Plan */}
							<section className="pregnancy-visit-form__card">
								<h2 className="pregnancy-visit-form__section-title">
									{t('maternity.visit_form.sections.plan')}
								</h2>
								<div className="pregnancy-visit-form__grid-2">
									<div>
										<TextField
											id="nextAppointmentDate"
											type="date"
											fullWidth
											size="small"
											variant="outlined"
											label={t('maternity.details.next_appointment')}
											value={values.nextAppointmentDate}
											onChange={(e) =>
												updateField('nextAppointmentDate', e.target.value)
											}
											slotProps={{
												htmlInput: {
													'data-cy': 'visit-next-appointment-input',
												},
												inputLabel: { shrink: true },
											}}
										/>
										<div className="pregnancy-visit-form__pills pregnancy-visit-form__mt-sm">
											{[
												{ days: 7, key: 'plus_1w' },
												{ days: 14, key: 'plus_2w' },
												{ days: 28, key: 'plus_4w' },
											].map((preset) => (
												<button
													key={preset.days}
													type="button"
													className={`pregnancy-visit-form__pill ${
														activeAppointmentOffset === preset.days
															? 'pregnancy-visit-form__pill--active'
															: ''
													}`}
													onClick={() => applyAppointmentOffset(preset.days)}
												>
													{t(`maternity.visit_form.presets.${preset.key}`)}
												</button>
											))}
										</div>
									</div>

									<TextField
										id="clinicalNotes"
										multiline
										rows={4}
										fullWidth
										size="small"
										variant="outlined"
										label={t('maternity.visit_form.fields.clinical_notes')}
										value={values.clinicalNotes}
										onChange={(e) =>
											updateField('clinicalNotes', e.target.value)
										}
										slotProps={{
											htmlInput: { 'data-cy': 'visit-clinical-notes-input' },
										}}
									/>
								</div>
							</section>

							{/* Footer Actions */}
							<div className="pregnancy-visit-form__actions">
								<Button
									type="button"
									variant="outlined"
									className="pregnancy-visit-form__cancel-btn"
									onClick={() => setOpenCancelDialog(true)}
									dataCy="visit-form-cancel"
								>
									{t('common.cancel')}
								</Button>
								<Button
									type="submit"
									variant="contained"
									color="primary"
									className="pregnancy-visit-form__save-btn"
									disabled={saveState.status === 'LOADING'}
									dataCy="visit-form-save"
								>
									{saveState.status === 'LOADING'
										? t('common.saving')
										: t('maternity.visit_form.save_visit')}
								</Button>
							</div>

							<ConfirmationDialog
								isOpen={saveState.status === 'SUCCESS'}
								title={
									isEditMode
										? t('maternity.visit_form.visit_updated')
										: t('maternity.visit_form.visit_created')
								}
								icon={checkIcon}
								info={
									isEditMode
										? t('maternity.visit_form.update_success')
										: t('maternity.visit_form.create_success')
								}
								primaryButtonLabel={t('common.ok')}
								handlePrimaryButtonClick={handleConfirmSuccess}
								handleSecondaryButtonClick={() => ({})}
							/>

							<ConfirmationDialog
								isOpen={openCancelDialog}
								title={t('maternity.visit_form.cancel_title')}
								icon={warningIcon}
								info={t('maternity.visit_form.cancel_confirm')}
								primaryButtonLabel={t('common.ok')}
								secondaryButtonLabel={t('common.cancel')}
								handlePrimaryButtonClick={handleConfirmCancel}
								handleSecondaryButtonClick={() => setOpenCancelDialog(false)}
							/>
						</form>
					)}
				</div>
			</div>

			<Footer />
		</div>
	);
};

export default PregnancyVisitFormActivity;
