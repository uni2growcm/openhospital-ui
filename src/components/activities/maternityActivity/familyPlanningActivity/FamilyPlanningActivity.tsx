import AddIcon from '@mui/icons-material/Add';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SearchIcon from '@mui/icons-material/Search';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import {
	IconButton,
	ListItemIcon,
	ListItemText,
	Menu,
	MenuItem,
} from '@mui/material';
import { format } from 'date-fns';
import {
	type FormEvent,
	type MouseEvent,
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
	type FamilyPlanningTypologyDTO,
	type FamilyPlanningVisitDTO,
	type FamilyPlanningVisitRequestDTO,
	FPStatus,
	type PatientDTO,
	TypologiesApi,
} from '~/generated';
import { useAppSelector } from '~/libraries/hooks/redux';
import checkIcon from '../../../../assets/check-icon.png';
import warningIcon from '../../../../assets/warning-icon.png';
import { PATHS } from '../../../../consts';
import { customConfiguration } from '../../../../libraries/apiUtils/configuration';
import { wrapper } from '../../../../libraries/apiUtils/wrapper';
import { FIELD_VALIDATION } from '../../../../types';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import PatientPicker from '../../../accessories/patientPicker/PatientPicker';
import SelectField from '../../../accessories/selectField/SelectField';
import Table from '../../../accessories/table/Table';
import TextField from '../../../accessories/textField/TextField';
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
	record?: FamilyPlanningDTO | null;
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
	{ value: FPStatus.LostToFollowup, label: 'lost' },
];

