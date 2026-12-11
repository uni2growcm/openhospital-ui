import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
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
import { useNavigate } from 'react-router-dom';
import { firstValueFrom } from 'rxjs';
import {
	FamilyPlanningApi,
	type FamilyPlanningDTO,
	type FamilyPlanningMethodChangeDTO,
	type FamilyPlanningRequestDTO,
	type FamilyPlanningStatusChangeDTO,
	type FamilyPlanningVisitDTO,
	type FamilyPlanningVisitRequestDTO,
	FPStatus,
	type PatientDTO,
	type FamilyPlanningTypologyDTO,
	TypologiesApi,
} from '~/generated';
import { useAppSelector } from '~/libraries/hooks/redux';
import { PATHS } from '../../../../consts';
import { customConfiguration } from '../../../../libraries/apiUtils/configuration';
import { wrapper } from '../../../../libraries/apiUtils/wrapper';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import Footer from '../../../accessories/footer/Footer';
import Pagination from '../../../accessories/pagination/Pagination';
import PatientPicker from '../../../accessories/patientPicker/PatientPicker';
import { MaternityRegisterHeader } from '../registerActivity/MaternityRegisterActivity';
import './styles.scss';

type StatusFilter = 'ALL' | FPStatus;
type ModalKind =
	| 'new-record'
	| 'edit-record'
	| 'new-visit'
	| 'edit-visit'
	| 'change-method'
	| 'stop'
	| 'delete-record'
	| 'delete-visit';

interface FilterValues {
	patient: string;
	methodCode: string;
	registrationFrom: string;
	registrationTo: string;
}

interface FormValues {
	patientCode: string;
	methodCode: string;
	status: FPStatus;
	registrationDate: string;
	visitDate: string;
	visitTypeCode: string;
	nextAppointmentDate: string;
	date: string;
	reason: string;
	notes: string;
}

interface ModalState {
	kind: ModalKind;
	visit?: FamilyPlanningVisitDTO;
}

const today = () => format(new Date(), 'yyyy-MM-dd');
const RECORD_PAGE_SIZE = 20;

const defaultFilters = (): FilterValues => ({
	patient: '',
	methodCode: '',
	registrationFrom: '',
	registrationTo: '',
});

const initialFormValues = (): FormValues => ({
	patientCode: '',
	methodCode: '',
	status: FPStatus.Active,
	registrationDate: today(),
	visitDate: today(),
	visitTypeCode: '',
	nextAppointmentDate: '',
	date: today(),
	reason: '',
	notes: '',
});

const statusOptions: Array<{ value: StatusFilter; label: string }> = [
	{ value: 'ALL', label: 'all' },
	{ value: FPStatus.Active, label: 'active' },
	{ value: FPStatus.Changed, label: 'changed' },
	{ value: FPStatus.Stopped, label: 'stopped' },
	{ value: FPStatus.LostToFollowup, label: 'lost' },
];

const creationStatusOptions: Array<{ value: FPStatus; label: string }> = [
	{ value: FPStatus.Active, label: 'active' },
	{ value: FPStatus.Changed, label: 'changed' },
	{ value: FPStatus.Stopped, label: 'stopped' },
	{ value: FPStatus.LostToFollowup, label: 'lost' },
];

const statusClassName: Record<FPStatus, string> = {
	[FPStatus.Active]: 'active',
	[FPStatus.Changed]: 'changed',
	[FPStatus.Stopped]: 'stopped',
	[FPStatus.LostToFollowup]: 'lost',
};

const dateOnly = (value?: string) => value?.slice(0, 10) ?? '';
const localDateTime = (value: string) => `${value}T00:00:00`;

const patientName = (record?: FamilyPlanningDTO) => {
	if (!record?.patient) {
		return '';
	}
	return (
		[record.patient.firstName, record.patient.secondName]
			.filter(Boolean)
			.join(' ') ||
		record.patient.name ||
		''
	);
};

const displayDate = (value?: string) => {
	if (!value) {
		return '';
	}
	const parsedDate = new Date(value);
	return Number.isNaN(parsedDate.getTime())
		? value
		: new Intl.DateTimeFormat('en-GB').format(parsedDate);
};

