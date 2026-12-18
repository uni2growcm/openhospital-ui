import AddIcon from '@mui/icons-material/Add';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import SearchIcon from '@mui/icons-material/Search';
import {
	Collapse,
	IconButton,
	ListItemIcon,
	ListItemText,
	Menu,
	MenuItem,
} from '@mui/material';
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
import { PATHS } from '~/consts';
import {
	type HIVInfantDTO,
	HIVInfantFeedingType,
	HIVInfantFollowUpApi,
	type HIVInfantRequestDTO,
	HIVInfantStatus,
	HIVPCRResult,
	type HIVVisitRequestDTO,
	type PatientDTO,
} from '~/generated';
import { customConfiguration } from '~/libraries/apiUtils/configuration';
import { wrapper } from '~/libraries/apiUtils/wrapper';
import { useAppSelector } from '~/libraries/hooks/redux';
import warningIcon from '../../../../assets/warning-icon.png';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import PatientPicker from '../../../accessories/patientPicker/PatientPicker';
import Table from '../../../accessories/table/Table';
import { MaternityRegisterHeader } from '../registerActivity/MaternityRegisterActivity';
import './styles.scss';

type InfantFilters = {
	patient: string;
	status: '' | HIVInfantStatus;
	feedingType: '' | HIVInfantFeedingType;
	ageFromMonths: string;
	ageToMonths: string;
	registrationFrom: string;
	registrationTo: string;
	followUpFrom: string;
	followUpTo: string;
};

type ModalState =
	| { kind: 'enrol' }
	| { kind: 'edit-infant'; infant: HIVInfantDTO }
	| { kind: 'new-visit'; infant: HIVInfantDTO }
	| null;

type InfantForm = {
	patientCode: string;
	motherCode: string;
	registrationDate: string;
	birthWeight: string;
	gestationalAge: string;
	feedingType: HIVInfantFeedingType;
	status: HIVInfantStatus;
	followUpStartDate: string;
	followUpEndDate: string;
	notes: string;
	includeFirstVisit: boolean;
	visitDate: string;
	pcrResult: '' | HIVPCRResult;
	nextAppointmentDate: string;
	visitNotes: string;
};

const PAGE_SIZE = 20;
const today = () => format(new Date(), 'yyyy-MM-dd');

const emptyFilters = (): InfantFilters => ({
	patient: '',
	status: '',
	feedingType: '',
	ageFromMonths: '',
	ageToMonths: '',
	registrationFrom: '',
	registrationTo: '',
	followUpFrom: '',
	followUpTo: '',
});

const emptyForm = (): InfantForm => ({
	patientCode: '',
	motherCode: '',
	registrationDate: today(),
	birthWeight: '',
	gestationalAge: '',
	feedingType: HIVInfantFeedingType.Maternal,
	status: HIVInfantStatus.Active,
	followUpStartDate: today(),
	followUpEndDate: '',
	notes: '',
	includeFirstVisit: false,
	visitDate: today(),
	pcrResult: '',
	nextAppointmentDate: '',
	visitNotes: '',
});

const fullName = (patient?: HIVInfantDTO['patient']) =>
	[patient?.firstName, patient?.secondName].filter(Boolean).join(' ') ||
	patient?.name ||
	'—';

const dateOnly = (value?: string) => value?.slice(0, 10) ?? '';

const displayDate = (value?: string) => {
	if (!value) {
		return '—';
	}
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime())
		? value
		: new Intl.DateTimeFormat('en-GB').format(parsed);
};

const optionalNumber = (value: string) =>
	value.trim() === '' ? undefined : Number(value);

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

const csvCell = (value: string | number | undefined) => {
	const text = String(value ?? '');
	const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
	return `"${safeText.replaceAll('"', '""')}"`;
};

