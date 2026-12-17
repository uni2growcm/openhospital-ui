import { CircularProgress } from '@mui/material';
import type { FC } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import warningIcon from '~/assets/warning-icon.png';
import { resolveApiErrorMessage } from '~/libraries/apiUtils/resolveApiErrorMessage';
import { useAppDispatch, useAppSelector } from '~/libraries/hooks/redux';
import { PATHS } from '../../../../consts';
import type { PregnancyVisitDTO } from '../../../../generated';
import {
	deletePregnancyVisit,
	deletePregnancyVisitReset,
	getPregnancyById,
	getPregnancyByIdReset,
	getPregnancyDelivery,
	getPregnancyDeliveryReset,
	getPregnancyVisits,
	getPregnancyVisitsReset,
} from '../../../../state/pregnancies';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import InfoBox from '../../../accessories/infoBox/InfoBox';
import { extractIsoDate } from '../pregnanciesActivity/pregnancyUtils';
import BloodPressureChart from './components/BloodPressureChart';
import DeliveryCard from './components/DeliveryCard';
import FundalHeightChart from './components/FundalHeightChart';
import GestationalAgeCard from './components/GestationalAgeCard';
import ObstetricHistoryCard from './components/ObstetricHistoryCard';
import PregnancyDetailsHeader from './components/PregnancyDetailsHeader';
import PregnancyVisitsTable from './components/PregnancyVisitsTable';
import {
	buildBloodPressureSeries,
	buildFundalHeightSeries,
	getLastVisitAlert,
} from './pregnancyDetailsUtils';
import './styles.scss';

