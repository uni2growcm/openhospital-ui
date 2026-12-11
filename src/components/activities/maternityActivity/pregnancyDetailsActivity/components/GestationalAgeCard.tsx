import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { PregnancyDTO, PregnancyVisitDTO } from '../../../../../generated';
import {
	computeGestationalAgeFromLmp,
	extractIsoDate,
	formatDate,
	getGestationalProgressPercent,
} from '../../pregnanciesActivity/pregnancyUtils';
import {
	getDaysToEdd,
	getTrimester,
	isPostnatalVisit,
} from '../pregnancyDetailsUtils';

interface IGestationalAgeCardProps {
	pregnancy: PregnancyDTO;
	visits: PregnancyVisitDTO[];
}

export const GestationalAgeCard: FC<IGestationalAgeCardProps> = ({
	pregnancy,
	visits,
}) => {
	const { t } = useTranslation();

	const lmpIso = extractIsoDate(pregnancy.lmp);
	const eddLmpIso = extractIsoDate(pregnancy.eddLmp);
	const eddScanIso = extractIsoDate(pregnancy.eddScan);
	const activeEddIso = eddScanIso || eddLmpIso;

	const statusLower = (pregnancy.status ?? '').toLowerCase();
	const isCompleted = statusLower.includes('completed');
	const isTerminated = statusLower.includes('terminated');

	const { weeks, days } = computeGestationalAgeFromLmp(lmpIso);
	const trimester = getTrimester(weeks);
	const daysToEdd = getDaysToEdd(activeEddIso);
	const progress =
		isCompleted || isTerminated
			? 100
			: getGestationalProgressPercent(weeks, days);

	const prenatalCount = visits.filter((v) => !isPostnatalVisit(v)).length;
	const postnatalCount = visits.filter((v) => isPostnatalVisit(v)).length;

	const latestNextAppointment =
		pregnancy.nextVisitDate ||
		visits
			.map((v) => v.nextAppointmentDate)
			.filter((d): d is string => Boolean(d))
			.sort()
			.pop();

	const renderEddSubtitle = () => {
		if (isCompleted) {
			return `${t('maternity.outcome.delivered')}${
				pregnancy.outcomeDate
					? ` ${formatDate(extractIsoDate(pregnancy.outcomeDate))}`
					: ''
			}`;
		}
		if (isTerminated) {
			return `${t('maternity.outcome.miscarriage')}${
				pregnancy.outcomeDate
					? ` ${formatDate(extractIsoDate(pregnancy.outcomeDate))}`
					: ''
			}`;
		}
		const trimesterLabel = t(`maternity.details.trimester.${trimester}`);
		if (daysToEdd === null) {
			return trimesterLabel;
		}
		if (daysToEdd > 0) {
			return `${trimesterLabel} · ${t('maternity.details.days_to_edd', { count: daysToEdd })}`;
		}
		if (daysToEdd === 0) {
			return `${trimesterLabel} · ${t('maternity.details.due_today')}`;
		}
		return `${trimesterLabel} · ${t('maternity.details.days_past_edd', { count: Math.abs(daysToEdd) })}`;
	};

	const renderVisitsSummary = () => {
		if (postnatalCount > 0 && prenatalCount > 0) {
			return `${prenatalCount} ${t('maternity.details.visits.prenatal_short')} · ${postnatalCount} ${t('maternity.details.visits.postnatal_short')}`;
		}
		if (postnatalCount > 0) {
			return `${postnatalCount} ${t('maternity.details.visits.postnatal_short')}`;
		}
		return `${prenatalCount} ${t('maternity.details.visits.prenatal_short')}`;
	};

	return (
		<section
			className="pregnancy-details__card pregnancy-details__ga-card"
			data-cy="pregnancy-details-ga-card"
		>
			<div className="pregnancy-details__ga-top">
				<div className="pregnancy-details__ga-metric">
					<span className="pregnancy-details__label">
						{t('maternity.details.gestational_age')}
					</span>
					<div className="pregnancy-details__ga-value">
						{weeks}
						<span className="pregnancy-details__ga-unit">
							{t('maternity.table.weeks_short')}
						</span>{' '}
						{days}
						<span className="pregnancy-details__ga-unit">
							{t('maternity.table.days_short')}
						</span>
					</div>
					<span className="pregnancy-details__ga-sub">
						{renderEddSubtitle()}
					</span>
				</div>

				<div className="pregnancy-details__trimester-wrap">
					<div className="pregnancy-details__trimester-bar">
						<div
							className={`pregnancy-details__trimester-fill ${
								isCompleted || isTerminated
									? 'pregnancy-details__trimester-fill--muted'
									: weeks >= 37
										? 'pregnancy-details__trimester-fill--danger'
										: ''
							}`}
							style={{ width: `${progress}%` }}
						/>
					</div>
					<div className="pregnancy-details__trimester-ticks">
						<span className="pregnancy-details__trimester-tick">
							{t('maternity.details.trimester.bar_1')}
						</span>
						<span className="pregnancy-details__trimester-tick">
							{t('maternity.details.trimester.bar_2')}
						</span>
						<span className="pregnancy-details__trimester-tick">
							{t('maternity.details.trimester.bar_3')}
						</span>
					</div>
				</div>
			</div>

			<div className="pregnancy-details__ga-summary">
				<div className="pregnancy-details__ga-item">
					<span className="pregnancy-details__label">
						{t('maternity.table.lmp')}
					</span>
					<strong className="pregnancy-details__ga-item-value">
						{formatDate(lmpIso)}
					</strong>
				</div>
				<div className="pregnancy-details__ga-item">
					<span className="pregnancy-details__label">
						{t('maternity.details.edd_from_lmp')}
					</span>
					<strong className="pregnancy-details__ga-item-value">
						{formatDate(eddLmpIso)}
					</strong>
				</div>
				<div className="pregnancy-details__ga-item">
					<span className="pregnancy-details__label">
						{t('maternity.details.edd_ultrasound')}
					</span>
					<strong className="pregnancy-details__ga-item-value">
						{formatDate(eddScanIso)}
					</strong>
				</div>
				<div className="pregnancy-details__ga-item">
					<span className="pregnancy-details__label">
						{t('maternity.details.visits_label')}
					</span>
					<strong className="pregnancy-details__ga-item-value">
						{renderVisitsSummary()}
					</strong>
				</div>
				<div className="pregnancy-details__ga-item">
					<span className="pregnancy-details__label">
						{t('maternity.details.next_appointment')}
					</span>
					<strong
						className={`pregnancy-details__ga-item-value ${
							latestNextAppointment ? 'pregnancy-details__text-danger' : ''
						}`}
					>
						{formatDate(extractIsoDate(latestNextAppointment))}
					</strong>
				</div>
			</div>
		</section>
	);
};

export default GestationalAgeCard;