const errorText = (error: unknown) => {
	const asRecord = (value: unknown): Record<string, unknown> | undefined =>
		typeof value === 'object' && value !== null
			? (value as Record<string, unknown>)
			: undefined;
	const getMessage = (value: unknown) =>
		typeof value === 'string' && value.trim() && value !== 'ajax error'
			? value
			: undefined;
	const errorRecord = asRecord(error);
	const response = asRecord(errorRecord?.response);
	const responseData = asRecord(response?.data);
	const errorData = asRecord(errorRecord?.data);
	const message =
		getMessage(responseData?.message) ??
		getMessage(response?.message) ??
		getMessage(errorData?.message) ??
		getMessage(errorRecord?.message) ??
		getMessage(errorRecord?.error);
	if (message) {
		return message;
	}
	return 'The request could not be completed. Please try again.';
};

export const FamilyPlanningActivity = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const familyPlanningApi = useMemo(
		() => new FamilyPlanningApi(customConfiguration()),
		[],
	);
	const typologiesApi = useMemo(
		() => new TypologiesApi(customConfiguration()),
		[],
	);
	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const [filters, setFilters] = useState<FilterValues>(defaultFilters);
	const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
	const [records, setRecords] = useState<FamilyPlanningDTO[]>([]);
	const [counts, setCounts] = useState<Record<string, number>>({});
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(RECORD_PAGE_SIZE);
	const pageSizeRef = useRef(pageSize);
	pageSizeRef.current = pageSize;
	const [totalPages, setTotalPages] = useState(0);
	const [totalElements, setTotalElements] = useState(0);
	const [methods, setMethods] = useState<FamilyPlanningTypologyDTO[]>([]);
	const [visitTypes, setVisitTypes] = useState<FamilyPlanningTypologyDTO[]>([]);
	const [selected, setSelected] = useState<FamilyPlanningDTO | null>(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [modal, setModal] = useState<ModalState | null>(null);
	const [form, setForm] = useState<FormValues>(initialFormValues);

	const loadDetail = useCallback(
		async (id: number) => {
			const detail = await firstValueFrom(
				wrapper(() => familyPlanningApi.getFamilyPlanning({ id })),
			);
			setSelected(detail);
		},
		[familyPlanningApi],
	);

	const loadRecords = useCallback(
		async (
			currentFilters: FilterValues,
			currentStatus: StatusFilter,
			preferredId?: number,
			requestPage = 0,
			requestSize = pageSizeRef.current,
		) => {
			setLoading(true);
			setPage(requestPage);
			setError('');
			try {
				const result = await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.search({
							patient: currentFilters.patient || undefined,
							methodCode: currentFilters.methodCode || undefined,
							status: currentStatus === 'ALL' ? undefined : currentStatus,
							registrationFrom: currentFilters.registrationFrom || undefined,
							registrationTo: currentFilters.registrationTo || undefined,
							page: requestPage,
							size: requestSize,
						}),
					),
				);
				const nextRecords = result.data ?? [];
				const nextTotalElements = result.totalElements ?? nextRecords.length;
				setRecords(nextRecords);
				setCounts(result.counts ?? {});
				setTotalElements(nextTotalElements);
				setTotalPages(Math.ceil(nextTotalElements / requestSize));
				const nextSelectedId =
					nextRecords.find((record) => record.id === preferredId)?.id ??
					nextRecords[0]?.id;
				if (nextSelectedId !== undefined) {
					await loadDetail(nextSelectedId);
				} else {
					setSelected(null);
				}
			} catch (requestError) {
				setError(errorText(requestError));
				setRecords([]);
				setSelected(null);
				setTotalElements(0);
				setTotalPages(0);
			} finally {
				setLoading(false);
			}
		},
		[familyPlanningApi, loadDetail],
	);

	const loadTypologies = useCallback(async () => {
		try {
			const [methodOptions, visitOptions] = await Promise.all([
				firstValueFrom(
					wrapper(() =>
						typologiesApi.getTypologies({
							family: 'FAMILYPLANNINGMETHODTYPE',
						}),
					),
				),
				firstValueFrom(
					wrapper(() =>
						typologiesApi.getTypologies({
							family: 'FAMILYPLANNINGVISITTYPE',
						}),
					),
				),
			]);
			setMethods(methodOptions);
			setVisitTypes(visitOptions);
		} catch (requestError) {
			setError(errorText(requestError));
		}
	}, [typologiesApi]);

	useEffect(() => {
		const initialFilters = defaultFilters();
		setFilters(initialFilters);
		void loadTypologies();
		void loadRecords(initialFilters, 'ALL', undefined, 0);
	}, [loadRecords, loadTypologies]);

	const updateFilter = (key: keyof FilterValues, value: string) => {
		setFilters((current) => ({ ...current, [key]: value }));
	};

	const showModal = (kind: ModalKind, visit?: FamilyPlanningVisitDTO) => {
		const initial = initialFormValues();
		if (kind === 'edit-record' && selected) {
			initial.patientCode = String(selected.patient?.code ?? '');
			initial.methodCode = selected.currentMethod?.code ?? '';
			initial.status = selected.status ?? FPStatus.Active;
			initial.registrationDate = dateOnly(selected.registrationDate);
			initial.notes = selected.notes ?? '';
		}
		if ((kind === 'new-visit' || kind === 'edit-visit') && visit) {
			initial.visitDate = dateOnly(visit.visitDate);
			initial.visitTypeCode = visit.visitType?.code ?? '';
			initial.nextAppointmentDate = dateOnly(visit.nextAppointmentDate);
			initial.notes = visit.notes ?? '';
		} else if (kind === 'new-visit') {
			initial.visitTypeCode = visitTypes[0]?.code ?? '';
		}
		if (kind === 'new-record') {
			initial.methodCode = methods[0]?.code ?? '';
		}
		if (kind === 'change-method' && selected) {
			initial.methodCode =
				methods.find((method) => method.code !== selected.currentMethod?.code)
					?.code ?? '';
		}
		setForm(initial);
		setModal({ kind, visit });
		setError('');
	};

	const reload = async (preferredId = selected?.id) => {
		await loadRecords(filters, statusFilter, preferredId, page);
	};

	const submitModal = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!modal) {
			return;
		}
		if (modal.kind === 'new-record' && !form.patientCode) {
			setError(t('maternity.fp.patient_required'));
			return;
		}
		setSaving(true);
		setError('');
		try {
			if (modal.kind === 'new-record' && form.status === FPStatus.Active) {
				const activeRecords = await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.search({
							patient: form.patientCode,
							status: FPStatus.Active,
							page: 0,
							size: 1,
						}),
					),
				);
				if ((activeRecords.totalElements ?? 0) > 0) {
					setError(t('maternity.fp.already_active_record'));
					return;
				}
			}
			if (modal.kind === 'new-record' || modal.kind === 'edit-record') {
				const request: FamilyPlanningRequestDTO = {
					patientCode: Number(form.patientCode),
					methodCode: form.methodCode,
					status: form.status,
					registrationDate: localDateTime(form.registrationDate),
					notes: form.notes || undefined,
				};
				const saved =
					modal.kind === 'new-record'
						? await firstValueFrom(
								wrapper(() =>
									familyPlanningApi.createFamilyPlanning({
										familyPlanningRequestDTO: request,
									}),
								),
							)
						: await firstValueFrom(
								wrapper(() =>
									familyPlanningApi.updateFamilyPlanning({
										id: selected?.id ?? 0,
										familyPlanningRequestDTO: request,
									}),
								),
							);
				setModal(null);
				if (modal.kind === 'new-record') {
					const nextFilters: FilterValues = {
						patient: form.patientCode,
						methodCode: '',
						registrationFrom: '',
						registrationTo: '',
					};
					setFilters(nextFilters);
					setStatusFilter('ALL');
					await loadRecords(nextFilters, 'ALL', saved.id, 0);
				} else {
					await reload(saved.id);
				}
			} else if (modal.kind === 'new-visit' || modal.kind === 'edit-visit') {
				if (!selected?.id) {
					return;
				}
				const request: FamilyPlanningVisitRequestDTO = {
					visitDate: localDateTime(form.visitDate),
					visitTypeCode: form.visitTypeCode,
					nextAppointmentDate: form.nextAppointmentDate || undefined,
					notes: form.notes || undefined,
				};
				if (modal.kind === 'new-visit') {
					await firstValueFrom(
						wrapper(() =>
							familyPlanningApi.createVisit({
								id: selected.id ?? 0,
								familyPlanningVisitRequestDTO: request,
							}),
						),
					);
				} else if (modal.visit?.id) {
					await firstValueFrom(
						wrapper(() =>
							familyPlanningApi.updateFamilyPlanningVisit({
								id: selected.id ?? 0,
								visitId: modal.visit?.id ?? 0,
								familyPlanningVisitRequestDTO: request,
							}),
						),
					);
				}
				setModal(null);
				await reload();
			} else if (modal.kind === 'change-method' && selected?.id) {
				const request: FamilyPlanningMethodChangeDTO = {
					methodCode: form.methodCode,
					date: form.date,
					reason: form.reason || undefined,
				};
				await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.changeMethod({
							id: selected.id ?? 0,
							familyPlanningMethodChangeDTO: request,
						}),
					),
				);
				setModal(null);
				await reload();
			} else if (modal.kind === 'stop' && selected?.id) {
				const request: FamilyPlanningStatusChangeDTO = {
					date: form.date,
					reason: form.reason || undefined,
				};
				await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.stopFamilyPlanning({
							id: selected.id ?? 0,
							familyPlanningStatusChangeDTO: request,
						}),
					),
				);
				setModal(null);
				await reload();
			} else if (modal.kind === 'delete-record' && selected?.id) {
				await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.deleteFamilyPlanning({ id: selected.id ?? 0 }),
					),
				);
				setModal(null);
				await reload();
			} else if (
				modal.kind === 'delete-visit' &&
				selected?.id &&
				modal.visit?.id
			) {
				await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.deleteVisit({
							id: selected.id ?? 0,
							visitId: modal.visit?.id ?? 0,
						}),
					),
				);
				setModal(null);
				await reload();
			}
		} catch (requestError) {
			setError(errorText(requestError));
		} finally {
			setSaving(false);
		}
	};

	const title = (kind: ModalKind) => {
		switch (kind) {
			case 'new-record':
				return t('maternity.fp.new_record');
			case 'edit-record':
				return t('maternity.fp.edit_record');
			case 'new-visit':
				return t('maternity.fp.new_visit');
			case 'edit-visit':
				return t('maternity.fp.edit_visit');
			case 'change-method':
				return t('maternity.fp.change_method');
			case 'stop':
				return t('maternity.fp.stop_record');
			case 'delete-record':
				return t('maternity.fp.delete_record');
			case 'delete-visit':
				return t('maternity.fp.delete_visit');
		}
	};

	const isDelete =
		modal?.kind === 'delete-record' || modal?.kind === 'delete-visit';

	return (
		<div className="family-planning maternityRegister">
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={{
					[t('nav.maternity')]: PATHS.maternity,
					[t('maternity.family_planning')]: PATHS.maternity_family_planning,
				}}
			/>
			<MaternityRegisterHeader
				subtitleKey="maternity.family_planning_subtitle"
				actions={[
					{
						labelKey: 'maternity.export_excel',
						Icon: DownloadOutlinedIcon,
						dataCy: 'export-excel-button',
					},
					{
						labelKey: 'maternity.register_report',
						Icon: DescriptionOutlinedIcon,
						dataCy: 'register-report-button',
					},
					{
						labelKey: 'maternity.new_fp_record',
						Icon: AddIcon,
						dataCy: 'new-fp-record-button',
						primary: true,
						onClick: () => showModal('new-record'),
					},
				]}
			/>
			<main className="family-planning__page">
				<section className="fp-filters" aria-label={t('maternity.fp.filters')}>
					<form
						className="fp-filters__grid"
						data-cy="fp-filter-form"
						onSubmit={(event) => {
							event.preventDefault();
							void loadRecords(filters, statusFilter, selected?.id, 0);
						}}
					>
						<label className="fp-field fp-field--patient">
							<span>{t('maternity.fp.patient')}</span>
							<input
								data-cy="fp-filter-patient"
								value={filters.patient}
								onChange={(event) =>
									updateFilter('patient', event.target.value)
								}
								placeholder={t('maternity.fp.name_or_code')}
							/>
						</label>
						<label className="fp-field">
							<span>{t('maternity.fp.method')}</span>
							<select
								data-cy="fp-filter-method"
								value={filters.methodCode}
								onChange={(event) =>
									updateFilter('methodCode', event.target.value)
								}
							>
								<option value="">{t('maternity.fp.all_methods')}</option>
								{methods.map((method) => (
									<option key={method.code} value={method.code}>
										{method.description}
									</option>
								))}
							</select>
						</label>
						<label className="fp-field">
							<span>{t('maternity.fp.registration_from')}</span>
							<input
								data-cy="fp-filter-registration-from"
								type="date"
								value={filters.registrationFrom}
								onChange={(event) =>
									updateFilter('registrationFrom', event.target.value)
								}
							/>
						</label>
						<label className="fp-field">
							<span>{t('maternity.fp.registration_to')}</span>
							<input
								data-cy="fp-filter-registration-to"
								type="date"
								value={filters.registrationTo}
								onChange={(event) =>
									updateFilter('registrationTo', event.target.value)
								}
							/>
						</label>
						<div className="fp-filters__actions">
							<button
								className="fp-button fp-button--primary fp-search"
								data-cy="fp-search"
								type="submit"
							>
								<SearchIcon fontSize="small" />
								{t('maternity.fp.search')}
							</button>
							<button
								className="fp-button fp-button--text"
								data-cy="fp-reset"
								type="button"
								onClick={() => {
									const reset = defaultFilters();
									setFilters(reset);
									setStatusFilter('ALL');
									void loadRecords(reset, 'ALL', undefined, 0);
								}}
							>
								{t('maternity.fp.reset')}
							</button>
						</div>
					</form>
					<fieldset
						className="fp-status-tabs"
						aria-label={t('maternity.fp.status')}
					>
						{statusOptions.map((option) => (
							<button
								key={option.value}
								className={`fp-status-tab${statusFilter === option.value ? ' is-selected' : ''}`}
								data-cy={`fp-status-${option.label}`}
								type="button"
								aria-pressed={statusFilter === option.value}
								onClick={() => {
									setStatusFilter(option.value);
									void loadRecords(filters, option.value, selected?.id, 0);
								}}
							>
								{t(`maternity.fp.status_${option.label}`)} ·{' '}
								{option.value === 'ALL'
									? Object.values(counts).reduce(
											(total, count) => total + count,
											0,
										)
									: (counts[option.value] ?? 0)}
							</button>
						))}
					</fieldset>
				</section>

				{error && (
					<div className="fp-error" role="alert" data-cy="fp-error">
						{error}
					</div>
				)}

				<div className="fp-workspace">
					<section className="fp-list" aria-label={t('maternity.fp.records')}>
						<header className="fp-list__header">
							<h1>{t('maternity.fp.title')}</h1>
						</header>
						{loading ? (
							<p className="fp-empty" data-cy="fp-loading">
								{t('maternity.fp.loading')}
							</p>
						) : records.length === 0 ? (
							<p className="fp-empty" data-cy="fp-empty-list">
								{t('maternity.fp.empty_list')}
							</p>
						) : (
							<div className="fp-list__cards">
								{records.map((record) => (
									<button
										key={record.id}
										className={`fp-record-card${selected?.id === record.id ? ' is-selected' : ''}`}
										data-cy="fp-record-card"
										type="button"
										onClick={() => record.id && void loadDetail(record.id)}
									>
										<span
											className={`fp-status fp-status--${statusClassName[record.status ?? FPStatus.Active]}`}
										>
											{t(
												`maternity.fp.status_${statusOptions.find((status) => status.value === record.status)?.label ?? 'active'}`,
											)}
										</span>
										<strong>{patientName(record)}</strong>
										<span>
											FP-{record.id} · {t('maternity.fp.code')}{' '}
											{record.patient?.code} ·{' '}
											{record.currentMethod?.description ??
												t('maternity.fp.no_method')}
										</span>
										<span>
											{t('maternity.fp.registered')}:{' '}
											{displayDate(record.registrationDate)}
										</span>
										<span>
											{record.nextAppointmentDate
												? `${t('maternity.fp.next')}: ${displayDate(record.nextAppointmentDate)}`
												: t('maternity.fp.no_follow_up')}
										</span>
									</button>
								))}
							</div>
						)}
						<Pagination
							page={page}
							totalPages={totalPages}
							totalElements={totalElements}
							pageSize={pageSize}
							setPageSize={(nextPageSize) => {
								pageSizeRef.current = nextPageSize;
								setPageSize(nextPageSize);
							}}
							className="fp-record-pagination"
							setPage={(nextPage) =>
								void loadRecords(
									filters,
									statusFilter,
									undefined,
									nextPage,
									pageSizeRef.current,
								)
							}
						/>
					</section>

					<section className="fp-detail" aria-label={t('maternity.fp.details')}>
						{selected ? (
							<>
								<header className="fp-detail__header">
									<div>
										<p className="fp-detail__eyebrow">
											FP-{selected.id} · {t('maternity.fp.registered')}{' '}
											{displayDate(selected.registrationDate)}
										</p>
										<h2>{patientName(selected)}</h2>
										<p className="fp-detail__patient">
											{t('maternity.fp.code')} {selected.patient?.code}
											{selected.patient?.age
												? ` · ${selected.patient.age} ${t('maternity.fp.years')}`
												: ''}
										</p>
									</div>
									<span
										className={`fp-status fp-status--${statusClassName[selected.status ?? FPStatus.Active]}`}
									>
										{t(
											`maternity.fp.status_${statusOptions.find((status) => status.value === selected.status)?.label ?? 'active'}`,
										)}
									</span>
								</header>

								<div className="fp-summary">
									<div className="fp-summary__card">
										<span>{t('maternity.fp.current_method')}</span>
										<strong>
											{selected.currentMethod?.description ??
												t('maternity.fp.no_method')}
										</strong>
										<small>
											{t('maternity.fp.since')}{' '}
											{displayDate(selected.methodHistory?.at(-1)?.startDate)}
										</small>
									</div>
									<div className="fp-summary__card">
										<span>{t('maternity.fp.next_appointment')}</span>
										<strong>
											{selected.nextAppointmentDate
												? displayDate(selected.nextAppointmentDate)
												: t('maternity.fp.not_planned')}
										</strong>
									</div>
								</div>

								<div className="fp-actions">
									<button
										className="fp-button fp-button--primary"
										data-cy="fp-open-visits"
										type="button"
										onClick={() =>
											selected.id &&
											navigate(
												PATHS.maternity_family_planning_visits.replace(
													':id',
													String(selected.id),
												),
											)
										}
									>
										{t('maternity.fp.open_visits')} (
										{selected.visits?.length ?? 0})
									</button>
									<button
										className="fp-button"
										data-cy="fp-change-method"
										type="button"
										onClick={() => showModal('change-method')}
									>
										{t('maternity.fp.change_method')}
									</button>
									<button
										className="fp-button"
										data-cy="fp-edit-record"
										type="button"
										onClick={() => showModal('edit-record')}
									>
										{t('maternity.fp.edit_record')}
									</button>
									<button
										className="fp-button fp-button--danger-outline"
										data-cy="fp-stop-record"
										type="button"
										disabled={selected.status === FPStatus.Stopped}
										onClick={() => showModal('stop')}
									>
										{t('maternity.fp.stop_record')}
									</button>
									<button
										className="fp-icon-button fp-icon-button--danger"
										data-cy="fp-delete-record"
										type="button"
										aria-label={t('maternity.fp.delete_record')}
										onClick={() => showModal('delete-record')}
									>
										<DeleteOutlineIcon fontSize="small" />
									</button>
								</div>

								<div className="fp-history">
									<section className="fp-history__methods">
										<h3>{t('maternity.fp.method_history')}</h3>
										{selected.methodHistory?.length ? (
											<ol className="fp-timeline" data-cy="fp-method-history">
												{[...selected.methodHistory]
													.reverse()
													.map((history) => (
														<li key={history.id}>
															<strong>{history.method?.description}</strong>
															<span>
																{displayDate(history.startDate)} →{' '}
																{history.endDate
																	? displayDate(history.endDate)
																	: t('maternity.fp.ongoing')}
															</span>
															{history.stopReason && (
																<small>{history.stopReason}</small>
															)}
														</li>
													))}
											</ol>
										) : (
											<p className="fp-history__empty">
												{t('maternity.fp.empty_history')}
											</p>
										)}
									</section>
								</div>
							</>
						) : (
							<div className="fp-detail__blank" data-cy="fp-empty-detail">
								<p>{t('maternity.fp.select_or_create')}</p>
							</div>
						)}
					</section>
				</div>
			</main>
			<Footer />

			{modal && (
				<div className="fp-modal-backdrop" role="presentation">
					<section
						className="fp-modal"
						role="dialog"
						aria-modal="true"
						aria-labelledby="fp-modal-title"
						data-cy="fp-modal"
					>
						<form onSubmit={submitModal}>
							<header className="fp-modal__header">
								<h2 id="fp-modal-title">{title(modal.kind)}</h2>
								<button
									className="fp-modal__close"
									type="button"
									aria-label={t('maternity.fp.cancel')}
									onClick={() => setModal(null)}
								>
									×
								</button>
							</header>
							{error && (
								<p
									className="fp-modal__error"
									role="alert"
									data-cy="fp-modal-error"
								>
									{error}
								</p>
							)}
							{isDelete ? (
								<p className="fp-modal__confirm">
									{modal.kind === 'delete-record'
										? t('maternity.fp.confirm_delete_record')
										: t('maternity.fp.confirm_delete_visit')}
								</p>
							) : (
								<div className="fp-modal__fields">
									{(modal.kind === 'new-record' ||
										modal.kind === 'edit-record') && (
										<>
											{modal.kind === 'new-record' && (
												<PatientPicker
													fieldName="patient"
													fieldValue={Number(form.patientCode) || 0}
													label={t('maternity.fp.patient')}
													isValid={Boolean(error && !form.patientCode)}
													errorText={!form.patientCode ? error : ''}
													onBlur={(_event, patient: PatientDTO) => {
														if (patient.code) {
															setForm((current) => ({
																...current,
																patientCode: String(patient.code),
															}));
														}
													}}
													onPatientSelect={(patient) => {
														setForm((current) => ({
															...current,
															patientCode: String(patient?.code ?? ''),
														}));
														setError('');
													}}
												/>
											)}
											<label className="fp-field">
												<span>{t('maternity.fp.method')}</span>
												<select
													data-cy="fp-form-method"
													required
													value={form.methodCode}
													onChange={(event) =>
														setForm((current) => ({
															...current,
															methodCode: event.target.value,
														}))
													}
												>
													<option value="" disabled>
														{t('maternity.fp.select_method')}
													</option>
													{methods.map((method) => (
														<option key={method.code} value={method.code}>
															{method.description}
														</option>
													))}
												</select>
											</label>
											<label className="fp-field">
												<span>{t('maternity.fp.registration_date')}</span>
												<input
													data-cy="fp-form-registration-date"
													type="date"
													required
													max={today()}
													value={form.registrationDate}
													onChange={(event) =>
														setForm((current) => ({
															...current,
															registrationDate: event.target.value,
														}))
													}
												/>
											</label>
											{modal.kind === 'new-record' && (
												<label className="fp-field">
													<span>{t('maternity.fp.status')}</span>
													<select
														data-cy="fp-form-status"
														required
														value={form.status}
														onChange={(event) =>
															setForm((current) => ({
																...current,
																status: event.target.value as FPStatus,
															}))
														}
													>
														{creationStatusOptions.map((status) => (
															<option key={status.value} value={status.value}>
																{t(`maternity.fp.status_${status.label}`)}
															</option>
														))}
													</select>
												</label>
											)}
										</>
									)}
									{(modal.kind === 'new-visit' ||
										modal.kind === 'edit-visit') && (
										<>
											<label className="fp-field">
												<span>{t('maternity.fp.visit_date')}</span>
												<input
													data-cy="fp-form-visit-date"
													type="date"
													required
													max={today()}
													value={form.visitDate}
													onChange={(event) =>
														setForm((current) => ({
															...current,
															visitDate: event.target.value,
														}))
													}
												/>
											</label>
											<label className="fp-field">
												<span>{t('maternity.fp.visit_type')}</span>
												<select
													data-cy="fp-form-visit-type"
													required
													value={form.visitTypeCode}
													onChange={(event) =>
														setForm((current) => ({
															...current,
															visitTypeCode: event.target.value,
														}))
													}
												>
													<option value="" disabled>
														{t('maternity.fp.select_visit_type')}
													</option>
													{visitTypes.map((visitType) => (
														<option key={visitType.code} value={visitType.code}>
															{visitType.description}
														</option>
													))}
												</select>
											</label>
											<label className="fp-field">
												<span>{t('maternity.fp.next_appointment')}</span>
												<input
													data-cy="fp-form-next-appointment"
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
										</>
									)}
									{modal.kind === 'change-method' && (
										<>
											<label className="fp-field">
												<span>{t('maternity.fp.method')}</span>
												<select
													data-cy="fp-form-method"
													required
													value={form.methodCode}
													onChange={(event) =>
														setForm((current) => ({
															...current,
															methodCode: event.target.value,
														}))
													}
												>
													<option value="" disabled>
														{t('maternity.fp.select_method')}
													</option>
													{methods
														.filter(
															(method) =>
																method.code !== selected?.currentMethod?.code,
														)
														.map((method) => (
															<option key={method.code} value={method.code}>
																{method.description}
															</option>
														))}
												</select>
											</label>
											<label className="fp-field">
												<span>{t('maternity.fp.change_date')}</span>
												<input
													data-cy="fp-form-change-date"
													type="date"
													required
													max={today()}
													value={form.date}
													onChange={(event) =>
														setForm((current) => ({
															...current,
															date: event.target.value,
														}))
													}
												/>
											</label>
										</>
									)}
									{modal.kind === 'stop' && (
										<label className="fp-field">
											<span>{t('maternity.fp.stop_date')}</span>
											<input
												data-cy="fp-form-stop-date"
												type="date"
												required
												max={today()}
												value={form.date}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														date: event.target.value,
													}))
												}
											/>
										</label>
									)}
									{(modal.kind === 'edit-record' ||
										modal.kind === 'new-record' ||
										modal.kind === 'new-visit' ||
										modal.kind === 'edit-visit' ||
										modal.kind === 'change-method' ||
										modal.kind === 'stop') && (
										<label className="fp-field fp-field--full">
											<span>
												{modal.kind === 'change-method' || modal.kind === 'stop'
													? t('maternity.fp.reason')
													: t('maternity.fp.notes')}
											</span>
											<textarea
												data-cy="fp-form-notes"
												rows={3}
												value={
													modal.kind === 'change-method' ||
													modal.kind === 'stop'
														? form.reason
														: form.notes
												}
												onChange={(event) =>
													setForm((current) =>
														modal.kind === 'change-method' ||
														modal.kind === 'stop'
															? {
																	...current,
																	reason: event.target.value,
																}
															: {
																	...current,
																	notes: event.target.value,
																},
													)
												}
											/>
										</label>
									)}
								</div>
							)}
							<footer className="fp-modal__actions">
								<button
									className="fp-button"
									type="button"
									data-cy="fp-modal-cancel"
									onClick={() => setModal(null)}
								>
									{t('maternity.fp.cancel')}
								</button>
								<button
									className={`fp-button ${isDelete ? 'fp-button--danger' : 'fp-button--primary'}`}
									type="submit"
									data-cy="fp-modal-save"
									disabled={saving}
								>
									{saving
										? t('maternity.fp.saving')
										: isDelete
											? t('maternity.fp.delete')
											: t('maternity.fp.save')}
								</button>
							</footer>
						</form>
					</section>
				</div>
			)}
		</div>
	);
};

export default FamilyPlanningActivity;
