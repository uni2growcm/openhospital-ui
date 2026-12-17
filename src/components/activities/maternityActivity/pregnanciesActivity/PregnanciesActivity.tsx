import AddIcon from '@mui/icons-material/Add';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import { type FC, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import warningIcon from '~/assets/warning-icon.png';
import { resolveApiErrorMessage } from '~/libraries/apiUtils/resolveApiErrorMessage';
import { useAppDispatch, useAppSelector } from '~/libraries/hooks/redux';
import { PATHS } from '../../../../consts';
import type {
	GetPregnancyStatsRequest,
	GetPregnancyStatsRiskLevelEnum,
	SearchPregnanciesRequest,
	SearchPregnanciesRiskLevelEnum,
	SearchPregnanciesStatusEnum,
} from '../../../../generated';
import {
	deletePregnancy,
	deletePregnancyReset,
	getPregnancyStats,
	searchPregnancies,
} from '../../../../state/pregnancies';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import Button from '../../../accessories/button/Button';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import InfoBox from '../../../accessories/infoBox/InfoBox';
import PregnancyFiltersBar from './components/PregnancyFiltersBar';
import PregnancyKpiCards from './components/PregnancyKpiCards';
import PregnancyTable from './components/PregnancyTable';
import { INITIAL_PREGNANCY_FILTERS, PAGE_SIZE } from './consts';
import {
	mapPregnancyDtoToRecord,
	mapPregnancyStatsDto,
} from './pregnancyUtils';
import './styles.scss';
import type { PregnancyFilters, PregnancyStatusFilter } from './types';

const buildBaseQueryParams = (
	filters: PregnancyFilters,
): GetPregnancyStatsRequest => {
	const patientSearch = filters.patient.trim() || undefined;
	const parsedAgeFrom =
		filters.ageFrom.trim() !== '' ? Number(filters.ageFrom.trim()) : undefined;
	const parsedAgeTo =
		filters.ageTo.trim() !== '' ? Number(filters.ageTo.trim()) : undefined;

	return {
		patientSearch,
		riskLevel:
			filters.riskLevel !== 'ALL'
				? (filters.riskLevel as GetPregnancyStatsRiskLevelEnum)
				: undefined,
		fromDate: filters.registrationDateFrom || undefined,
		toDate: filters.registrationDateTo || undefined,
		lmpDateFrom: filters.lmpFrom || undefined,
		lmpDateTo: filters.lmpTo || undefined,
		ageFrom:
			parsedAgeFrom !== undefined && !Number.isNaN(parsedAgeFrom)
				? parsedAgeFrom
				: undefined,
		ageTo:
			parsedAgeTo !== undefined && !Number.isNaN(parsedAgeTo)
				? parsedAgeTo
				: undefined,
	};
};

export const PregnanciesActivity: FC = () => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();
	const navigate = useNavigate();

	const [draftFilters, setDraftFilters] = useState<PregnancyFilters>(
		INITIAL_PREGNANCY_FILTERS,
	);
	const [appliedFilters, setAppliedFilters] = useState<PregnancyFilters>(
		INITIAL_PREGNANCY_FILTERS,
	);
	const [page, setPage] = useState<number>(0);
	const [pageSize, setPageSize] = useState<number>(PAGE_SIZE);

	const breadcrumbMap = {
		[t('nav.maternity')]: PATHS.maternity,
		[t('maternity.pregnancy_care')]: PATHS.maternity_pregnancies,
	};

	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);

	const searchState = useAppSelector((state) => state.pregnancies.search);
	const statsState = useAppSelector((state) => state.pregnancies.stats);
	const deleteState = useAppSelector((state) => state.pregnancies.delete);
	const [pregnancyIdToDelete, setPregnancyIdToDelete] = useState<number | null>(
		null,
	);

	const fetchPregnancies = useCallback(() => {
		const baseParams = buildBaseQueryParams(appliedFilters);
		const searchParams: SearchPregnanciesRequest = {
			...baseParams,
			riskLevel: baseParams.riskLevel as
				| SearchPregnanciesRiskLevelEnum
				| undefined,
			status:
				appliedFilters.status !== 'ALL'
					? (appliedFilters.status as SearchPregnanciesStatusEnum)
					: undefined,
			page,
			size: pageSize,
		};
		dispatch(searchPregnancies(searchParams));
	}, [dispatch, appliedFilters, page, pageSize]);

	const fetchStats = useCallback(() => {
		const statsParams = buildBaseQueryParams(appliedFilters);
		dispatch(getPregnancyStats(statsParams));
	}, [dispatch, appliedFilters]);

	useEffect(() => {
		return () => {
			dispatch(deletePregnancyReset());
		};
	}, [dispatch]);

	useEffect(() => {
		if (deleteState.status === 'SUCCESS') {
			dispatch(deletePregnancyReset());
			fetchPregnancies();
			fetchStats();
		}
	}, [deleteState.status, dispatch, fetchPregnancies, fetchStats]);

	useEffect(() => {
		fetchPregnancies();
	}, [fetchPregnancies]);

	useEffect(() => {
		fetchStats();
	}, [fetchStats]);

	const { stats, statusCounts } = useMemo(
		() => mapPregnancyStatsDto(statsState.data),
		[statsState.data],
	);

	const records = useMemo(
		() => (searchState.data?.content ?? []).map((dto) => mapPregnancyDtoToRecord(dto)),
		[searchState.data],
	);

	const totalElements = searchState.data?.totalElements ?? 0;
	const totalPages = Math.max(1, searchState.data?.totalPages ?? 1);

	const handleDraftFilterChange = <K extends keyof PregnancyFilters>(
		key: K,
		value: PregnancyFilters[K],
	) => {
		setDraftFilters((prev) => ({ ...prev, [key]: value }));
	};

	const handleSearch = () => {
		setAppliedFilters({ ...draftFilters });
		setPage(0);
	};

	const handleReset = () => {
		setDraftFilters(INITIAL_PREGNANCY_FILTERS);
		setAppliedFilters(INITIAL_PREGNANCY_FILTERS);
		setPage(0);
	};

	const handleStatusChange = (status: PregnancyStatusFilter) => {
		setDraftFilters((prev) => ({ ...prev, status }));
		setAppliedFilters((prev) => ({ ...prev, status }));
		setPage(0);
	};

	return (
		<div data-cy="pregnancies-activity" className="pregnancies">
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={breadcrumbMap}
			/>
			<div className="pregnancies__background">
				<div className="pregnancies__content">
					<div className="pregnancies__container">
						<header
							data-cy="pregnancies-header"
							className="pregnancies__header"
						>
							<div className="pregnancies__header__info">
								<h1
									data-cy="pregnancies-title"
									className="pregnancies__header__title"
								>
									{t('maternity.title')}
								</h1>
								<p
									data-cy="pregnancies-subtitle"
									className="pregnancies__header__subtitle"
								>
									{t('maternity.subtitle')}
								</p>
							</div>
							<div className="pregnancies__header__actions">
								<Button
									type="button"
									variant="outlined"
									dataCy="export-excel-button"
									className="pregnancies__action-btn pregnancies__action-btn--secondary"
								>
									<DownloadOutlinedIcon fontSize="small" />
									<span>{t('maternity.export_excel')}</span>
								</Button>
								<Button
									type="button"
									variant="outlined"
									dataCy="reports-button"
									className="pregnancies__action-btn pregnancies__action-btn--secondary"
								>
									<DescriptionOutlinedIcon fontSize="small" />
									<span>{t('maternity.reports')}</span>
								</Button>
								<Button
									type="button"
									variant="contained"
									color="primary"
									dataCy="new-pregnancy-button"
									className="pregnancies__action-btn pregnancies__action-btn--primary"
									onClick={() => navigate(PATHS.maternity_pregnancies_new)}
								>
									<AddIcon fontSize="small" />
									<span>{t('maternity.new_pregnancy')}</span>
								</Button>
							</div>
						</header>

						<PregnancyKpiCards stats={stats} />

						<PregnancyFiltersBar
							draftFilters={draftFilters}
							onChange={handleDraftFilterChange}
							onSearch={handleSearch}
							onReset={handleReset}
						/>

						{searchState.status === 'FAIL' && (
							<InfoBox
								type="error"
								message={resolveApiErrorMessage(searchState.error, t)}
							/>
						)}

						{deleteState.status === 'FAIL' && (
							<InfoBox
								type="error"
								message={(() => {
									const raw = resolveApiErrorMessage(deleteState.error, t);
									if (raw.includes('recorded visits')) {
										return t('maternity.delete.error_has_visits');
									}
									if (raw.includes('recorded delivery')) {
										return t('maternity.delete.error_has_delivery');
									}
									return raw;
								})()}
							/>
						)}

						<PregnancyTable
							records={records}
							totalElements={totalElements}
							page={page}
							totalPages={totalPages}
							pageSize={pageSize}
							isLoading={searchState.status === 'LOADING'}
							statusFilter={appliedFilters.status}
							statusCounts={statusCounts}
							onStatusChange={handleStatusChange}
							onPageChange={setPage}
							onPageSizeChange={setPageSize}
							onView={(id) => navigate(`${PATHS.maternity_pregnancies}/${id}`)}
							onAddVisit={(id) =>
								navigate(`${PATHS.maternity_pregnancies}/${id}/visits/new`)
							}
							onDelivery={(id, status) =>
								navigate(
									`${PATHS.maternity_pregnancies}/${id}/delivery/${status === 'COMPLETED' ? 'edit' : 'new'}`,
								)
							}
							onEdit={(pregnancyId) =>
								navigate(
									PATHS.maternity_pregnancies_edit.replace(
										':id',
										String(pregnancyId),
									),
								)
							}
							onDelete={setPregnancyIdToDelete}
						/>
					</div>
				</div>
			</div>

			<ConfirmationDialog
				isOpen={pregnancyIdToDelete !== null}
				title={t('maternity.delete.title')}
				info={t('maternity.delete.confirm')}
				icon={warningIcon}
				primaryButtonLabel={t('common.delete')}
				secondaryButtonLabel={t('common.cancel')}
				handlePrimaryButtonClick={() => {
					if (pregnancyIdToDelete !== null) {
						const id = pregnancyIdToDelete;
						setPregnancyIdToDelete(null);
						dispatch(deletePregnancy(id));
					}
				}}
				handleSecondaryButtonClick={() => setPregnancyIdToDelete(null)}
			/>

			<Footer />
		</div>
	);
};

export default PregnanciesActivity;