const getRecordStatusOptions = (
	isEdit: boolean,
	currentStatus?: FPStatus,
): Array<{ value: FPStatus; label: string }> => {
	const alreadyStopped = isEdit && currentStatus === FPStatus.Stopped;
	return alreadyStopped
		? [
				{ value: FPStatus.Active, label: 'active' },
				{ value: FPStatus.Changed, label: 'changed' },
				{ value: FPStatus.Stopped, label: 'stopped' },
				{ value: FPStatus.LostToFollowup, label: 'lost' },
			]
		: creationStatusOptions;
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
	const [menuState, setMenuState] = useState<{
		anchorEl: HTMLElement;
		row: any;
	} | null>(null);
	const [confirmCancel, setConfirmCancel] = useState(false);
	const [showSuccessDialog, setShowSuccessDialog] = useState(false);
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

	const showModal = (
		kind: ModalKind,
		record: FamilyPlanningDTO | null = selected,
		visit?: FamilyPlanningVisitDTO,
	) => {
		const initial = initialFormValues();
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
		if (kind === 'edit-record' && record) {
			initial.patientCode = String(record.patient?.code ?? '');
			initial.methodCode = record.currentMethod?.code ?? '';
			initial.status = record.status ?? FPStatus.Active;
			initial.registrationDate = dateOnly(record.registrationDate) || today();
			initial.notes = record.notes ?? '';
		}
		if (kind === 'change-method' && record) {
			initial.methodCode =
				methods.find((method) => method.code !== record.currentMethod?.code)
					?.code ?? '';
		}
		setForm(initial);
		setModal({ kind, visit, record });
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
		if (
			(modal.kind === 'new-record' || modal.kind === 'edit-record') &&
			!form.patientCode
		) {
			setError(t('maternity.fp.patient_required'));
			return;
		}
		if (modal.kind === 'stop' && !form.reason.trim()) {
			setError(t('common.required'));
			return;
		}
		if (
			(modal.kind === 'new-visit' || modal.kind === 'edit-visit') &&
			form.nextAppointmentDate &&
			form.visitDate &&
			form.nextAppointmentDate < form.visitDate
		) {
			setError(t('maternity.fp.next_appointment_before_visit'));
			return;
		}
		const savedKind = modal.kind;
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
			if (modal.kind === 'new-record') {
				const request: FamilyPlanningRequestDTO = {
					patientCode: Number(form.patientCode),
					methodCode: form.methodCode,
					status: form.status,
					registrationDate: localDateTime(form.registrationDate),
					notes: form.notes || undefined,
				};
				const saved = await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.createFamilyPlanning({
							familyPlanningRequestDTO: request,
						}),
					),
				);
				setModal(null);
				const nextFilters: FilterValues = {
					patient: form.patientCode,
					methodCode: '',
					registrationFrom: '',
					registrationTo: '',
				};
				setFilters(nextFilters);
				setStatusFilter('ALL');
				await loadRecords(nextFilters, 'ALL', saved.id, 0);
			} else if (modal.kind === 'edit-record' && modal.record?.id) {
				const request: FamilyPlanningRequestDTO = {
					patientCode: Number(form.patientCode),
					methodCode: form.methodCode,
					status: form.status,
					registrationDate: localDateTime(form.registrationDate),
					notes: form.notes || undefined,
					lock: modal.record.lock,
				};
				await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.updateFamilyPlanning({
							id: modal.record?.id ?? 0,
							familyPlanningRequestDTO: request,
						}),
					),
				);
				setModal(null);
				await reload(modal.record.id);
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
			} else if (modal.kind === 'change-method' && modal.record?.id) {
				const request: FamilyPlanningMethodChangeDTO = {
					methodCode: form.methodCode,
					date: form.date,
					reason: form.reason || undefined,
				};
				await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.changeMethod({
							id: modal.record?.id ?? 0,
							familyPlanningMethodChangeDTO: request,
						}),
					),
				);
				setModal(null);
				await reload(modal.record.id);
			} else if (modal.kind === 'stop' && modal.record?.id) {
				if (!form.reason.trim()) {
					setError(t('common.required'));
					return;
				}
				const request: FamilyPlanningStatusChangeDTO = {
					date: form.date,
					reason: form.reason.trim(),
				};
				await firstValueFrom(
					wrapper(() =>
						familyPlanningApi.stopFamilyPlanning({
							id: modal.record?.id ?? 0,
							familyPlanningStatusChangeDTO: request,
						}),
					),
				);
				setModal(null);
				await reload(modal.record.id);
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
			if (savedKind !== 'delete-visit') {
				setShowSuccessDialog(true);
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
			case 'delete-visit':
				return t('maternity.fp.delete_visit');
		}
	};
	const tableHeaders = [
		'id',
		'patient',
		'visitsCount',
		'nextAppointmentDate',
		'patientCode',
		'age',
		'status',
		'method',
		'registrationDate',
	];
	const tableLabels = {
		id: t('maternity.fp.code'),
		patient: t('maternity.fp.patient'),
		patientCode: t('maternity.fp.patient_code'),
		age: t('maternity.fp.age'),
		status: t('maternity.fp.status'),
		method: t('maternity.fp.method'),
		registrationDate: t('maternity.fp.registration_date'),
		nextAppointmentDate: t('maternity.fp.next_appointment'),
		visitsCount: t('maternity.fp.visits'),
	};
	const tableRows = records.map((record) => {
		const nextAppointmentDate =
			record.nextAppointmentDate ||
			record.visits
				?.map((visit) => visit.nextAppointmentDate)
				.filter((date): date is string => Boolean(date))
				.sort()[0];

		return {
			id: `FP-${record.id ?? ''}`,
			code: `FP-${record.id ?? ''}`,
			recordId: record.id,
			patient: patientName(record),
			patientCode: record.patient?.code ?? '',
			age: record.patient?.age
				? `${record.patient.age} ${t('maternity.fp.years')}`
				: '',
			status: t(
				`maternity.fp.status_${statusOptions.find((status) => status.value === record.status)?.label ?? 'active'}`,
			),
			method: record.currentMethod?.description ?? t('maternity.fp.no_method'),
			registrationDate: displayDate(record.registrationDate),
			nextAppointmentDate: nextAppointmentDate
				? displayDate(nextAppointmentDate)
				: t('maternity.fp.no_follow_up'),
			visitsCount: record.visitsCount ?? record.visits?.length ?? 0,
			record,
		};
	});
	const openRecordModal = (
		kind: 'edit-record' | 'change-method' | 'stop',
		row: any,
	) => {
		const record =
			records.find((item) => item.id === row.recordId) ?? row.record;
		showModal(kind, record);
	};
	const handleOpenMenu = (event: MouseEvent<HTMLButtonElement>, row: any) => {
		setMenuState({ anchorEl: event.currentTarget, row });
	};
	const handleCloseMenu = () => {
		setMenuState(null);
	};
	const deleteRecord = async (row: any) => {
		setSaving(true);
		setError('');
		try {
			await firstValueFrom(
				wrapper(() =>
					familyPlanningApi.deleteFamilyPlanning({
						id: Number(row.recordId),
					}),
				),
			);
			await reload(
				selected?.id === Number(row.recordId) ? undefined : selected?.id,
			);
		} catch (requestError) {
			setError(errorText(requestError));
		} finally {
			setSaving(false);
		}
	};
	const renderTextField = (
		fieldName: string,
		label: string,
		value: string,
		onChange: (value: string) => void,
		options: {
			type?: string;
			required?: boolean;
			multiline?: boolean;
			rows?: number;
			dataCy?: string;
			min?: string;
			max?: string;
		} = {},
	) => (
		<div
			className={`fp-field${options.multiline ? ' fp-field--full' : ''}`}
			data-cy={options.dataCy}
		>
			<TextField
				field={{
					name: fieldName,
					value,
					onChange: () => {},
					onBlur: () => {},
				}}
				theme="regular"
				label={label}
				type={options.type}
				multiline={options.multiline}
				rows={options.rows}
				isValid={false}
				errorText=""
				onBlur={() => {}}
				required={
					options.required ? FIELD_VALIDATION.REQUIRED : FIELD_VALIDATION.IDLE
				}
				onChange={(event) => onChange(event.target.value)}
				InputLabelProps={options.type === 'date' ? { shrink: true } : undefined}
				inputProps={{
					'data-cy': options.dataCy,
					min: options.min,
					max: options.max,
				}}
			/>
		</div>
	);
	const renderSelectField = (
		fieldName: string,
		label: string,
		value: string,
		onChange: (value: string) => void,
		options: Array<{ value: string; label: string }>,
		dataCy: string,
	) => (
		<div className="fp-field" data-cy={dataCy}>
			<SelectField
				fieldName={fieldName}
				fieldValue={value}
				label={label}
				isValid={false}
				errorText=""
				onBlur={() => {}}
				onChange={onChange}
				options={options}
				required={FIELD_VALIDATION.REQUIRED}
			/>
		</div>
	);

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
						{renderTextField(
							'filter-patient',
							t('maternity.fp.patient'),
							filters.patient,
							(value) => updateFilter('patient', value),
							{ dataCy: 'fp-filter-patient' },
						)}
						{renderSelectField(
							'filter-method',
							t('maternity.fp.method'),
							filters.methodCode,
							(value) => updateFilter('methodCode', value),
							[
								{ value: '', label: t('maternity.fp.all_methods') },
								...methods.map((method) => ({
									value: method.code ?? '',
									label: method.description ?? '',
								})),
							],
							'fp-filter-method',
						)}
						{renderTextField(
							'filter-registration-from',
							t('maternity.fp.registration_from'),
							filters.registrationFrom,
							(value) => updateFilter('registrationFrom', value),
							{ type: 'date', dataCy: 'fp-filter-registration-from' },
						)}
						{renderTextField(
							'filter-registration-to',
							t('maternity.fp.registration_to'),
							filters.registrationTo,
							(value) => updateFilter('registrationTo', value),
							{ type: 'date', dataCy: 'fp-filter-registration-to' },
						)}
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
					<div className="fp-status-filter" data-cy="fp-status-filter">
						<SelectField
							fieldName="fp-status"
							fieldValue={statusFilter}
							label={t('maternity.fp.status')}
							isValid={false}
							errorText=""
							onBlur={() => {}}
							onChange={(value) => {
								const nextStatus = value as StatusFilter;
								setStatusFilter(nextStatus);
								void loadRecords(filters, nextStatus, selected?.id, 0);
							}}
							options={statusOptions.map((option) => ({
								value: option.value,
								label: t(`maternity.fp.status_${option.label}`),
							}))}
						/>
					</div>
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
							<div className="fp-record-table">
								<Table
									rowData={tableRows}
									tableHeader={tableHeaders}
									labelData={tableLabels}
									columnsOrder={['id', 'patient', 'method', 'status']}
									initialOrderBy="id"
									rowsPerPage={pageSize}
									rowKey="id"
									onView={(row) =>
										navigate(
											PATHS.maternity_family_planning_visits.replace(
												':id',
												String(row.recordId),
											),
										)
									}
									onEdit={(row) => openRecordModal('edit-record', row)}
									onDelete={deleteRecord}
									actionsLabel={t('maternity.table.actions')}
									renderTrailingActions={(row) => (
										<IconButton
											data-cy="fp-more-actions"
											size="small"
											title={t('maternity.table.more_actions')}
											aria-label={t('maternity.table.more_actions')}
											onClick={(event) => handleOpenMenu(event, row)}
										>
											<MoreVertIcon fontSize="small" />
										</IconButton>
									)}
									labels={{
										view: { tooltip: t('maternity.fp.open_visits') },
										edit: { tooltip: t('maternity.fp.edit_record') },
										delete: { tooltip: t('maternity.fp.delete_record') },
									}}
									serverPagination={{
										page,
										totalPages,
										totalElements,
										pageSize,
										className: 'fp-record-pagination',
										setPageSize: (nextPageSize) => {
											pageSizeRef.current = nextPageSize;
											setPageSize(nextPageSize);
										},
										setPage: (nextPage) =>
											void loadRecords(
												filters,
												statusFilter,
												undefined,
												nextPage,
												pageSizeRef.current,
											),
									}}
								/>
							</div>
						)}
					</section>
				</div>
			</main>
			<Footer />

			<Menu
				anchorEl={menuState?.anchorEl ?? null}
				open={Boolean(menuState)}
				onClose={handleCloseMenu}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				transformOrigin={{ vertical: 'top', horizontal: 'right' }}
			>
				<MenuItem
					data-cy="fp-change-method"
					sx={{ color: 'text.primary' }}
					onClick={() => {
						if (menuState) {
							const row = menuState.row;
							handleCloseMenu();
							openRecordModal('change-method', row);
						}
					}}
				>
					<ListItemIcon>
						<SwapHorizIcon color="primary" fontSize="small" />
					</ListItemIcon>
					<ListItemText>{t('maternity.fp.change_method')}</ListItemText>
				</MenuItem>
				{menuState?.row?.record?.status !== FPStatus.Stopped && (
					<MenuItem
						data-cy="fp-stop-record"
						sx={{ color: 'text.primary' }}
						onClick={() => {
							if (menuState) {
								const row = menuState.row;
								handleCloseMenu();
								openRecordModal('stop', row);
							}
						}}
					>
						<ListItemIcon>
							<StopCircleOutlinedIcon color="primary" fontSize="small" />
						</ListItemIcon>
						<ListItemText>{t('maternity.fp.stop_record')}</ListItemText>
					</MenuItem>
				)}
			</Menu>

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
									onClick={() => setConfirmCancel(true)}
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
							<div className="fp-modal__fields">
								{(modal.kind === 'new-record' ||
									modal.kind === 'edit-record') && (
									<>
										<PatientPicker
											key={modal.record?.id ?? 'new'}
											fieldName="patient"
											fieldValue={Number(form.patientCode) || 0}
											initialValue={
												modal.kind === 'edit-record'
													? modal.record?.patient
													: undefined
											}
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
										{renderSelectField(
											'method',
											t('maternity.fp.method'),
											form.methodCode,
											(value) =>
												setForm((current) => ({
													...current,
													methodCode: value,
												})),
											[
												{ value: '', label: t('maternity.fp.select_method') },
												...methods.map((method) => ({
													value: method.code ?? '',
													label: method.description ?? '',
												})),
											],
											'fp-form-method',
										)}
										{renderTextField(
											'registrationDate',
											t('maternity.fp.registration_date'),
											form.registrationDate,
											(value) =>
												setForm((current) => ({
													...current,
													registrationDate: value,
												})),
											{
												type: 'date',
												required: true,
												max: today(),
												dataCy: 'fp-form-registration-date',
											},
										)}
										{renderSelectField(
											'status',
											t('maternity.fp.status'),
											form.status,
											(value) =>
												setForm((current) => ({
													...current,
													status: value as FPStatus,
												})),
											getRecordStatusOptions(
												modal.kind === 'edit-record',
												modal.record?.status,
											).map((status) => ({
												value: status.value,
												label: t(`maternity.fp.status_${status.label}`),
											})),
											'fp-form-status',
										)}
									</>
								)}
								{(modal.kind === 'new-visit' ||
									modal.kind === 'edit-visit') && (
									<>
										{renderTextField(
											'visitDate',
											t('maternity.fp.visit_date'),
											form.visitDate,
											(value) =>
												setForm((current) => ({
													...current,
													visitDate: value,
												})),
											{
												type: 'date',
												required: true,
												max: today(),
												dataCy: 'fp-form-visit-date',
											},
										)}
										{renderSelectField(
											'visitType',
											t('maternity.fp.visit_type'),
											form.visitTypeCode,
											(value) =>
												setForm((current) => ({
													...current,
													visitTypeCode: value,
												})),
											[
												{
													value: '',
													label: t('maternity.fp.select_visit_type'),
												},
												...visitTypes.map((visitType) => ({
													value: visitType.code ?? '',
													label: visitType.description ?? '',
												})),
											],
											'fp-form-visit-type',
										)}
										{renderTextField(
											'nextAppointmentDate',
											t('maternity.fp.next_appointment'),
											form.nextAppointmentDate,
											(value) =>
												setForm((current) => ({
													...current,
													nextAppointmentDate: value,
												})),
											{
												type: 'date',
												min: form.visitDate || undefined,
												dataCy: 'fp-form-next-appointment',
											},
										)}
									</>
								)}
								{modal.kind === 'change-method' && (
									<>
										{renderSelectField(
											'method',
											t('maternity.fp.method'),
											form.methodCode,
											(value) =>
												setForm((current) => ({
													...current,
													methodCode: value,
												})),
											[
												{ value: '', label: t('maternity.fp.select_method') },
												...methods
													.filter(
														(method) =>
															method.code !== modal.record?.currentMethod?.code,
													)
													.map((method) => ({
														value: method.code ?? '',
														label: method.description ?? '',
													})),
											],
											'fp-form-method',
										)}
										{renderTextField(
											'date',
											t('maternity.fp.change_date'),
											form.date,
											(value) =>
												setForm((current) => ({ ...current, date: value })),
											{
												type: 'date',
												required: true,
												max: today(),
												dataCy: 'fp-form-change-date',
											},
										)}
									</>
								)}
								{modal.kind === 'stop' &&
									renderTextField(
										'date',
										t('maternity.fp.stop_date'),
										form.date,
										(value) =>
											setForm((current) => ({ ...current, date: value })),
										{
											type: 'date',
											required: true,
											max: today(),
											dataCy: 'fp-form-stop-date',
										},
									)}
								{(modal.kind === 'new-record' ||
									modal.kind === 'edit-record' ||
									modal.kind === 'new-visit' ||
									modal.kind === 'edit-visit' ||
									modal.kind === 'change-method' ||
									modal.kind === 'stop') &&
									renderTextField(
										'notes',
										modal.kind === 'change-method' || modal.kind === 'stop'
											? t('maternity.fp.reason')
											: t('maternity.fp.notes'),
										modal.kind === 'change-method' || modal.kind === 'stop'
											? form.reason
											: form.notes,
										(value) =>
											setForm((current) =>
												modal.kind === 'change-method' || modal.kind === 'stop'
													? { ...current, reason: value }
													: { ...current, notes: value },
											),
										{
											multiline: true,
											rows: 3,
											required: modal.kind === 'stop',
											dataCy: 'fp-form-notes',
										},
									)}
							</div>
							<footer className="fp-modal__actions">
								<button
									className="fp-button"
									type="button"
									data-cy="fp-modal-cancel"
									onClick={() => setConfirmCancel(true)}
								>
									{t('maternity.fp.cancel')}
								</button>
								<button
									className="fp-button fp-button--primary"
									type="submit"
									data-cy="fp-modal-save"
									disabled={saving}
								>
									{saving ? t('maternity.fp.saving') : t('maternity.fp.save')}
								</button>
							</footer>
						</form>
					</section>
				</div>
			)}

			<ConfirmationDialog
				isOpen={showSuccessDialog}
				title={t('maternity.fp.saved_title')}
				info={t('maternity.fp.saved_success')}
				icon={checkIcon}
				primaryButtonLabel={t('common.ok')}
				handlePrimaryButtonClick={() => setShowSuccessDialog(false)}
				handleSecondaryButtonClick={() => setShowSuccessDialog(false)}
			/>

			<ConfirmationDialog
				isOpen={confirmCancel}
				title={t('common.cancel')}
				info={t('maternity.fp.confirm_cancel')}
				icon={warningIcon}
				primaryButtonLabel={t('common.yes')}
				secondaryButtonLabel={t('common.no')}
				handlePrimaryButtonClick={() => {
					setConfirmCancel(false);
					setModal(null);
					setError('');
				}}
				handleSecondaryButtonClick={() => setConfirmCancel(false)}
			/>
		</div>
	);
};

export default FamilyPlanningActivity;
