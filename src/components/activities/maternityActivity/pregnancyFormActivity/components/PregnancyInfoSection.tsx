import AccessTimeIcon from '@mui/icons-material/AccessTime';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import {
	PregnancyDTORiskLevelEnum,
	PregnancyDTOStatusEnum,
} from '../../../../../generated';
import {
	computeEddFromLmp,
	computeGestationalAge,
	formatDisplayDate,
	getCurrentDateIso,
	getCurrentDateTimeLocal,
} from '../pregnancyFormUtils';
import type { PregnancyFormValues } from '../types';

interface IPregnancyInfoSectionProps {
	values: PregnancyFormValues;
	lmpError?: string;
	onChange: <K extends keyof PregnancyFormValues>(
		field: K,
		value: PregnancyFormValues[K],
	) => void;
}

const RISK_OPTIONS: { value: PregnancyDTORiskLevelEnum; labelKey: string }[] = [
	{ value: PregnancyDTORiskLevelEnum.Low, labelKey: 'maternity.risk.low' },
	{ value: PregnancyDTORiskLevelEnum.Medium, labelKey: 'maternity.risk.medium' },
	{ value: PregnancyDTORiskLevelEnum.High, labelKey: 'maternity.risk.high' },
];

const STATUS_OPTIONS: { value: PregnancyDTOStatusEnum; labelKey: string }[] = [
	{
		value: PregnancyDTOStatusEnum.Ongoing,
		labelKey: 'maternity.status.ongoing',
	},
	{
		value: PregnancyDTOStatusEnum.Completed,
		labelKey: 'maternity.status.completed',
	},
	{
		value: PregnancyDTOStatusEnum.Terminated,
		labelKey: 'maternity.status.terminated',
	},
];

export const PregnancyInfoSection: FC<IPregnancyInfoSectionProps> = ({
	values,
	lmpError,
	onChange,
}) => {
	const { t } = useTranslation();

	const todayIso = getCurrentDateIso();
	const nowDateTimeLocal = getCurrentDateTimeLocal();
	const eddFromLmp = computeEddFromLmp(values.lmp);
	const gestationalAge = computeGestationalAge(values.lmp);

	const getTrimesterLabel = (trimester: 1 | 2 | 3) => {
		if (trimester === 1) {
			return t('maternity.form.trimester_1');
		}
		if (trimester === 2) {
			return t('maternity.form.trimester_2');
		}
		return t('maternity.form.trimester_3');
	};

	return (
		<section
			className="pregnancy-form__card"
			data-cy="pregnancy-form-info-section"
		>
			<h2 className="pregnancy-form__section-title">
				2 - {t('maternity.form.section_pregnancy_info')}
			</h2>

			<div className="pregnancy-form__info-grid">
				<div className="pregnancy-form__field">
					<label htmlFor="pregnancy-registration-date">
						{t('maternity.form.registration_date')}
					</label>
					<input
						id="pregnancy-registration-date"
						type="datetime-local"
						data-cy="input-registration-date"
						max={nowDateTimeLocal}
						value={values.registrationDate}
						onChange={(e) => onChange('registrationDate', e.target.value)}
					/>
				</div>

				<div className="pregnancy-form__field">
					<label htmlFor="pregnancy-lmp">
						{t('maternity.form.lmp_label')}{' '}
						<span className="pregnancy-form__required">*</span>
					</label>
					<input
						id="pregnancy-lmp"
						type="date"
						data-cy="input-lmp"
						max={todayIso}
						className={lmpError ? 'pregnancy-form__input--error' : ''}
						value={values.lmp}
						onChange={(e) => onChange('lmp', e.target.value)}
					/>
					{lmpError && (
						<span className="pregnancy-form__field-error" data-cy="lmp-error">
							{lmpError}
						</span>
					)}
				</div>

				<div className="pregnancy-form__field">
					<span className="pregnancy-form__label">
						{t('maternity.form.edd_from_lmp')}
					</span>
					<div
						className="pregnancy-form__readonly-box"
						data-cy="display-edd-lmp"
					>
						<strong>{formatDisplayDate(eddFromLmp)}</strong>
						<span className="pregnancy-form__readonly-note">
							{t('maternity.form.edd_auto_note')}
						</span>
					</div>
				</div>

				<div className="pregnancy-form__field">
					<label htmlFor="pregnancy-edd-scan">
						{t('maternity.form.edd_from_ultrasound')}
					</label>
					<input
						id="pregnancy-edd-scan"
						type="date"
						data-cy="input-edd-scan"
						value={values.eddScan}
						onChange={(e) => onChange('eddScan', e.target.value)}
					/>
				</div>
			</div>

			{gestationalAge && (
				<div
					className="pregnancy-form__ga-banner"
					data-cy="gestational-age-banner"
				>
					<AccessTimeIcon fontSize="small" />
					<span>
						{t('maternity.form.gestational_age_today')}:{' '}
						<strong>
							{gestationalAge.weeks} {t('maternity.form.weeks')}{' '}
							{gestationalAge.days} {t('maternity.form.days')}
						</strong>{' '}
						· {getTrimesterLabel(gestationalAge.trimester)}
					</span>
				</div>
			)}

			<div className="pregnancy-form__pills-row">
				<div className="pregnancy-form__field">
					<label htmlFor="pregnancy-risk-level">
						{t('maternity.form.risk_level')}
					</label>
					<select
						id="pregnancy-risk-level"
						data-cy="select-risk-level"
						value={values.riskLevel}
						onChange={(e) =>
							onChange(
								'riskLevel',
								e.target.value as PregnancyDTORiskLevelEnum,
							)
						}
					>
						{RISK_OPTIONS.map((option) => (
							<option key={option.value} value={option.value}>
								{t(option.labelKey)}
							</option>
						))}
					</select>
				</div>

				<div className="pregnancy-form__field">
					<label htmlFor="pregnancy-status">
						{t('maternity.form.status')}
					</label>
					<select
						id="pregnancy-status"
						data-cy="select-status"
						value={values.status}
						onChange={(e) =>
							onChange('status', e.target.value as PregnancyDTOStatusEnum)
						}
					>
						{STATUS_OPTIONS.map((option) => (
							<option key={option.value} value={option.value}>
								{t(option.labelKey)}
							</option>
						))}
					</select>
				</div>
			</div>
		</section>
	);
};

export default PregnancyInfoSection;
