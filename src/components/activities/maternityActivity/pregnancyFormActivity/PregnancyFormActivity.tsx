import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { CircularProgress } from '@mui/material';
import { type FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { resolveApiErrorMessage } from '~/libraries/apiUtils/resolveApiErrorMessage';
import { useAppDispatch, useAppSelector } from '~/libraries/hooks/redux';
import checkIcon from '../../../../assets/check-icon.png';
import warningIcon from '../../../../assets/warning-icon.png';
import { PATHS } from '../../../../consts';
import {
	checkActivePregnancy,
	createPregnancy,
	getPregnancy,
	resetCurrentPregnancy,
	resetPregnancyFormState,
	updatePregnancy,
} from '../../../../state/pregnancies';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import Button from '../../../accessories/button/Button';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import InfoBox from '../../../accessories/infoBox/InfoBox';
import ObstetricHistorySection from './components/ObstetricHistorySection';
import PatientSection from './components/PatientSection';
import PatientSelectorModal from './components/PatientSelectorModal';
import PregnancyInfoSection from './components/PregnancyInfoSection';
import {
	getCurrentDateIso,
	getInitialFormValues,
	mapDtoToFormValues,
	mapFormValuesToDto,
} from './pregnancyFormUtils';
import './styles.scss';
import type { PregnancyFormValues, SelectedPatientInfo } from './types';

export const PregnancyFormActivity: FC = () => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();
	const navigate = useNavigate();
	const { id } = useParams<{ id?: string }>();

	const pregnancyId = id ? Number(id) : undefined;
	const isEditMode = pregnancyId !== undefined && !Number.isNaN(pregnancyId);

	const [values, setValues] = useState<PregnancyFormValues>(() =>
		getInitialFormValues(),
	);
	const [selectedPatient, setSelectedPatient] =
		useState<SelectedPatientInfo | null>(null);
	const [selectorOpen, setSelectorOpen] = useState(false);
	const [openCancelDialog, setOpenCancelDialog] = useState(false);
	const [validationErrors, setValidationErrors] = useState<{
		patient?: string;
		lmp?: string;
	}>({});

	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const currentState = useAppSelector((state) => state.pregnancies.current);
	const createState = useAppSelector((state) => state.pregnancies.create);
	const updateState = useAppSelector((state) => state.pregnancies.update);
	const hasActiveState = useAppSelector((state) => state.pregnancies.hasActive);

	useEffect(() => {
		dispatch(resetPregnancyFormState());
		if (isEditMode && pregnancyId !== undefined) {
			dispatch(getPregnancy(pregnancyId));
		} else {
			dispatch(resetCurrentPregnancy());
		}
		return () => {
			dispatch(resetPregnancyFormState());
			dispatch(resetCurrentPregnancy());
		};
	}, [dispatch, isEditMode, pregnancyId]);

	useEffect(() => {
		if (isEditMode && currentState.status === 'SUCCESS' && currentState.data) {
			const dto = currentState.data;
			setValues(mapDtoToFormValues(dto));
			if (dto.patientCode !== undefined) {
				setSelectedPatient({
					code: dto.patientCode,
					name: dto.patientName ?? `#${dto.patientCode}`,
					age: dto.patientAge,
					sex: dto.patientSex ?? 'F',
				});
			}
		}
	}, [isEditMode, currentState.status, currentState.data]);

	const isSaveSuccess =
		createState.status === 'SUCCESS' || updateState.status === 'SUCCESS';

	const handleConfirmSuccess = () => {
		dispatch(resetPregnancyFormState());
		navigate(PATHS.maternity_pregnancies);
	};

	const handleSelectPatient = (patient: SelectedPatientInfo) => {
		setSelectedPatient(patient);
		setValidationErrors((prev) => ({ ...prev, patient: undefined }));
		if (!isEditMode) {
			dispatch(checkActivePregnancy(patient.code));
		}
	};

	const handleFieldChange = <K extends keyof PregnancyFormValues>(
		field: K,
		value: PregnancyFormValues[K],
	) => {
		setValues((prev) => ({ ...prev, [field]: value }));
		if (field === 'lmp') {
			setValidationErrors((prev) => ({ ...prev, lmp: undefined }));
		}
	};

	const validate = (): boolean => {
		const errors: { patient?: string; lmp?: string } = {};
		if (!selectedPatient) {
			errors.patient = t('maternity.form.patient_required');
		}
		if (!values.lmp) {
			errors.lmp = t('maternity.form.lmp_required');
		} else if (values.lmp > getCurrentDateIso()) {
			errors.lmp = t('maternity.form.lmp_future_error');
		}
		setValidationErrors(errors);
		return Object.keys(errors).length === 0;
	};

	const handleSave = () => {
		if (!validate() || !selectedPatient) {
			return;
		}
		const dto = mapFormValuesToDto(
			values,
			selectedPatient.code,
			isEditMode ? pregnancyId : undefined,
			isEditMode ? currentState.data?.lock : undefined,
		);
		if (isEditMode && pregnancyId !== undefined) {
			dispatch(updatePregnancy({ id: pregnancyId, pregnancyDTO: dto }));
		} else {
			dispatch(createPregnancy(dto));
		}
	};

	const isSubmitting =
		createState.status === 'LOADING' || updateState.status === 'LOADING';
	const apiError =
		createState.status === 'FAIL'
			? createState.error
			: updateState.status === 'FAIL'
				? updateState.error
				: currentState.status === 'FAIL'
					? currentState.error
					: undefined;

	const pageTitle = isEditMode
		? t('maternity.form.edit_pregnancy')
		: t('maternity.new_pregnancy');

	const breadcrumbMap = {
		[t('nav.maternity')]: PATHS.maternity,
		[pageTitle]: isEditMode
			? PATHS.maternity_pregnancies_edit.replace(':id', String(pregnancyId))
			: PATHS.maternity_pregnancies_new,
	};

	return (
		<div data-cy="pregnancy-form-activity" className="pregnancy-form">
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={breadcrumbMap}
			/>
			<div className="pregnancy-form__background">
				<div className="pregnancy-form__content">
					<div className="pregnancy-form__container">
						<div className="pregnancy-form__topbar">
							<button
								type="button"
								className="pregnancy-form__back-btn"
								data-cy="pregnancy-form-back"
								aria-label={t('common.back')}
								onClick={() => setOpenCancelDialog(true)}
							>
								<ChevronLeftIcon fontSize="small" />
							</button>
							<h1
								className="pregnancy-form__title"
								data-cy="pregnancy-form-title"
							>
								{pageTitle}
							</h1>
						</div>

						{apiError && (
							<InfoBox
								type="error"
								message={resolveApiErrorMessage(apiError, t)}
							/>
						)}

						{isEditMode && currentState.status === 'LOADING' ? (
							<div className="pregnancy-form__loading">
								<CircularProgress />
							</div>
						) : (
							<>
								<PatientSection
									patient={selectedPatient}
									hasActivePregnancy={Boolean(hasActiveState.data)}
									isEditMode={isEditMode}
									error={validationErrors.patient}
									onOpenSelector={() => setSelectorOpen(true)}
								/>

								<PregnancyInfoSection
									values={values}
									lmpError={validationErrors.lmp}
									onChange={handleFieldChange}
								/>

								<ObstetricHistorySection
									values={values}
									onChange={handleFieldChange}
								/>

								<div className="pregnancy-form__footer-actions">
									<Button
										type="button"
										variant="outlined"
										dataCy="pregnancy-form-cancel"
										className="pregnancy-form__secondary-btn"
										disabled={isSubmitting}
										onClick={() => setOpenCancelDialog(true)}
									>
										{t('common.cancel')}
									</Button>
									<Button
										type="button"
										variant="contained"
										color="primary"
										dataCy="pregnancy-form-save"
										className="pregnancy-form__primary-btn"
										disabled={isSubmitting}
										onClick={handleSave}
									>
										{t('common.save')}
									</Button>
								</div>
							</>
						)}
					</div>
				</div>
			</div>

			<PatientSelectorModal
				open={selectorOpen}
				onClose={() => setSelectorOpen(false)}
				onSelect={handleSelectPatient}
			/>

			<ConfirmationDialog
				isOpen={isSaveSuccess}
				title={t('maternity.form.saved_title')}
				icon={checkIcon}
				info={t('maternity.form.saved_success')}
				primaryButtonLabel={t('common.ok')}
				handlePrimaryButtonClick={handleConfirmSuccess}
				handleSecondaryButtonClick={handleConfirmSuccess}
			/>

			<ConfirmationDialog
				isOpen={openCancelDialog}
				title={t('maternity.form.cancel_title')}
				icon={warningIcon}
				info={t('maternity.form.cancel_confirm')}
				primaryButtonLabel={t('common.ok')}
				secondaryButtonLabel={t('common.cancel')}
				handlePrimaryButtonClick={() => {
					setOpenCancelDialog(false);
					navigate(PATHS.maternity_pregnancies);
				}}
				handleSecondaryButtonClick={() => setOpenCancelDialog(false)}
			/>

			<Footer />
		</div>
	);
};

export default PregnancyFormActivity;
