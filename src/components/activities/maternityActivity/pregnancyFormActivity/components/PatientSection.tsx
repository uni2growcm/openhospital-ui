import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../../accessories/button/Button';
import { getPatientInitials } from '../pregnancyFormUtils';
import type { SelectedPatientInfo } from '../types';

interface IPatientSectionProps {
	patient: SelectedPatientInfo | null;
	hasActivePregnancy: boolean;
	isEditMode: boolean;
	error?: string;
	onOpenSelector: () => void;
}

export const PatientSection: FC<IPatientSectionProps> = ({
	patient,
	hasActivePregnancy,
	isEditMode,
	error,
	onOpenSelector,
}) => {
	const { t } = useTranslation();

	return (
		<section
			className="pregnancy-form__card"
			data-cy="pregnancy-form-patient-section"
		>
			<h2 className="pregnancy-form__section-title">
				1 - {t('maternity.form.section_patient')}
			</h2>

			<div className="pregnancy-form__patient-row">
				{patient ? (
					<div className="pregnancy-form__patient-summary">
						<div className="pregnancy-form__avatar">
							{getPatientInitials(patient.name)}
						</div>
						<div className="pregnancy-form__patient-details">
							<strong data-cy="selected-patient-name">{patient.name}</strong>
							<span className="pregnancy-form__patient-meta">
								{t('common.code')} {patient.code} · {t('maternity.form.female')}
								{patient.age !== undefined
									? ` · ${patient.age} ${t('maternity.form.years')}`
									: ''}
								{' · '}
								{hasActivePregnancy && !isEditMode ? (
									<span
										className="pregnancy-form__active-warning"
										data-cy="active-pregnancy-warning"
									>
										{t('maternity.form.has_ongoing_pregnancy')}
									</span>
								) : (
									<span>{t('maternity.form.no_ongoing_pregnancy')}</span>
								)}
							</span>
						</div>
					</div>
				) : (
					<div className="pregnancy-form__patient-placeholder">
						{t('maternity.form.no_patient_selected')}
					</div>
				)}

				{!isEditMode && (
					<Button
						type="button"
						variant="outlined"
						dataCy="change-patient-button"
						className="pregnancy-form__secondary-btn pregnancy-form__select-patient-btn"
						onClick={onOpenSelector}
					>
						{patient
							? t('maternity.form.change_patient')
							: t('maternity.form.select_patient')}
					</Button>
				)}
			</div>

			{error && (
				<p className="pregnancy-form__field-error" data-cy="patient-error">
					{error}
				</p>
			)}

			<p className="pregnancy-form__helper-text">
				{t('maternity.form.patient_helper')}
			</p>
		</section>
	);
};

export default PatientSection;
