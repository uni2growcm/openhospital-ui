import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { PregnancyStats } from '../types';

interface IPregnancyKpiCardsProps {
	stats: PregnancyStats;
}

export const PregnancyKpiCards: FC<IPregnancyKpiCardsProps> = ({ stats }) => {
	const { t } = useTranslation();

	const dueDatesText =
		stats.dueIn14DaysDates.length > 0
			? `${t('maternity.table.edd')} ${stats.dueIn14DaysDates.join(
					` ${t('maternity.kpi.and')} `,
				)}`
			: '';

	return (
		<section data-cy="pregnancy-kpi-cards" className="pregnancies__kpi-grid">
			<div data-cy="kpi-ongoing" className="pregnancies__kpi-card">
				<span className="pregnancies__kpi-card__label">
					{t('maternity.kpi.ongoing_pregnancies')}
				</span>
				<span className="pregnancies__kpi-card__value">
					{stats.ongoingCount}
				</span>
			</div>

			<div data-cy="kpi-high-risk" className="pregnancies__kpi-card">
				<span className="pregnancies__kpi-card__label">
					{t('maternity.kpi.high_risk')}
				</span>
				<span className="pregnancies__kpi-card__value pregnancies__kpi-card__value--danger">
					{stats.highRiskCount}
				</span>
			</div>

			<div data-cy="kpi-due-soon" className="pregnancies__kpi-card">
				<span className="pregnancies__kpi-card__label">
					{t('maternity.kpi.due_in_14_days')}
				</span>
				<span className="pregnancies__kpi-card__value">
					{stats.dueIn14DaysCount}
				</span>
				{dueDatesText && (
					<span className="pregnancies__kpi-card__meta">{dueDatesText}</span>
				)}
			</div>

			<div data-cy="kpi-visits-week" className="pregnancies__kpi-card">
				<span className="pregnancies__kpi-card__label">
					{t('maternity.kpi.visits_this_week')}
				</span>
				<span className="pregnancies__kpi-card__value">
					{stats.visitsThisWeekCount}
				</span>
			</div>
		</section>
	);
};

export default PregnancyKpiCards;
