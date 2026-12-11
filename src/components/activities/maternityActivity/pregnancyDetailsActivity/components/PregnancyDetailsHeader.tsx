import AddIcon from '@mui/icons-material/Add';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { PATHS } from '../../../../../consts';
import type { PregnancyDTO } from '../../../../../generated';
import Button from '../../../../accessories/button/Button';
import {
	extractIsoDate,
	formatDate,
} from '../../pregnanciesActivity/pregnancyUtils';
import type { ClinicalAlertInfo } from '../types';

interface IPregnancyDetailsHeaderProps {
	pregnancy: PregnancyDTO;
	clinicalAlert: ClinicalAlertInfo | null;
	onEdit: () => void;
	onRecordDelivery: () => void;
	onNewVisit: () => void;
}

const normalizeRiskKey = (riskLevel?: string): 'low' | 'medium' | 'high' => {
	const val = (riskLevel ?? '').toLowerCase();
	if (val.includes('high')) return 'high';
	if (val.includes('medium')) return 'medium';
	return 'low';
};

const normalizeStatusKey = (
	status?: string,
): 'ongoing' | 'completed' | 'terminated' => {
	const val = (status ?? '').toLowerCase();
	if (val.includes('completed')) return 'completed';
	if (val.includes('terminated')) return 'terminated';
	return 'ongoing';
};

export const PregnancyDetailsHeader: FC<IPregnancyDetailsHeaderProps> = ({
	pregnancy,
	clinicalAlert,
	onEdit,
	onRecordDelivery,
	onNewVisit,
}) => {
	const { t } = useTranslation();
	const navigate = useNavigate();

	const riskKey = normalizeRiskKey(pregnancy.riskLevel);
	const statusKey = normalizeStatusKey(pregnancy.status);
	const registrationDate = formatDate(extractIsoDate(pregnancy.date));
	const patientCode = pregnancy.patientCode;

	const openPatientSection = (section: string) => {
		if (!patientCode) return;
		navigate(`${PATHS.patients_details}/${patientCode}/${section}`);
	};

	const translateEdema = (value: string): string => {
		const key = value.trim().toLowerCase();
		if (['none', 'mild', 'moderate', 'severe'].includes(key)) {
			return t(`maternity.visit_form.edema.${key}`).toLowerCase();
		}
		return value.toLowerCase();
	};

	const buildAlertMessage = (alert: ClinicalAlertInfo): string => {
		const parts: string[] = [];
		if (alert.hasHighBp && alert.systolicBP && alert.diastolicBP) {
			parts.push(
				t('maternity.details.alert.bp_value', {
					systolic: alert.systolicBP,
					diastolic: alert.diastolicBP,
				}),
			);
		}
		if (alert.urineProtein) {
			parts.push(
				t('maternity.details.alert.proteinuria', {
					value: alert.urineProtein,
				}),
			);
		}
		if (alert.edemaPresence) {
			const translatedEdema = translateEdema(alert.edemaPresence);
			if (parts.length === 0) {
				parts.push(
					`${t('maternity.visit_form.fields.oedema')} (${translatedEdema})`,
				);
			} else {
				parts.push(
					t('maternity.details.alert.edema', {
						value: translatedEdema,
					}),
				);
			}
		}
		return `${parts.join(', ')}. ${t('maternity.details.alert.preeclampsia_advice')}`;
	};

	return (
		<div className="pregnancy-details__header-wrap">
			<div className="pregnancy-details__header">
				<div className="pregnancy-details__header-left">
					<button
						type="button"
						className="pregnancy-details__back-btn"
						onClick={() => navigate(PATHS.maternity_pregnancies)}
						aria-label={t('common.back')}
						data-cy="pregnancy-details-back"
					>
						<ArrowBackIosNewIcon fontSize="small" />
					</button>
					<div className="pregnancy-details__identity">
						<div className="pregnancy-details__title-row">
							<h1
								className="pregnancy-details__patient-name"
								data-cy="pregnancy-details-patient-name"
							>
								{pregnancy.patientName || '—'}
							</h1>
							<span
								className={`pregnancy-details__pill pregnancy-details__pill--risk-${riskKey}`}
								data-cy="pregnancy-details-risk-pill"
							>
								{t(`maternity.details.risk_badge.${riskKey}`)}
							</span>
							<span
								className={`pregnancy-details__pill pregnancy-details__pill--status-${statusKey}`}
								data-cy="pregnancy-details-status-pill"
							>
								{t(`maternity.status.${statusKey}`)}
							</span>
						</div>
						<p className="pregnancy-details__subtitle">
							{t('maternity.details.subtitle', {
								id: pregnancy.id ?? '—',
								code: pregnancy.patientCode ?? '—',
								age: pregnancy.patientAge ?? '—',
								date: registrationDate,
							})}
						</p>
					</div>
				</div>

				<div className="pregnancy-details__header-actions">
					<Button
						type="button"
						variant="outlined"
						className="pregnancy-details__btn-outline"
						onClick={onEdit}
						dataCy="pregnancy-details-edit"
					>
						<EditOutlinedIcon fontSize="small" />
						<span>{t('common.edit')}</span>
					</Button>
					<Button
						type="button"
						variant="contained"
						className="pregnancy-details__btn-dark"
						onClick={onRecordDelivery}
						dataCy="pregnancy-details-record-delivery"
					>
						<span>{t('maternity.details.record_delivery')}</span>
					</Button>
					<Button
						type="button"
						variant="contained"
						color="primary"
						className="pregnancy-details__btn-primary"
						onClick={onNewVisit}
						dataCy="pregnancy-details-new-visit"
					>
						<AddIcon fontSize="small" />
						<span>{t('maternity.details.new_visit')}</span>
					</Button>
				</div>
			</div>

			<div
				className="pregnancy-details__shortcuts"
				data-cy="pregnancy-details-shortcuts"
			>
				<button
					type="button"
					className="pregnancy-details__shortcut-btn"
					onClick={() => openPatientSection('admissions')}
					disabled={!patientCode}
				>
					{t('maternity.details.shortcuts.admission')}
				</button>
				<button
					type="button"
					className="pregnancy-details__shortcut-btn"
					onClick={() => openPatientSection('laboratory')}
					disabled={!patientCode}
				>
					{t('maternity.details.shortcuts.laboratory_exams')}
				</button>
				<button
					type="button"
					className="pregnancy-details__shortcut-btn"
					onClick={() => openPatientSection('clinic')}
					disabled={!patientCode}
				>
					{t('maternity.details.shortcuts.therapy')}
				</button>
				<button
					type="button"
					className="pregnancy-details__shortcut-btn"
					onClick={() => openPatientSection('clinic')}
					disabled={!patientCode}
				>
					{t('maternity.details.shortcuts.vaccines')}
				</button>
				<button
					type="button"
					className="pregnancy-details__shortcut-btn"
					onClick={() => window.print()}
				>
					{t('maternity.details.shortcuts.print_report')}
				</button>
			</div>

			{clinicalAlert && (
				<div
					className="pregnancy-details__alert"
					role="alert"
					data-cy="pregnancy-details-alert"
				>
					<WarningAmberRoundedIcon className="pregnancy-details__alert-icon" />
					<p className="pregnancy-details__alert-text">
						<strong>
							{t('maternity.details.alert.last_visit_prefix', {
								date: clinicalAlert.visitDateShort,
							})}
						</strong>{' '}
						{buildAlertMessage(clinicalAlert)}
					</p>
				</div>
			)}
		</div>
	);
};

export default PregnancyDetailsHeader;
