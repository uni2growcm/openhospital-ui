import type { FC } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PregnancyVisitDTO } from '../../../../../generated';
import {
	extractIsoDate,
	formatDate,
} from '../../pregnanciesActivity/pregnancyUtils';
import {
	filterVisitsByPhase,
	isHighBloodPressure,
	isPositiveFinding,
	isPostnatalVisit,
	parseGestationalAge,
	sortVisitsChronologically,
} from '../pregnancyDetailsUtils';
import type { VisitPhaseFilter } from '../types';

interface IPregnancyVisitsTableProps {
	visits: PregnancyVisitDTO[];
	lmpIso?: string;
	onEditVisit: (visit: PregnancyVisitDTO) => void;
	onDeleteVisit: (visit: PregnancyVisitDTO) => void;
}

const PHASE_FILTERS: { key: VisitPhaseFilter; labelKey: string }[] = [
	{ key: 'ALL', labelKey: 'maternity.filters.all' },
	{ key: 'PRENATAL', labelKey: 'maternity.details.visits.prenatal' },
	{ key: 'POSTNATAL', labelKey: 'maternity.details.visits.postnatal' },
];

export const PregnancyVisitsTable: FC<IPregnancyVisitsTableProps> = ({
	visits,
	lmpIso,
	onEditVisit,
	onDeleteVisit,
}) => {
	const { t } = useTranslation();
	const [phaseFilter, setPhaseFilter] = useState<VisitPhaseFilter>('ALL');
	const [selectedVisitId, setSelectedVisitId] = useState<number | null>(null);

	const filteredVisits = useMemo(() => {
		const sorted = sortVisitsChronologically(visits);
		return filterVisitsByPhase(sorted, phaseFilter);
	}, [visits, phaseFilter]);

	useEffect(() => {
		if (filteredVisits.length === 0) {
			setSelectedVisitId(null);
			return;
		}
		const stillPresent = filteredVisits.some((v) => v.id === selectedVisitId);
		if (!stillPresent) {
			const latest = filteredVisits[filteredVisits.length - 1];
			setSelectedVisitId(latest.id ?? null);
		}
	}, [filteredVisits, selectedVisitId]);

	const selectedVisit = useMemo(
		() =>
			filteredVisits.find((v) => v.id === selectedVisitId) ??
			filteredVisits[filteredVisits.length - 1] ??
			null,
		[filteredVisits, selectedVisitId],
	);

	const formatVisitType = (visit: PregnancyVisitDTO) => {
		const phaseLabel = isPostnatalVisit(visit)
			? t('maternity.details.visits.postnatal')
			: t('maternity.details.visits.prenatal');
		const detail = visit.visitTypeDescription || visit.visitTypeCode;
		return detail ? `${phaseLabel} · ${detail}` : phaseLabel;
	};

	const formatGa = (visit: PregnancyVisitDTO) => {
		const { weeks, days } = parseGestationalAge(
			visit.gestationalAge,
			lmpIso,
			visit.visitDate,
		);
		if (weeks === 0 && days === 0 && !lmpIso && !visit.gestationalAge) {
			return '—';
		}
		return `${weeks}${t('maternity.table.weeks_short')} ${days}${t('maternity.table.days_short')}`;
	};

	const formatBp = (visit: PregnancyVisitDTO) => {
		if (visit.systolicBP == null || visit.diastolicBP == null) {
			return '—';
		}
		return `${visit.systolicBP}/${visit.diastolicBP}`;
	};

	const formatUrine = (visit: PregnancyVisitDTO) => {
		if (!visit.urineProtein && !visit.urineGlucose) {
			return '—';
		}
		return `${visit.urineProtein || '—'} / ${visit.urineGlucose || '—'}`;
	};

	const translateEdema = (value?: string | null) => {
		if (!value) return '—';
		const key = value.trim().toLowerCase();
		if (['none', 'mild', 'moderate', 'severe'].includes(key)) {
			return t(`maternity.visit_form.edema.${key}`);
		}
		return value;
	};

	const translatePresentation = (value?: string | null) => {
		if (!value) return '—';
		const key = value.trim().toLowerCase();
		if (['cephalic', 'breech', 'transverse', 'other'].includes(key)) {
			return t(`maternity.visit_form.presentation.${key}`);
		}
		return value;
	};

	return (
		<section
			className="pregnancy-details__card pregnancy-details__visits-card"
			data-cy="pregnancy-details-visits-card"
		>
			<div className="pregnancy-details__visits-header">
				<h2 className="pregnancy-details__card-title">
					{t('maternity.details.visits.title')}
				</h2>
				<div
					className="pregnancy-details__phase-tabs"
					role="tablist"
					aria-label={t('maternity.details.visits.title')}
				>
					{PHASE_FILTERS.map((tab) => (
						<button
							key={tab.key}
							type="button"
							role="tab"
							aria-selected={phaseFilter === tab.key}
							data-cy={`visits-filter-${tab.key.toLowerCase()}`}
							className={`pregnancy-details__phase-tab ${
								phaseFilter === tab.key
									? 'pregnancy-details__phase-tab--active'
									: ''
							}`}
							onClick={() => setPhaseFilter(tab.key)}
						>
							{t(tab.labelKey)}
						</button>
					))}
				</div>
			</div>

			<div className="pregnancy-details__table-wrapper">
				<table
					className="pregnancy-details__table"
					data-cy="pregnancy-details-visits-table"
				>
					<thead>
						<tr>
							<th>{t('maternity.details.visits.col_date')}</th>
							<th>{t('maternity.details.visits.col_type')}</th>
							<th>{t('maternity.details.visits.col_ga')}</th>
							<th>{t('maternity.details.visits.col_weight')}</th>
							<th>{t('maternity.details.visits.col_bp')}</th>
							<th>{t('maternity.details.visits.col_fundal_ht')}</th>
							<th>{t('maternity.details.visits.col_fhr')}</th>
							<th>{t('maternity.details.visits.col_presentation')}</th>
							<th>{t('maternity.details.visits.col_oedema')}</th>
							<th>{t('maternity.details.visits.col_urine')}</th>
						</tr>
					</thead>
					<tbody>
						{filteredVisits.length === 0 ? (
							<tr>
								<td colSpan={10} className="pregnancy-details__table-empty">
									{t('maternity.details.visits.empty')}
								</td>
							</tr>
						) : (
							filteredVisits.map((visit) => {
								const isSelected = selectedVisit?.id === visit.id;
								const highBp = isHighBloodPressure(
									visit.systolicBP,
									visit.diastolicBP,
								);
								const positiveUrine =
									isPositiveFinding(visit.urineProtein) ||
									isPositiveFinding(visit.urineGlucose);

								return (
									<tr
										key={visit.id}
										className={`pregnancy-details__visit-row ${
											isSelected ? 'pregnancy-details__visit-row--selected' : ''
										}`}
										onClick={() => setSelectedVisitId(visit.id ?? null)}
										data-cy={`pregnancy-visit-row-${visit.id}`}
									>
										<td className="pregnancy-details__cell-bold">
											{formatDate(extractIsoDate(visit.visitDate))}
										</td>
										<td>{formatVisitType(visit)}</td>
										<td>{formatGa(visit)}</td>
										<td>
											{visit.maternalWeight !== undefined &&
											visit.maternalWeight !== null
												? `${visit.maternalWeight.toFixed(1)} kg`
												: '—'}
										</td>
										<td
											className={
												highBp ? 'pregnancy-details__cell-danger' : ''
											}
										>
											{formatBp(visit)}
										</td>
										<td>
											{visit.fundalHeight !== undefined &&
											visit.fundalHeight !== null
												? `${visit.fundalHeight} cm`
												: '—'}
										</td>
										<td>
											{visit.fetalHeartRate !== undefined &&
											visit.fetalHeartRate !== null
												? `${visit.fetalHeartRate} bpm`
												: '—'}
										</td>
										<td>{translatePresentation(visit.fetalPresentation)}</td>
										<td>{translateEdema(visit.edemaPresence)}</td>
										<td
											className={
												positiveUrine ? 'pregnancy-details__cell-danger' : ''
											}
										>
											{formatUrine(visit)}
										</td>
									</tr>
								);
							})
						)}
					</tbody>
				</table>
			</div>

			{selectedVisit && (
				<div
					className="pregnancy-details__notes-bar"
					data-cy="pregnancy-details-clinical-notes"
				>
					<div className="pregnancy-details__notes-content">
						<span className="pregnancy-details__label">
							{t('maternity.details.visits.clinical_notes_prefix', {
								date: formatDate(extractIsoDate(selectedVisit.visitDate)),
							})}
						</span>
						<p className="pregnancy-details__notes-text">
							{selectedVisit.clinicalNotes ||
								t('maternity.details.visits.no_notes')}
						</p>
					</div>

					<div className="pregnancy-details__notes-actions">
						<div className="pregnancy-details__notes-next">
							<span className="pregnancy-details__notes-next-label">
								{t('maternity.details.visits.next_appointment')}
							</span>
							<strong className="pregnancy-details__notes-next-date">
								{formatDate(extractIsoDate(selectedVisit.nextAppointmentDate))}
							</strong>
						</div>
						<button
							type="button"
							className="pregnancy-details__edit-visit-btn"
							onClick={() => onEditVisit(selectedVisit)}
							data-cy="pregnancy-details-edit-visit"
						>
							{t('maternity.details.visits.edit_visit')}
						</button>
						<button
							type="button"
							className="pregnancy-details__delete-visit-btn"
							onClick={() => onDeleteVisit(selectedVisit)}
							data-cy="pregnancy-details-delete-visit"
						>
							{t('maternity.details.visits.delete_visit')}
						</button>
					</div>
				</div>
			)}
		</section>
	);
};

export default PregnancyVisitsTable;
