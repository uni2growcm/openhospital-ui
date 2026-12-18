import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SearchIcon from '@mui/icons-material/Search';
import { format } from 'date-fns';
import {
	type FormEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { firstValueFrom } from 'rxjs';
import { PATHS } from '~/consts';
import {
	type HIVInfantDTO,
	HIVInfantFollowUpApi,
	HIVPCRResult,
	type HIVVisitDTO,
	type HIVVisitRequestDTO,
} from '~/generated';
import { customConfiguration } from '~/libraries/apiUtils/configuration';
import { wrapper } from '~/libraries/apiUtils/wrapper';
import { useAppSelector } from '~/libraries/hooks/redux';
import warningIcon from '../../../../assets/warning-icon.png';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import Table from '../../../accessories/table/Table';
import { MaternityRegisterHeader } from '../registerActivity/MaternityRegisterActivity';
import './styles.scss';

interface VisitFilters {
	dateFrom: string;
	dateTo: string;
	pcrResult: '' | HIVPCRResult;
}

interface VisitForm {
	visitDate: string;
	pcrResult: '' | HIVPCRResult;
	nextAppointmentDate: string;
	notes: string;
}

type VisitModal = { kind: 'new' } | { kind: 'edit'; visit: HIVVisitDTO };

const PAGE_SIZE = 20;
const today = () => format(new Date(), 'yyyy-MM-dd');
const dateOnly = (value?: string) => value?.slice(0, 10) ?? '';
const emptyVisitFilters = (): VisitFilters => ({
	dateFrom: '',
	dateTo: '',
	pcrResult: '',
});

const fullName = (patient?: HIVInfantDTO['patient']) =>
	[patient?.firstName, patient?.secondName].filter(Boolean).join(' ') ||
	patient?.name ||
	'—';

const displayDate = (value?: string) => {
	if (!value) {
		return '—';
	}
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime())
		? value
		: new Intl.DateTimeFormat('en-GB').format(parsed);
};

const errorText = (error: unknown, translate?: (key: string) => string) => {
	const record =
		typeof error === 'object' && error !== null
			? (error as Record<string, unknown>)
			: undefined;
	const response =
		typeof record?.response === 'object' && record.response !== null
			? (record.response as Record<string, unknown>)
			: undefined;
	const data =
		typeof response?.data === 'object' && response.data !== null
			? (response.data as Record<string, unknown>)
			: undefined;
	for (const message of [data?.message, response?.message, record?.message]) {
		if (
			typeof message === 'string' &&
			message.trim() &&
			message !== 'ajax error'
		) {
			return translate?.(message) ?? message;
		}
	}
	return (
		translate?.('maternity.hiv.request_error') ??
		'The request could not be completed. Please try again.'
	);
};