export const PregnancyDetailsActivity: FC = () => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();
	const navigate = useNavigate();
	const { id } = useParams<{ id: string }>();
	const pregnancyId = Number(id);

	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const detailState = useAppSelector((state) => state.pregnancies.detail);
	const visitsState = useAppSelector((state) => state.pregnancies.visits);
	const deliveryState = useAppSelector((state) => state.pregnancies.delivery);
	const deleteVisitState = useAppSelector(
		(state) => state.pregnancies.deleteVisit,
	);
	const [visitToDelete, setVisitToDelete] =
		useState<PregnancyVisitDTO | null>(null);

	useEffect(() => {
		if (!Number.isNaN(pregnancyId) && pregnancyId > 0) {
			dispatch(getPregnancyById(pregnancyId));
			dispatch(getPregnancyVisits(pregnancyId));
			dispatch(getPregnancyDelivery(pregnancyId));
		}
		return () => {
			dispatch(getPregnancyByIdReset());
			dispatch(getPregnancyVisitsReset());
			dispatch(getPregnancyDeliveryReset());
			dispatch(deletePregnancyVisitReset());
		};
	}, [dispatch, pregnancyId]);

	useEffect(() => {
		if (deleteVisitState.status === 'SUCCESS') {
			dispatch(deletePregnancyVisitReset());
			if (!Number.isNaN(pregnancyId) && pregnancyId > 0) {
				dispatch(getPregnancyVisits(pregnancyId));
				dispatch(getPregnancyById(pregnancyId));
			}
		}
	}, [deleteVisitState.status, dispatch, pregnancyId]);

	const pregnancy = detailState.data;
	const visits = visitsState.data ?? [];
	const delivery = deliveryState.data ?? null;

	const breadcrumbMap = useMemo(
		() => ({
			[t('nav.maternity')]: PATHS.maternity,
			[t('maternity.pregnancy_care')]: PATHS.maternity_pregnancies,
			[pregnancy?.patientName || `#${id ?? ''}`]: `${PATHS.maternity_pregnancies}/${id ?? ''}`,
		}),
		[t, pregnancy?.patientName, id],
	);

	const lmpIso = extractIsoDate(pregnancy?.lmp);
	const weekSuffix = t('maternity.table.weeks_short');

	const bpPoints = useMemo(
		() => buildBloodPressureSeries(visits, lmpIso, weekSuffix),
		[visits, lmpIso, weekSuffix],
	);

	const fhPoints = useMemo(
		() => buildFundalHeightSeries(visits, lmpIso, weekSuffix),
		[visits, lmpIso, weekSuffix],
	);

	const clinicalAlert = useMemo(() => getLastVisitAlert(visits), [visits]);

	const isLoading =
		detailState.status === 'LOADING' || detailState.status === 'IDLE';
	const hasError = detailState.status === 'FAIL';
	const errorMessage = hasError
		? resolveApiErrorMessage(detailState.error, t)
		: null;

	const handleEditPregnancy = () => {
		if (!pregnancy?.id) return;
		navigate(`${PATHS.maternity_pregnancies}/${pregnancy.id}/edit`);
	};

	const handleRecordDelivery = () => {
		if (!pregnancy?.id) return;
		const suffix = delivery?.id ? 'edit' : 'new';
		navigate(
			`${PATHS.maternity_pregnancies}/${pregnancy.id}/delivery/${suffix}`,
		);
	};

	const handleNewVisit = () => {
		if (!pregnancy?.id) return;
		navigate(`${PATHS.maternity_pregnancies}/${pregnancy.id}/visits/new`);
	};

	const handleEditVisit = (visit: PregnancyVisitDTO) => {
		if (!pregnancy?.id || !visit.id) return;
		navigate(
			`${PATHS.maternity_pregnancies}/${pregnancy.id}/visits/${visit.id}/edit`,
		);
	};

	const handleConfirmDeleteVisit = () => {
		if (!pregnancy?.id || !visitToDelete?.id) return;
		const visitId = visitToDelete.id;
		setVisitToDelete(null);
		dispatch(deletePregnancyVisit({ id: pregnancy.id, visitId }));
	};

	return (
		<div
			data-cy="pregnancy-details-activity"
			className="pregnancy-details"
		>
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={breadcrumbMap}
			/>

			<div className="pregnancy-details__background">
				<div className="pregnancy-details__content">
					{errorMessage && (
						<div className="pregnancy-details__error">
							<InfoBox type="error" message={errorMessage} />
						</div>
					)}

					{deleteVisitState.status === 'FAIL' && (
						<div className="pregnancy-details__error">
							<InfoBox
								type="error"
								message={resolveApiErrorMessage(deleteVisitState.error, t)}
							/>
						</div>
					)}

					{isLoading ? (
						<div
							className="pregnancy-details__loading"
							data-cy="pregnancy-details-loading"
						>
							<CircularProgress size={32} />
						</div>
					) : (
						pregnancy && (
							<>
								<PregnancyDetailsHeader
									pregnancy={pregnancy}
									clinicalAlert={clinicalAlert}
									onEdit={handleEditPregnancy}
									onRecordDelivery={handleRecordDelivery}
									onNewVisit={handleNewVisit}
								/>

								<GestationalAgeCard pregnancy={pregnancy} visits={visits} />

								<div className="pregnancy-details__grid">
									<div className="pregnancy-details__main-col">
										<div className="pregnancy-details__charts-row">
											<BloodPressureChart points={bpPoints} />
											<FundalHeightChart points={fhPoints} />
										</div>

										<PregnancyVisitsTable
											visits={visits}
											lmpIso={lmpIso}
											onEditVisit={handleEditVisit}
											onDeleteVisit={setVisitToDelete}
										/>
									</div>

									<aside className="pregnancy-details__side-col">
										<ObstetricHistoryCard pregnancy={pregnancy} />
										<DeliveryCard
											delivery={delivery}
											onRecordDelivery={handleRecordDelivery}
										/>
									</aside>
								</div>
							</>
						)
					)}
				</div>
			</div>

			<ConfirmationDialog
				isOpen={Boolean(visitToDelete)}
				title={t('maternity.details.visits.delete_visit')}
				info={t('maternity.details.visits.delete_confirm')}
				icon={warningIcon}
				primaryButtonLabel={t('common.delete')}
				secondaryButtonLabel={t('common.cancel')}
				handlePrimaryButtonClick={handleConfirmDeleteVisit}
				handleSecondaryButtonClick={() => setVisitToDelete(null)}
			/>

			<Footer />
		</div>
	);
};

export default PregnancyDetailsActivity;
