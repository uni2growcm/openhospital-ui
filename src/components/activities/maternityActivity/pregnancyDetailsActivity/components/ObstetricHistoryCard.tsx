import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { PregnancyDTO } from '../../../../../generated';
import { formatLastChildAge } from '../pregnancyDetailsUtils';

interface IObstetricHistoryCardProps {
	pregnancy: PregnancyDTO;
}

export const ObstetricHistoryCard: FC<IObstetricHistoryCardProps> = ({
	pregnancy,
}) => {
	const { t } = useTranslation();

	const lastChildAge = formatLastChildAge(
		pregnancy.lastChildYears,
		pregnancy.lastChildMonths,
		pregnancy.lastChildWeeks,
		pregnancy.lastChildDays,
		{
			y: t('maternity.details.units.years_short'),
			m: t('maternity.details.units.months_short'),
			w: t('maternity.table.weeks_short'),
			d: t('maternity.table.days_short'),
		},
	);

	const isBreastfeeding =
		(pregnancy.breastfeeding ?? '').toUpperCase() === 'Y' ||
		(pregnancy.breastfeeding ?? '').toLowerCase() === 'yes' ||
		(pregnancy.breastfeeding ?? '').toLowerCase() === 'true';

	const rows: { label: string; value: string | number }[] = [
		{
			label: t('maternity.details.obstetric.term_deliveries'),
			value: pregnancy.termDeliveries ?? 0,
		},
		{
			label: t('maternity.details.obstetric.preterm_deliveries'),
			value: pregnancy.pretermDeliveries ?? 0,
		},
		{
			label: t('maternity.details.obstetric.miscarriages'),
			value: pregnancy.miscarriages ?? 0,
		},
		{
			label: t('maternity.details.obstetric.stillbirths'),
			value: pregnancy.stillbirths ?? 0,
		},
		{
			label: t('maternity.details.obstetric.living_children'),
			value: pregnancy.livingChildren ?? 0,
		},
		{
			label: t('maternity.details.obstetric.deceased_children'),
			value: pregnancy.deceasedChildren ?? 0,
		},
		{
			label: t('maternity.details.obstetric.desired_children'),
			value: pregnancy.desiredChildren ?? 0,
		},
		{
			label: t('maternity.details.obstetric.last_child_age'),
			value: lastChildAge,
		},
		{
			label: t('maternity.details.obstetric.breastfeeding'),
			value: pregnancy.breastfeeding
				? isBreastfeeding
					? t('common.yes')
					: t('common.no')
				: '—',
		},
	];

	return (
		<section
			className="pregnancy-details__card pregnancy-details__obstetric-card"
			data-cy="pregnancy-details-obstetric-card"
		>
			<h2 className="pregnancy-details__card-title">
				{t('maternity.details.obstetric.title')}
			</h2>

			<div className="pregnancy-details__gp-grid">
				<div className="pregnancy-details__gp-box">
					<span className="pregnancy-details__gp-label">
						{t('maternity.details.obstetric.gravidity')}
					</span>
					<strong className="pregnancy-details__gp-value">
						G{pregnancy.gravidity ?? 0}
					</strong>
				</div>
				<div className="pregnancy-details__gp-box">
					<span className="pregnancy-details__gp-label">
						{t('maternity.details.obstetric.parity')}
					</span>
					<strong className="pregnancy-details__gp-value">
						P{pregnancy.parity ?? 0}
					</strong>
				</div>
			</div>

			<dl className="pregnancy-details__kv-list">
				{rows.map((row) => (
					<div key={row.label} className="pregnancy-details__kv-row">
						<dt>{row.label}</dt>
						<dd>{row.value}</dd>
					</div>
				))}
			</dl>
		</section>
	);
};

export default ObstetricHistoryCard;