const exportInfants = (infants: HIVInfantDTO[]) => {
	const rows = [
		[
			'Infant',
			'Age (months)',
			'Parent',
			'Feeding',
			'Last PCR',
			'Last visit',
			'Next appointment',
			'Status',
		],
		...infants.map((infant) => [
			fullName(infant.patient),
			infant.ageMonths,
			fullName(infant.mother),
			infant.feedingType,
			infant.lastPCRResult,
			dateOnly(infant.lastVisitDate),
			infant.nextAppointmentDate,
			infant.status,
		]),
	];
	const content = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
	const url = URL.createObjectURL(
		new Blob([content], { type: 'text/csv;charset=utf-8' }),
	);
	const link = document.createElement('a');
	link.href = url;
	link.download = 'hiv-exposed-infants.csv';
	link.click();
	URL.revokeObjectURL(url);
};

export const HivInfantsActivity = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const api = useMemo(
		() => new HIVInfantFollowUpApi(customConfiguration()),
		[],
	);
	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const [filters, setFilters] = useState<InfantFilters>(emptyFilters);
	const [filtersOpen, setFiltersOpen] = useState(true);
	const [infants, setInfants] = useState<HIVInfantDTO[]>([]);
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(PAGE_SIZE);
	const pageSizeRef = useRef(pageSize);
	pageSizeRef.current = pageSize;
	const [totalElements, setTotalElements] = useState(0);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [modalError, setModalError] = useState('');
	const [modal, setModal] = useState<ModalState>(null);
	const [confirmSave, setConfirmSave] = useState(false);
	const [actionMenu, setActionMenu] = useState<{
		anchor: HTMLElement;
		row: any;
	} | null>(null);
	const [form, setForm] = useState<InfantForm>(emptyForm);
	const [selectedInfant, setSelectedInfant] = useState<PatientDTO | undefined>(
		undefined,
	);
	const [selectedParent, setSelectedParent] = useState<PatientDTO | undefined>(
		undefined,
	);

	const loadInfants = useCallback(
		async (
			activeFilters: InfantFilters,
			requestPage = 0,
			requestSize = pageSizeRef.current,
		) => {
			setLoading(true);
			setError('');
			try {
				const result = await firstValueFrom(
					wrapper(() =>
						api.searchHivInfants({
							patient: activeFilters.patient.trim() || undefined,
							status: activeFilters.status || undefined,
							feedingType: activeFilters.feedingType || undefined,
							ageFromMonths: optionalNumber(activeFilters.ageFromMonths),
							ageToMonths: optionalNumber(activeFilters.ageToMonths),
							registrationFrom: activeFilters.registrationFrom || undefined,
							registrationTo: activeFilters.registrationTo || undefined,
							followUpFrom: activeFilters.followUpFrom || undefined,
							followUpTo: activeFilters.followUpTo || undefined,
							page: requestPage,
							size: requestSize,
						}),
					),
				);
				const nextInfants = result.data ?? [];
				setInfants(nextInfants);
				setPage(requestPage);
				setTotalElements(result.totalElements ?? nextInfants.length);
			} catch (requestError) {
				setError(errorText(requestError, t));
				setInfants([]);
				setTotalElements(0);
			} finally {
				setLoading(false);
			}
		},
		[api, t],
	);

	useEffect(() => {
		void loadInfants(emptyFilters());
	}, [loadInfants]);

	const updateFilter = (key: keyof InfantFilters, value: string) => {
		setFilters((current) => ({ ...current, [key]: value }));
	};

	const applyFilters = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		void loadInfants(filters, 0);
	};

	const resetFilters = () => {
		const reset = emptyFilters();
		setFilters(reset);
		void loadInfants(reset, 0);
	};

	const closeModal = () => {
		setModal(null);
		setModalError('');
	};

	const openModal = (nextModal: ModalState) => {
		setForm(emptyForm());
		setSelectedInfant(undefined);
		setSelectedParent(undefined);
		if (nextModal?.kind === 'edit-infant') {
			const infant = nextModal.infant;
			setSelectedInfant(infant.patient);
			setSelectedParent(infant.mother);
			setForm({
				...emptyForm(),
				patientCode: String(infant.patient?.code ?? ''),
				motherCode: String(infant.mother?.code ?? ''),
				registrationDate: dateOnly(infant.registrationDate),
				birthWeight: infant.birthWeight?.toString() ?? '',
				gestationalAge: infant.gestationalAge?.toString() ?? '',
				feedingType: infant.feedingType ?? HIVInfantFeedingType.Maternal,
				status: infant.status ?? HIVInfantStatus.Active,
				followUpStartDate: dateOnly(infant.followUpStartDate),
				followUpEndDate: dateOnly(infant.followUpEndDate),
				notes: infant.notes ?? '',
			});
		}
		if (nextModal?.kind === 'new-visit') {
			setForm((current) => ({
				...current,
				visitDate: today(),
			}));
		}
		setModal(nextModal);
		setModalError('');
	};

	const saveModal = async () => {
		if (!modal) {
			return;
		}
		setSaving(true);
		setModalError('');
		try {
			if (modal.kind === 'enrol') {
				if (!form.patientCode) {
					setModalError(t('maternity.hiv.patient_required'));
					return;
				}
				const firstVisit: HIVVisitRequestDTO | undefined =
					form.includeFirstVisit
						? {
								visitDate: `${form.visitDate}T00:00:00`,
								pcrResult: form.pcrResult || undefined,
								nextAppointmentDate: form.nextAppointmentDate || undefined,
								notes: form.visitNotes || undefined,
							}
						: undefined;
				const request: HIVInfantRequestDTO = {
					patientCode: Number(form.patientCode),
					motherCode: optionalNumber(form.motherCode),
					registrationDate: `${form.registrationDate}T00:00:00`,
					birthWeight: optionalNumber(form.birthWeight),
					gestationalAge: optionalNumber(form.gestationalAge),
					feedingType: form.feedingType,
					status: form.status,
					followUpStartDate: form.followUpStartDate,
					followUpEndDate: form.followUpEndDate || undefined,
					notes: form.notes || undefined,
					firstVisit,
				};
				await firstValueFrom(
					wrapper(() => api.createHivInfant({ hIVInfantRequestDTO: request })),
				);
				closeModal();
				await loadInfants(filters, 0);
			} else if (modal.kind === 'edit-infant') {
				const infant = modal.infant;
				const request: HIVInfantRequestDTO = {
					patientCode: Number(form.patientCode),
					motherCode: optionalNumber(form.motherCode),
					registrationDate: `${form.registrationDate}T00:00:00`,
					birthWeight: optionalNumber(form.birthWeight),
					gestationalAge: optionalNumber(form.gestationalAge),
					feedingType: form.feedingType,
					status: form.status,
					followUpStartDate: form.followUpStartDate,
					followUpEndDate: form.followUpEndDate || undefined,
					notes: form.notes || undefined,
					lock: infant.lock,
				};
				await firstValueFrom(
					wrapper(() =>
						api.updateHivInfant({
							id: infant.id ?? 0,
							hIVInfantRequestDTO: request,
						}),
					),
				);
				closeModal();
				await loadInfants(filters, page);
			} else if (modal.kind === 'new-visit') {
				const request: HIVVisitRequestDTO = {
					visitDate: `${form.visitDate}T00:00:00`,
					pcrResult: form.pcrResult || undefined,
					nextAppointmentDate: form.nextAppointmentDate || undefined,
					notes: form.visitNotes || undefined,
				};
				await firstValueFrom(
					wrapper(() =>
						api.createHivVisit({
							id: modal.infant.id ?? 0,
							hIVVisitRequestDTO: request,
						}),
					),
				);
				closeModal();
				await loadInfants(filters, page);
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
		const todayIso = today();
		const infantPatientCode = Number(form.patientCode);
		const parentCode = Number(form.motherCode);
		if (modal.kind === 'enrol' && !form.patientCode) {
			setModalError(t('maternity.hiv.patient_required'));
			return;
		}
		if (modal.kind !== 'new-visit' && !form.motherCode) {
			setModalError(t('maternity.hiv.parent_required'));
			return;
		}
		if (modal.kind !== 'new-visit' && infantPatientCode === parentCode) {
			setModalError(t('maternity.hiv.parent_same_as_patient'));
			return;
		}
		if (modal.kind !== 'new-visit' && form.registrationDate > todayIso) {
			setModalError(t('maternity.hiv.registration_future_error'));
			return;
		}
		if (
			modal.kind !== 'new-visit' &&
			form.followUpEndDate &&
			form.followUpStartDate &&
			form.followUpEndDate < form.followUpStartDate
		) {
			setModalError(t('maternity.hiv.follow_up_dates_error'));
			return;
		}
		if (form.gestationalAge.trim() !== '') {
			const gestationalAge = Number(form.gestationalAge);
			if (
				!Number.isInteger(gestationalAge) ||
				gestationalAge < 0 ||
				gestationalAge > 42
			) {
				setModalError(t('maternity.hiv.gestational_age_error'));
				return;
			}
		}
		if (form.includeFirstVisit || modal.kind === 'new-visit') {
			if (
				form.nextAppointmentDate &&
				form.nextAppointmentDate <= form.visitDate
			) {
				setModalError(t('maternity.hiv.next_visit_after_visit_error'));
				return;
			}
		}
		setModalError('');
		setConfirmSave(true);
	};

	const deleteRecord = async (row: { infantId?: number }) => {
		if (row.infantId === undefined) {
			return;
		}
		setSaving(true);
		setError('');
		try {
			await firstValueFrom(
				wrapper(() => api.deleteHivInfant({ id: Number(row.infantId) })),
			);
			await loadInfants(filters, page);
		} catch (requestError) {
			setError(errorText(requestError, t));
		} finally {
			setSaving(false);
		}
	};

	const breadcrumbMap = {
		[t('nav.maternity')]: PATHS.maternity,
		[t('maternity.hiv_followup')]: PATHS.maternity_hiv_infants,
	};
	const totalPages = Math.ceil(totalElements / pageSize);

	const tableHeaders = [
		'id',
		'patient',
		'ageMonths',
		'mother',
		'feedingType',
		'lastPCRResult',
		'lastVisitDate',
		'nextAppointmentDate',
		'status',
	];

	const tableLabels = {
		id: t('maternity.hiv.code'),
		patient: t('maternity.hiv.infant'),
		ageMonths: t('maternity.hiv.age_months'),
		mother: t('maternity.hiv.parent'),
		feedingType: t('maternity.hiv.feeding'),
		lastPCRResult: t('maternity.hiv.last_pcr'),
		lastVisitDate: t('maternity.hiv.last_visit'),
		nextAppointmentDate: t('maternity.hiv.next_appointment'),
		status: t('maternity.hiv.status'),
	};

	const tableRows = infants.map((infant) => ({
		id: `HIV-${infant.id ?? ''}`,
		infantId: infant.id,
		patientCode: infant.patient?.code,
		patient: fullName(infant.patient),
		ageMonths: infant.ageMonths ?? '—',
		mother: fullName(infant.mother),
		feedingType: infant.feedingType
			? t(`maternity.hiv.feeding_${infant.feedingType.toLowerCase()}`)
			: '—',
		lastPCRResult: infant.lastPCRResult
			? t(`maternity.hiv.pcr_${infant.lastPCRResult.toLowerCase()}`)
			: '—',
		lastVisitDate: displayDate(infant.lastVisitDate),
		nextAppointmentDate: displayDate(infant.nextAppointmentDate),
		status: infant.status
			? t(`maternity.hiv.status_${infant.status.toLowerCase()}`)
			: '—',
		infant,
	}));

	return (
		<div
			className="hiv-followup maternityRegister"
			data-cy="hiv-infants-activity"
		>
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={breadcrumbMap}
			/>
			<MaternityRegisterHeader
				subtitleKey="maternity.hiv_infants_subtitle"
				actions={[
					{
						labelKey: 'maternity.hiv.excel',
						Icon: DownloadOutlinedIcon,
						dataCy: 'export-excel-button',
						onClick: () => exportInfants(infants),
					},
					{
						labelKey: 'maternity.hiv.new',
						Icon: AddIcon,
						dataCy: 'enrol-infant-button',
						primary: true,
						onClick: () => openModal({ kind: 'enrol' }),
					},
				]}
			/>
			<div className="hiv-followup__page">
				<section
					className="hiv-filters"
					aria-label={t('maternity.hiv.filters')}
				>
					<button
						className="hiv-filters__toggle"
						type="button"
						aria-expanded={filtersOpen}
						onClick={() => setFiltersOpen((open) => !open)}
					>
						<span>{t('maternity.hiv.filters')}</span>
						<ExpandMoreIcon
							className={filtersOpen ? 'hiv-filters__chevron--open' : ''}
						/>
					</button>
					<Collapse in={filtersOpen} timeout={250}>
						<form className="hiv-filters__form" onSubmit={applyFilters}>
							<label className="hiv-field hiv-field--patient">
								<span>{t('maternity.hiv.infant_or_mother')}</span>
								<input
									value={filters.patient}
									onChange={(event) =>
										updateFilter('patient', event.target.value)
									}
									placeholder={t('maternity.hiv.search_name_or_code')}
								/>
							</label>
							<label className="hiv-field">
								<span>{t('maternity.hiv.status')}</span>
								<select
									value={filters.status}
									onChange={(event) =>
										updateFilter('status', event.target.value)
									}
								>
									<option value="">{t('maternity.hiv.all_statuses')}</option>
									{Object.values(HIVInfantStatus).map((status) => (
										<option key={status} value={status}>
											{t(`maternity.hiv.status_${status.toLowerCase()}`)}
										</option>
									))}
								</select>
							</label>
							<label className="hiv-field">
								<span>{t('maternity.hiv.feeding')}</span>
								<select
									value={filters.feedingType}
									onChange={(event) =>
										updateFilter('feedingType', event.target.value)
									}
								>
									<option value="">{t('maternity.hiv.all_feeding')}</option>
									{Object.values(HIVInfantFeedingType).map((feeding) => (
										<option key={feeding} value={feeding}>
											{t(`maternity.hiv.feeding_${feeding.toLowerCase()}`)}
										</option>
									))}
								</select>
							</label>
							<label className="hiv-field">
								<span>{t('maternity.hiv.age_from_months')}</span>
								<input
									placeholder=" "
									type="number"
									min="0"
									value={filters.ageFromMonths}
									onChange={(event) =>
										updateFilter('ageFromMonths', event.target.value)
									}
								/>
							</label>
							<label className="hiv-field">
								<span>{t('maternity.hiv.age_to_months')}</span>
								<input
									placeholder=" "
									type="number"
									min="0"
									value={filters.ageToMonths}
									onChange={(event) =>
										updateFilter('ageToMonths', event.target.value)
									}
								/>
							</label>
							<label className="hiv-field">
								<span>{t('maternity.hiv.registration_from')}</span>
								<input
									placeholder=" "
									type="date"
									value={filters.registrationFrom}
									onChange={(event) =>
										updateFilter('registrationFrom', event.target.value)
									}
								/>
							</label>
							<label className="hiv-field">
								<span>{t('maternity.hiv.registration_to')}</span>
								<input
									placeholder=" "
									type="date"
									value={filters.registrationTo}
									onChange={(event) =>
										updateFilter('registrationTo', event.target.value)
									}
								/>
							</label>
							<label className="hiv-field">
								<span>{t('maternity.hiv.follow_up_from')}</span>
								<input
									placeholder=" "
									type="date"
									value={filters.followUpFrom}
									onChange={(event) =>
										updateFilter('followUpFrom', event.target.value)
									}
								/>
							</label>
							<label className="hiv-field">
								<span>{t('maternity.hiv.follow_up_to')}</span>
								<input
									placeholder=" "
									type="date"
									value={filters.followUpTo}
									onChange={(event) =>
										updateFilter('followUpTo', event.target.value)
									}
								/>
							</label>
							<div className="hiv-filters__actions">
								<button
									className="hiv-button hiv-button--primary"
									type="submit"
								>
									<SearchIcon fontSize="small" />
									{t('maternity.hiv.search')}
								</button>
								<button
									className="hiv-button"
									type="button"
									onClick={resetFilters}
								>
									{t('maternity.hiv.reset')}
								</button>
							</div>
						</form>
					</Collapse>
				</section>

				{error && (
					<div className="hiv-error" role="alert">
						{error}
					</div>
				)}

				<section className="hiv-list">
					<div className="hiv-list__heading">
						<h2>{t('maternity.hiv.registered_infants')}</h2>
						<span>
							{t('maternity.hiv.records_count', { count: totalElements })}
						</span>
					</div>
					{loading ? (
						<p className="hiv-empty" data-cy="hiv-loading">
							{t('common.loading')}
						</p>
					) : infants.length === 0 ? (
						<p className="hiv-empty" data-cy="hiv-empty-list">
							{t('maternity.hiv.empty_list')}
						</p>
					) : (
						<div className="hiv-record-table" data-cy="hiv-infants-table">
							<Table
								rowData={tableRows}
								tableHeader={tableHeaders}
								labelData={tableLabels}
								columnsOrder={[
									'id',
									'patient',
									'ageMonths',
									'lastVisitDate',
									'nextAppointmentDate',
									'status',
								]}
								initialOrderBy="id"
								rowsPerPage={pageSize}
								rowKey="id"
								onView={(row) =>
									navigate(
										PATHS.maternity_hiv_infants_visits.replace(
											':id',
											String(row.infantId),
										),
									)
								}
								onEdit={(row) =>
									openModal({ kind: 'edit-infant', infant: row.infant })
								}
								onPrint={() => window.print()}
								onDelete={deleteRecord}
								customActionsPosition="end"
								renderCustomActions={(row) => (
									<>
										<IconButton
											data-cy="hiv-actions-menu"
											size="small"
											title={t('maternity.actions.more')}
											aria-label={t('maternity.actions.more')}
											onClick={(event) =>
												setActionMenu({ anchor: event.currentTarget, row })
											}
										>
											<MoreVertIcon color="primary" />
										</IconButton>
										<Menu
											anchorEl={actionMenu?.anchor}
											open={actionMenu?.row?.infantId === row.infantId}
											onClose={() => setActionMenu(null)}
											anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
											transformOrigin={{ vertical: 'top', horizontal: 'right' }}
										>
											<MenuItem
												data-cy="hiv-schedule-visit-action"
												onClick={() => {
													openModal({ kind: 'new-visit', infant: row.infant });
													setActionMenu(null);
												}}
											>
												<ListItemIcon>
													<EventNoteOutlinedIcon
														fontSize="small"
														color="primary"
													/>
												</ListItemIcon>
												<ListItemText>
													{t('maternity.hiv.schedule_visit')}
												</ListItemText>
											</MenuItem>
											<MenuItem
												data-cy="hiv-therapy-action"
												disabled={!row.patientCode}
												onClick={() => {
													if (row.patientCode)
														navigate(`/patients/details/${row.patientCode}`);
													setActionMenu(null);
												}}
											>
												<ListItemIcon>
													<MedicalServicesOutlinedIcon
														fontSize="small"
														color="primary"
													/>
												</ListItemIcon>
												<ListItemText>
													{t('maternity.hiv.therapy')}
												</ListItemText>
											</MenuItem>
											<MenuItem
												data-cy="hiv-lab-action"
												onClick={() => {
													navigate(PATHS.laboratory);
													setActionMenu(null);
												}}
											>
												<ListItemIcon>
													<ScienceOutlinedIcon
														fontSize="small"
														color="primary"
													/>
												</ListItemIcon>
												<ListItemText>
													{t('maternity.hiv.laboratory')}
												</ListItemText>
											</MenuItem>
											<MenuItem
												data-cy="hiv-report-action"
												onClick={() => {
													window.print();
													setActionMenu(null);
												}}
											>
												<ListItemIcon>
													<PrintOutlinedIcon fontSize="small" color="primary" />
												</ListItemIcon>
												<ListItemText>{t('maternity.hiv.report')}</ListItemText>
											</MenuItem>
										</Menu>
									</>
								)}
								actionLabel={t('maternity.hiv.action')}
								displayRowAction={(_row, action) => action !== 'print'}
								labels={{
									view: { tooltip: t('maternity.hiv.open_visits') },
									edit: { tooltip: t('maternity.hiv.edit_infant') },
									print: { tooltip: t('maternity.hiv.report') },
									delete: {
										tooltip: t('maternity.hiv.delete'),
										message: t('maternity.hiv.confirm_delete'),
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
										void loadInfants(filters, nextPage, pageSizeRef.current),
								}}
							/>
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
						aria-labelledby="hiv-modal-title"
						data-cy="hiv-infant-modal"
					>
						<form onSubmit={submitModal}>
							<div className="hiv-modal__header">
								<h2 id="hiv-modal-title">
									{modal.kind === 'enrol'
										? t('maternity.hiv.enrol_infant')
										: modal.kind === 'edit-infant'
											? t('maternity.hiv.edit_infant')
											: t('maternity.hiv.schedule_visit')}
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
								{modal.kind === 'enrol' && (
									<div
										className="hiv-patient-picker"
										data-cy="hiv-patient-picker"
									>
										<PatientPicker
											fieldName="patient"
											fieldValue={Number(form.patientCode) || 0}
											initialValue={selectedInfant}
											label={`${t('maternity.hiv.patient')} *`}
											isValid={Boolean(modalError && !form.patientCode)}
											errorText={!form.patientCode ? modalError : ''}
											onBlur={(_event, patient: PatientDTO) => {
												if (patient.code) {
													setSelectedInfant(patient);
													setForm((current) => ({
														...current,
														patientCode: String(patient.code),
													}));
												}
											}}
											onPatientSelect={(patient) => {
												setSelectedInfant(patient);
												setForm((current) => ({
													...current,
													patientCode: String(patient?.code ?? ''),
												}));
												setModalError('');
											}}
										/>
									</div>
								)}
								{modal.kind !== 'new-visit' && (
									<>
										{modal.kind === 'edit-infant' && (
											<label className="hiv-field hiv-field--full">
												<span>{t('maternity.hiv.patient_code')}</span>
												<input
													placeholder=" "
													value={form.patientCode}
													readOnly
												/>
											</label>
										)}
										<div
											className="hiv-patient-picker"
											data-cy="hiv-parent-picker"
										>
											<PatientPicker
												fieldName="parent"
												fieldValue={Number(form.motherCode) || 0}
												initialValue={selectedParent}
												enableFocus={false}
												label={`${t('maternity.hiv.parent')} *`}
												isValid={false}
												errorText=""
												onBlur={(_event, patient: PatientDTO) => {
													if (patient.code) {
														setSelectedParent(patient);
														setForm((current) => ({
															...current,
															motherCode: String(patient.code),
														}));
													}
												}}
												onPatientSelect={(patient) => {
													setSelectedParent(patient);
													setForm((current) => ({
														...current,
														motherCode: String(patient?.code ?? ''),
													}));
												}}
											/>
										</div>
										<label className="hiv-field">
											<span>{t('maternity.hiv.registration_date')}</span>
											<input
												placeholder=" "
												type="date"
												value={form.registrationDate}
												max={today()}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														registrationDate: event.target.value,
													}))
												}
												required
											/>
										</label>
										<label className="hiv-field">
											<span>{t('maternity.hiv.birth_weight')}</span>
											<input
												placeholder=" "
												type="number"
												min="0"
												step="0.01"
												value={form.birthWeight}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														birthWeight: event.target.value,
													}))
												}
											/>
										</label>
										<label className="hiv-field">
											<span>{t('maternity.hiv.gestational_age')}</span>
											<input
												placeholder=" "
												type="number"
												min="0"
												value={form.gestationalAge}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														gestationalAge: event.target.value,
													}))
												}
											/>
										</label>
										<label className="hiv-field">
											<span>{t('maternity.hiv.feeding')}</span>
											<select
												value={form.feedingType}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														feedingType: event.target
															.value as HIVInfantFeedingType,
													}))
												}
											>
												{Object.values(HIVInfantFeedingType).map((feeding) => (
													<option key={feeding} value={feeding}>
														{t(
															`maternity.hiv.feeding_${feeding.toLowerCase()}`,
														)}
													</option>
												))}
											</select>
										</label>
										<label className="hiv-field hiv-follow-up-start">
											<span>
												{t('maternity.hiv.follow_up_from')} <b>*</b>
											</span>
											<input
												placeholder=" "
												type="date"
												value={form.followUpStartDate}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														followUpStartDate: event.target.value,
													}))
												}
												required
											/>
										</label>
										<label className="hiv-field hiv-follow-up-end">
											<span>{t('maternity.hiv.follow_up_to')}</span>
											<input
												placeholder=" "
												type="date"
												value={form.followUpEndDate}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														followUpEndDate: event.target.value,
													}))
												}
											/>
										</label>
										<label className="hiv-field hiv-field--status">
											<span>
												{t('maternity.hiv.status')} <b>*</b>
											</span>
											<select
												value={form.status}
												required
												onChange={(event) =>
													setForm((current) => ({
														...current,
														status: event.target.value as HIVInfantStatus,
													}))
												}
											>
												{Object.values(HIVInfantStatus).map((status) => (
													<option key={status} value={status}>
														{t(`maternity.hiv.status_${status.toLowerCase()}`)}
													</option>
												))}
											</select>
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
												rows={2}
											/>
										</label>
									</>
								)}
								{modal.kind === 'new-visit' && (
									<>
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
												value={form.visitNotes}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														visitNotes: event.target.value,
													}))
												}
												rows={3}
											/>
										</label>
									</>
								)}
								{modal.kind === 'enrol' && (
									<div className="hiv-first-visit hiv-field--full">
										<label>
											<input
												placeholder=" "
												type="checkbox"
												checked={form.includeFirstVisit}
												onChange={(event) =>
													setForm((current) => ({
														...current,
														includeFirstVisit: event.target.checked,
													}))
												}
											/>
											<span>{t('maternity.hiv.add_first_visit')}</span>
										</label>
										{form.includeFirstVisit && (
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
													/>
												</label>
												<label className="hiv-field">
													<span>{t('maternity.hiv.pcr')}</span>
													<select
														value={form.pcrResult}
														onChange={(event) =>
															setForm((current) => ({
																...current,
																pcrResult: event.target.value as
																	| ''
																	| HIVPCRResult,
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
														value={form.visitNotes}
														onChange={(event) =>
															setForm((current) => ({
																...current,
																visitNotes: event.target.value,
															}))
														}
														rows={2}
													/>
												</label>
											</div>
										)}
									</div>
								)}
								{modalError && (
									<p
										className="hiv-form-error hiv-field--full"
										role="alert"
										data-cy="hiv-modal-error"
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

export default HivInfantsActivity;
