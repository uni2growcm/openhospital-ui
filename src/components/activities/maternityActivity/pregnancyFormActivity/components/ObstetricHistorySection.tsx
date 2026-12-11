import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { checkObstetricHistoryConsistency } from '../pregnancyFormUtils';
import type { PregnancyFormValues } from '../types';

interface IObstetricHistorySectionProps {
	values: PregnancyFormValues;
	onChange: <K extends keyof PregnancyFormValues>(
		field: K,
		value: PregnancyFormValues[K],
	) => void;
}

type CounterFieldKey =
	| 'gravidity'
	| 'parity'
	| 'miscarriages'
	| 'termDeliveries'
	| 'pretermDeliveries'
	| 'stillbirths'
	| 'livingChildren'
	| 'deceasedChildren'
	| 'desiredChildren';

const COUNTER_FIELDS: { key: CounterFieldKey; labelKey: string }[] = [
	{ key: 'gravidity', labelKey: 'maternity.form.gravidity' },
	{ key: 'parity', labelKey: 'maternity.form.parity' },
	{ key: 'miscarriages', labelKey: 'maternity.form.miscarriages' },
	{ key: 'termDeliveries', labelKey: 'maternity.form.term_deliveries' },
	{ key: 'pretermDeliveries', labelKey: 'maternity.form.preterm_deliveries' },
	{ key: 'stillbirths', labelKey: 'maternity.form.stillbirths' },
	{ key: 'livingChildren', labelKey: 'maternity.form.living_children' },
	{ key: 'deceasedChildren', labelKey: 'maternity.form.deceased_children' },
	{ key: 'desiredChildren', labelKey: 'maternity.form.desired_children' },
];

export const ObstetricHistorySection: FC<IObstetricHistorySectionProps> = ({
	values,
	onChange,
}) => {
	const { t } = useTranslation();

	const consistency = checkObstetricHistoryConsistency(values);

	const handleStep = (key: CounterFieldKey, delta: number) => {
		const next = Math.max(0, (values[key] ?? 0) + delta);
		onChange(key, next);
	};

	const handleNumberInput = (
		key:
			| 'lastChildYears'
			| 'lastChildMonths'
			| 'lastChildWeeks'
			| 'lastChildDays',
		raw: string,
	) => {
		const parsed = raw === '' ? 0 : Math.max(0, Number.parseInt(raw, 10) || 0);
		onChange(key, parsed);
	};

	return (
		<section
			className="pregnancy-form__card"
			data-cy="pregnancy-form-obstetric-section"
		>
			<div className="pregnancy-form__section-header">
				<h2 className="pregnancy-form__section-title">
					3 - {t('maternity.form.section_obstetric_history')}
				</h2>
				<span
					className="pregnancy-form__gp-badge"
					data-cy="obstetric-gp-badge"
				>
					G{values.gravidity} P{values.parity}
				</span>
			</div>

			<div className="pregnancy-form__counters-grid">
				{COUNTER_FIELDS.map((field) => (
					<div
						key={field.key}
						className="pregnancy-form__counter-card"
						data-cy={`counter-${field.key}`}
					>
						<span className="pregnancy-form__counter-label">
							{t(field.labelKey)}
						</span>
						<div className="pregnancy-form__stepper">
							<button
								type="button"
								className="pregnancy-form__step-btn"
								data-cy={`counter-${field.key}-dec`}
								aria-label={`${t('common.decrease')} ${t(field.labelKey)}`}
								disabled={values[field.key] <= 0}
								onClick={() => handleStep(field.key, -1)}
							>
								−
							</button>
							<span
								className="pregnancy-form__step-value"
								data-cy={`counter-${field.key}-val`}
							>
								{values[field.key]}
							</span>
							<button
								type="button"
								className="pregnancy-form__step-btn"
								data-cy={`counter-${field.key}-inc`}
								aria-label={`${t('common.increase')} ${t(field.labelKey)}`}
								onClick={() => handleStep(field.key, 1)}
							>
								+
							</button>
						</div>
					</div>
				))}
			</div>

			<p
				className={`pregnancy-form__consistency ${
					consistency.isConsistent
						? 'pregnancy-form__consistency--ok'
						: 'pregnancy-form__consistency--warn'
				}`}
				data-cy="obstetric-consistency-message"
			>
				{consistency.isConsistent
					? t('maternity.form.history_consistent')
					: t('maternity.form.history_inconsistent')}
			</p>

			<div className="pregnancy-form__bottom-row">
				<div className="pregnancy-form__pill-group">
					<span className="pregnancy-form__label">
						{t('maternity.form.currently_breastfeeding')}
					</span>
					<div className="pregnancy-form__pills">
						<button
							type="button"
							data-cy="breastfeeding-yes"
							className={`pregnancy-form__pill ${
								values.breastfeeding === 'Y'
									? 'pregnancy-form__pill--dark-active'
									: ''
							}`}
							onClick={() => onChange('breastfeeding', 'Y')}
						>
							{t('common.yes')}
						</button>
						<button
							type="button"
							data-cy="breastfeeding-no"
							className={`pregnancy-form__pill ${
								values.breastfeeding === 'N'
									? 'pregnancy-form__pill--dark-active'
									: ''
							}`}
							onClick={() => onChange('breastfeeding', 'N')}
						>
							{t('common.no')}
						</button>
					</div>
				</div>

				<div className="pregnancy-form__last-child">
					<span className="pregnancy-form__label">
						{t('maternity.form.age_of_last_child')}
					</span>
					<div className="pregnancy-form__last-child-grid">
						<div className="pregnancy-form__last-child-field">
							<input
								type="number"
								min={0}
								data-cy="input-last-child-years"
								value={values.lastChildYears}
								onChange={(e) =>
									handleNumberInput('lastChildYears', e.target.value)
								}
							/>
							<span>{t('maternity.form.years')}</span>
						</div>
						<div className="pregnancy-form__last-child-field">
							<input
								type="number"
								min={0}
								max={11}
								data-cy="input-last-child-months"
								value={values.lastChildMonths}
								onChange={(e) =>
									handleNumberInput('lastChildMonths', e.target.value)
								}
							/>
							<span>{t('maternity.form.months')}</span>
						</div>
						<div className="pregnancy-form__last-child-field">
							<input
								type="number"
								min={0}
								max={4}
								data-cy="input-last-child-weeks"
								value={values.lastChildWeeks}
								onChange={(e) =>
									handleNumberInput('lastChildWeeks', e.target.value)
								}
							/>
							<span>{t('maternity.form.weeks')}</span>
						</div>
						<div className="pregnancy-form__last-child-field">
							<input
								type="number"
								min={0}
								max={6}
								data-cy="input-last-child-days"
								value={values.lastChildDays}
								onChange={(e) =>
									handleNumberInput('lastChildDays', e.target.value)
								}
							/>
							<span>{t('maternity.form.days')}</span>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
};

export default ObstetricHistorySection;