export const HivInfantVisitsActivity = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { id } = useParams();
	const infantId = Number(id);
	const api = useMemo(
		() => new HIVInfantFollowUpApi(customConfiguration()),
		[],
	);
	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const [infant, setInfant] = useState<HIVInfantDTO | null>(null);
	const [visits, setVisits] = useState<HIVVisitDTO[]>([]);
	const [visitFilters, setVisitFilters] =
		useState<VisitFilters>(emptyVisitFilters);
	const [appliedFilters, setAppliedFilters] =
		useState<VisitFilters>(emptyVisitFilters);
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(PAGE_SIZE);
	const pageSizeRef = useRef(pageSize);
	pageSizeRef.current = pageSize;
	const [totalElements, setTotalElements] = useState(0);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [modalError, setModalError] = useState('');
	const [modal, setModal] = useState<VisitModal | null>(null);
	const [confirmSave, setConfirmSave] = useState(false);
	const [form, setForm] = useState<VisitForm>({
		visitDate: today(),
		pcrResult: '',
		nextAppointmentDate: '',
		notes: '',
	});

	const loadVisits = useCallback(
		async (
			activeFilters: VisitFilters,
			requestPage = 0,
			requestSize = pageSizeRef.current,
		) => {
			if (!Number.isInteger(infantId) || infantId <= 0) {
				setInfant(null);
				setVisits([]);
				setTotalElements(0);
				setError(t('maternity.hiv.record_not_found'));
				setLoading(false);
				return;
			}
			setLoading(true);
			setError('');
			try {
				const [infantDetail, visitsResponse] = await Promise.all([
					firstValueFrom(wrapper(() => api.getHivInfant({ id: infantId }))),
					firstValueFrom(
						wrapper(() =>
							api.searchHivVisits({
								id: infantId,
								dateFrom: activeFilters.dateFrom || undefined,
								dateTo: activeFilters.dateTo || undefined,
								pcrResult: activeFilters.pcrResult || undefined,
								page: requestPage,
								size: requestSize,
							}),
						),
					),
				]);
				if (infantDetail.id !== infantId) {
					throw new Error(t('maternity.hiv.record_not_found'));
				}
				const nextVisits = visitsResponse.data ?? [];
				setInfant(infantDetail);
				setVisits(nextVisits);
				setPage(requestPage);
				setTotalElements(visitsResponse.totalElements ?? nextVisits.length);
			} catch (requestError) {
				setInfant(null);
				setVisits([]);
				setTotalElements(0);
				setError(errorText(requestError, t));
			} finally {
				setLoading(false);
			}
		},
		[api, infantId, t],
	);

	useEffect(() => {
		void loadVisits(emptyVisitFilters(), 0);
	}, [loadVisits]);

	const closeModal = () => {
		setModal(null);
		setModalError('');
	};

	const openModal = (kind: VisitModal['kind'], visit?: HIVVisitDTO) => {
		if (kind === 'new') {
			setForm({
				visitDate: today(),
				pcrResult: '',
				nextAppointmentDate: '',
				notes: '',
			});
			setModal({ kind: 'new' });
		} else if (visit) {
			setForm({
				visitDate: dateOnly(visit.visitDate),
				pcrResult: visit.pcrResult ?? '',
				nextAppointmentDate: dateOnly(visit.nextAppointmentDate),
				notes: visit.notes ?? '',
			});
			setModal({ kind: 'edit', visit });
		}
		setModalError('');
	};

	const saveModal = async () => {
		if (!modal || !infant?.id) {
			return;
		}
		setSaving(true);
		setModalError('');
		try {
			const request: HIVVisitRequestDTO = {
				visitDate: `${form.visitDate}T00:00:00`,
				pcrResult: form.pcrResult || undefined,
				nextAppointmentDate: form.nextAppointmentDate || undefined,
				notes: form.notes || undefined,
				lock: modal.kind === 'edit' ? modal.visit.lock : undefined,
			};
			if (modal.kind === 'new') {
				await firstValueFrom(
					wrapper(() =>
						api.createHivVisit({
							id: infantId,
							hIVVisitRequestDTO: request,
						}),
					),
				);
				closeModal();
				await loadVisits(appliedFilters, 0);
			} else if (modal.visit.id) {
				await firstValueFrom(
					wrapper(() =>
						api.updateHivVisit({
							id: infantId,
							visitId: modal.visit.id ?? 0,
							hIVVisitRequestDTO: request,
						}),
					),
				);
				closeModal();
				await loadVisits(appliedFilters, page);
			}
		} catch (requestError) {
			setModalError(errorText(requestError, t));
		} finally {
			setSaving(false);
		}
	};

	const submitModal = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!modal) return;
		if (
			form.nextAppointmentDate &&
			form.nextAppointmentDate <= form.visitDate
		) {
			setModalError(t('maternity.hiv.next_visit_after_visit_error'));
			return;
		}
		setModalError('');
		setConfirmSave(true);
	};

	const deleteVisit = async (row: { visitId?: number }) => {
		if (!row.visitId) {
			return;
		}
		setSaving(true);
		setError('');
		try {
			await firstValueFrom(
				wrapper(() =>
					api.deleteHivVisit({
						id: infantId,
						visitId: Number(row.visitId),
					}),
				),
			);
			await loadVisits(appliedFilters, page);
		} catch (requestError) {
			setError(errorText(requestError, t));
		} finally {
			setSaving(false);
		}
	};

	const totalPages = Math.ceil(totalElements / pageSize);

	const tableHeaders = [
		'visitDate',
		'ageMonths',
		'pcrResult',
		'nextAppointmentDate',
		'notes',
	];

	const tableLabels = {
		visitDate: t('maternity.hiv.visit_date'),
		ageMonths: t('maternity.hiv.age_months'),
		pcrResult: t('maternity.hiv.pcr'),
		nextAppointmentDate: t('maternity.hiv.next_visit_date'),
		notes: t('maternity.hiv.notes'),
	};

	const tableRows = visits.map((visit) => ({
		id: visit.id,
		visitId: visit.id,
		visitDate: displayDate(visit.visitDate),
		ageMonths: visit.ageMonths ?? '—',
		pcrResult: visit.pcrResult
			? t(`maternity.hiv.pcr_${visit.pcrResult.toLowerCase()}`)
			: '—',
		nextAppointmentDate: displayDate(visit.nextAppointmentDate),
		notes: visit.notes || '—',
		visit,
	}));

	return (
		<div
			className="hiv-followup maternityRegister"
			data-cy="hiv-visits-activity"
		>
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={{
					[t('nav.maternity')]: PATHS.maternity,
					[t('maternity.hiv_followup')]: PATHS.maternity_hiv_infants,
					[t('maternity.hiv.visits')]:
						PATHS.maternity_hiv_infants_visits.replace(':id', String(infantId)),
				}}
			/>
			<MaternityRegisterHeader
				subtitleKey="maternity.hiv.visits"
				actions={[
					{
						labelKey: 'maternity.hiv.back_to_records',
						Icon: ArrowBackIcon,
						dataCy: 'hiv-back-to-records',
						onClick: () => navigate(PATHS.maternity_hiv_infants),
					},
					...(infant
						? [
								{
									labelKey: 'maternity.hiv.new_visit',
									Icon: AddIcon,
									dataCy: 'hiv-new-visit',
									primary: true,
									onClick: () => openModal('new'),
								},
							]
						: []),
				]}
			/>
			<div className="hiv-followup__page">
				<section
					className="hiv-visits-page"
					aria-label={t('maternity.hiv.visits')}
				>
					{loading && !infant ? (
						<p className="hiv-empty">{t('common.loading')}</p>
					) : infant ? (
						<>
							<header
								className="hiv-visits-page__record"
								data-cy="hiv-visits-record"
							>
								<div>
									<h2>{fullName(infant.patient)}</h2>
									<p>
										{t('maternity.hiv.infant_number', {
											code: infant.patient?.code ?? '—',
										})}{' '}
										· {t('maternity.hiv.parent')}: {fullName(infant.mother)}
									</p>
								</div>
								<div className="hiv-visits-page__meta">
									<span
										className={`hiv-status hiv-status--${infant.status?.toLowerCase()}`}
									>
										{infant.status
											? t(`maternity.hiv.status_${infant.status.toLowerCase()}`)
											: '—'}
									</span>
									<small>
										{displayDate(infant.followUpStartDate)} –{' '}
										{displayDate(infant.followUpEndDate)}
									</small>
								</div>
							</header>

							<section
								className="hiv-visits-filters"
								aria-label={t('maternity.hiv.filters')}
							>
								<form
									className="hiv-visits-filters__grid"
									data-cy="hiv-visits-filter-form"
									onSubmit={(event) => {
										event.preventDefault();
										setAppliedFilters(visitFilters);
										void loadVisits(visitFilters, 0);
									}}
								>
									<label className="hiv-field">
										<span>{t('maternity.hiv.visit_from')}</span>
										<input
											placeholder=" "
											type="date"
											data-cy="hiv-visits-filter-from"
											value={visitFilters.dateFrom}
											onChange={(event) =>
												setVisitFilters((current) => ({
													...current,
													dateFrom: event.target.value,
												}))
											}
										/>
									</label>
									<label className="hiv-field">
										<span>{t('maternity.hiv.visit_to')}</span>
										<input
											placeholder=" "
											type="date"
											data-cy="hiv-visits-filter-to"
											value={visitFilters.dateTo}
											onChange={(event) =>
												setVisitFilters((current) => ({
													...current,
													dateTo: event.target.value,
												}))
											}
										/>
									</label>
									<label className="hiv-field">
										<span>{t('maternity.hiv.pcr')}</span>
										<select
											data-cy="hiv-visits-filter-pcr"
											value={visitFilters.pcrResult}
											onChange={(event) =>
												setVisitFilters((current) => ({
													...current,
													pcrResult: event.target.value as '' | HIVPCRResult,
												}))
											}
										>
											<option value="">{t('maternity.hiv.all_pcr')}</option>
											{Object.values(HIVPCRResult).map((result) => (
												<option key={result} value={result}>
													{t(`maternity.hiv.pcr_${result.toLowerCase()}`)}
												</option>
											))}
										</select>
									</label>
									<div className="hiv-filters__actions">
										<button
											className="hiv-button hiv-button--primary"
											data-cy="hiv-visits-search"
											type="submit"
										>
											<SearchIcon fontSize="small" />
											{t('maternity.hiv.search')}
										</button>
										<button
											className="hiv-button"
											data-cy="hiv-visits-reset"
											type="button"
											onClick={() => {
												const reset = emptyVisitFilters();
												setVisitFilters(reset);
												setAppliedFilters(reset);
												void loadVisits(reset, 0);
											}}
										>
											{t('maternity.hiv.reset')}
										</button>
									</div>
								</form>
							</section>

							{error && (
								<p
									className="hiv-error"
									role="alert"
									data-cy="hiv-visits-error"
								>
									{error}
								</p>
							)}

							{loading ? (
								<p className="hiv-empty">{t('common.loading')}</p>
							) : visits.length === 0 ? (
								<p className="hiv-empty" data-cy="hiv-empty-visits">
									{t('maternity.hiv.empty_visits')}
								</p>
							) : (
								<div className="hiv-record-table" data-cy="hiv-visits-table">
									<Table
										rowData={tableRows}
										tableHeader={tableHeaders}
										labelData={tableLabels}
										columnsOrder={[
											'visitDate',
											'ageMonths',
											'pcrResult',
											'nextAppointmentDate',
										]}
										initialOrderBy="visitDate"
										rowsPerPage={pageSize}
										rowKey="id"
										onEdit={(row) => openModal('edit', row.visit)}
										onDelete={deleteVisit}
										labels={{
											edit: { tooltip: t('maternity.hiv.edit_visit') },
											delete: {
												tooltip: t('maternity.hiv.delete_visit'),
												message: t('maternity.hiv.confirm_delete_visit'),
											},
										}}
										serverPagination={{
											page,
											totalPages,
											totalElements,
											pageSize,
											className: 'hiv-pagination',
											setPageSize: (nextPageSize) => {
												pageSizeRef.current = nextPageSize;
												setPageSize(nextPageSize);
											},
											setPage: (nextPage) =>
												void loadVisits(
													appliedFilters,
													nextPage,
													pageSizeRef.current,
												),
										}}
									/>
								</div>
							)}
						</>
					) : (
						<div className="hiv-detail__blank" data-cy="hiv-missing-record">
							<p role="alert">{error || t('maternity.hiv.record_not_found')}</p>
						</div>
					)}
				</section>
			</div>
			<Footer />

			{modal && (
				<div className="hiv-modal-backdrop" role="presentation">
					<div
						className="hiv-modal"
						role="dialog"
						aria-modal="true"
						aria-labelledby="hiv-visit-modal-title"
						data-cy="hiv-visit-modal"
					>
						<form onSubmit={submitModal}>
							<div className="hiv-modal__header">
								<h2 id="hiv-visit-modal-title">
									{modal.kind === 'new'
										? t('maternity.hiv.schedule_visit')
										: t('maternity.hiv.edit_visit')}
								</h2>
								<button
									className="hiv-modal__close"
									type="button"
									onClick={closeModal}
									aria-label={t('common.close')}
								>
									×
								</button>
							</div>
							<div className="hiv-modal__fields">
								<label className="hiv-field">
									<span>{t('maternity.hiv.visit_date')}</span>
									<input
										placeholder=" "
										type="date"
										value={form.visitDate}
										onChange={(event) =>
											setForm((current) => ({
												...current,
												visitDate: event.target.value,
											}))
										}
										required
									/>
								</label>
								<label className="hiv-field">
									<span>{t('maternity.hiv.pcr')}</span>
									<select
										value={form.pcrResult}
										onChange={(event) =>
											setForm((current) => ({
												...current,
												pcrResult: event.target.value as '' | HIVPCRResult,
											}))
										}
									>
										<option value="">—</option>
										{Object.values(HIVPCRResult).map((result) => (
											<option key={result} value={result}>
												{t(`maternity.hiv.pcr_${result.toLowerCase()}`)}
											</option>
										))}
									</select>
								</label>
								<label className="hiv-field hiv-field--full">
									<span>{t('maternity.hiv.next_visit_date')}</span>
									<input
										placeholder=" "
										type="date"
										value={form.nextAppointmentDate}
										onChange={(event) =>
											setForm((current) => ({
												...current,
												nextAppointmentDate: event.target.value,
											}))
										}
									/>
								</label>
								<label className="hiv-field hiv-field--full">
									<span>{t('maternity.hiv.notes')}</span>
									<textarea
										placeholder=" "
										value={form.notes}
										onChange={(event) =>
											setForm((current) => ({
												...current,
												notes: event.target.value,
											}))
										}
										rows={3}
									/>
								</label>
								{modalError && (
									<p
										className="hiv-form-error hiv-field--full"
										role="alert"
										data-cy="hiv-visit-modal-error"
									>
										{modalError}
									</p>
								)}
							</div>
							<div className="hiv-modal__actions">
								<button
									className="hiv-button"
									type="button"
									onClick={closeModal}
								>
									{t('common.cancel')}
								</button>
								<button
									className="hiv-button hiv-button--primary"
									type="submit"
									disabled={saving}
								>
									{saving ? t('maternity.hiv.saving') : t('common.save')}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
			<ConfirmationDialog
				isOpen={confirmSave}
				title={t('maternity.hiv.confirm_save_title')}
				icon={warningIcon}
				info={t('maternity.hiv.confirm_save')}
				primaryButtonLabel={t('common.ok')}
				secondaryButtonLabel={t('common.cancel')}
				handlePrimaryButtonClick={() => {
					setConfirmSave(false);
					void saveModal();
				}}
				handleSecondaryButtonClick={() => setConfirmSave(false)}
			/>
		</div>
	);
};

export default HivInfantVisitsActivity;
