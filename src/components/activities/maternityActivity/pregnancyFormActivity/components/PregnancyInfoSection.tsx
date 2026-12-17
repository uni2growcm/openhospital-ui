import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { TextField } from '@mui/material';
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
				<TextField
					id="pregnancy-registration-date"
					type="datetime-local"
					fullWidth
					size="small"
					variant="outlined"
					label={t('maternity.form.registration_date')}
					value={values.registrationDate}
					onChange={(e) => onChange('registrationDate', e.target.value)}
					slotProps={{
						htmlInput: {
							max: nowDateTimeLocal,
							'data-cy': 'input-registration-date',
						},
						inputLabel: { shrink: true },
					}}
				/>

				<TextField
					id="pregnancy-lmp"
					type="date"
					required
					fullWidth
					size="small"
					variant="outlined"
					label={t('maternity.form.lmp_label')}
					value={values.lmp}
					onChange={(e) => onChange('lmp', e.target.value)}
					error={Boolean(lmpError)}
					helperText={
						lmpError ? <span data-cy="lmp-error">{lmpError}</span> : undefined
					}
					slotProps={{
						htmlInput: {
							max: todayIso,
							'data-cy': 'input-lmp',
						},
						inputLabel: { shrink: true },
					}}
				/>

				<TextField
					fullWidth
					size="small"
					variant="outlined"
					label={t('maternity.form.edd_from_lmp')}
					value={formatDisplayDate(eddFromLmp)}
					helperText={t('maternity.form.edd_auto_note')}
					slotProps={{
						htmlInput: {
							readOnly: true,
							'data-cy': 'display-edd-lmp',
						},
						inputLabel: { shrink: true },
					}}
				/>

				<TextField
					id="pregnancy-edd-scan"
					type="date"
					fullWidth
					size="small"
					variant="outlined"
					label={t('maternity.form.edd_from_ultrasound')}
					value={values.eddScan}
					onChange={(e) => onChange('eddScan', e.target.value)}
					slotProps={{
						htmlInput: { 'data-cy': 'input-edd-scan' },
						inputLabel: { shrink: true },
					}}
				/>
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
				<TextField
					id="pregnancy-risk-level"
					select
					fullWidth
					size="small"
					variant="outlined"
					label={t('maternity.form.risk_level')}
					value={values.riskLevel}
					onChange={(e) =>
						onChange('riskLevel', e.target.value as PregnancyDTORiskLevelEnum)
					}
					slotProps={{
						select: { native: true },
						htmlInput: { 'data-cy': 'select-risk-level' },
						inputLabel: { shrink: true },
					}}
				>
					{RISK_OPTIONS.map((option) => (
						<option key={option.value} value={option.value}>
							{t(option.labelKey)}
						</option>
					))}
				</TextField>

				<TextField
					id="pregnancy-status"
					select
					fullWidth
					size="small"
					variant="outlined"
					label={t('maternity.form.status')}
					value={values.status}
					onChange={(e) =>
						onChange('status', e.target.value as PregnancyDTOStatusEnum)
					}
					slotProps={{
						select: { native: true },
						htmlInput: { 'data-cy': 'select-status' },
						inputLabel: { shrink: true },
					}}
				>
					{STATUS_OPTIONS.map((option) => (
						<option key={option.value} value={option.value}>
							{t(option.labelKey)}
						</option>
					))}
				</TextField>
			</div>
		</section>
	);
};

export default PregnancyInfoSection;
