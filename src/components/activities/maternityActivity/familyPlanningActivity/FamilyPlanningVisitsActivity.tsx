import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SearchIcon from '@mui/icons-material/Search';
import { IconButton } from '@mui/material';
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
import {
	FamilyPlanningApi,
	type FamilyPlanningDTO,
	type FamilyPlanningTypologyDTO,
	type FamilyPlanningVisitDTO,
	type FamilyPlanningVisitRequestDTO,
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
import Pagination from '../../../accessories/pagination/Pagination';
import SelectField from '../../../accessories/selectField/SelectField';
import TextField from '../../../accessories/textField/TextField';
import { MaternityRegisterHeader } from '../registerActivity/MaternityRegisterActivity';
import './styles.scss';

interface VisitForm {
	visitDate: string;
	visitTypeCode: string;
	nextAppointmentDate: string;
	notes: string;
}

interface VisitFilters {
	from: string;
	to: string;
	typeCode: string;
}

type VisitModal =
	| { kind: 'new' }
	| { kind: 'edit' | 'delete'; visit: FamilyPlanningVisitDTO };

const PAGE_SIZE = 20;
const today = () => format(new Date(), 'yyyy-MM-dd');
const dateOnly = (value?: string) => value?.slice(0, 10) ?? '';
const localDateTime = (value: string) => `${value}T00:00:00`;
const emptyVisitFilters = (): VisitFilters => ({
	from: '',
	to: '',
	typeCode: '',
});

const sortedVisits = (record?: FamilyPlanningDTO | null) =>
	[...(record?.visits ?? [])].sort((a, b) =>
		(b.visitDate ?? '').localeCompare(a.visitDate ?? ''),
	);

const displayDate = (value?: string) => {
	if (!value) {
		return '';
	}
	const parsedDate = new Date(value);
	return Number.isNaN(parsedDate.getTime())
		? value
		: new Intl.DateTimeFormat('en-GB').format(parsedDate);
};

const getErrorMessage = (error: unknown) =>
	error && typeof error === 'object' && 'message' in error
		? String(error.message)
		: 'The request could not be completed. Please try again.';

export const FamilyPlanningVisitsActivity = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { id } = useParams();
	const planningId = Number(id);
	const api = useMemo(() => new FamilyPlanningApi(customConfiguration()), []);
	const typologiesApi = useMemo(
		() => new TypologiesApi(customConfiguration()),
		[],
	);
	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const [record, setRecord] = useState<FamilyPlanningDTO | null>(null);
	const [visitTypes, setVisitTypes] = useState<FamilyPlanningTypologyDTO[]>([]);
	const [visitFilters, setVisitFilters] =
		useState<VisitFilters>(emptyVisitFilters);
	const [appliedVisitFilters, setAppliedVisitFilters] =
		useState<VisitFilters>(emptyVisitFilters);
	const [page, setPage] = useState(0);
	const [pageSize, setPageSize] = useState(PAGE_SIZE);
	const pageSizeRef = useRef(pageSize);
	pageSizeRef.current = pageSize;
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [modal, setModal] = useState<VisitModal | null>(null);
	const [confirmCancel, setConfirmCancel] = useState(false);
	const [showSuccessDialog, setShowSuccessDialog] = useState(false);
	const [form, setForm] = useState<VisitForm>({
		visitDate: today(),
		visitTypeCode: '',
		nextAppointmentDate: '',
		notes: '',
	});

	const loadRecord = useCallback(async () => {
		if (!Number.isInteger(planningId) || planningId <= 0) {
			setRecord(null);
			setError(t('maternity.fp.record_not_found'));
			setLoading(false);
			return;
		}
		setLoading(true);
		setError('');
		try {
			const result = await firstValueFrom(
				wrapper(() => api.getFamilyPlanning({ id: planningId })),
			);
			if (result.id !== planningId) {
				throw new Error(t('maternity.fp.record_not_found'));
			}
			setRecord(result);
			setPage((currentPage) =>
				Math.min(
					currentPage,
					Math.max(
						0,
						Math.ceil((result.visits?.length ?? 0) / pageSizeRef.current) - 1,
					),
				),
			);
		} catch (requestError) {
			setRecord(null);
			setError(getErrorMessage(requestError));
		} finally {
			setLoading(false);
		}
	}, [api, planningId, t]);

	useEffect(() => {
		void loadRecord();
	}, [loadRecord]);

	useEffect(() => {
		void firstValueFrom(
			wrapper(() =>
				typologiesApi.getTypologies({ family: 'FAMILYPLANNINGVISITTYPE' }),
			),
		)
			.then(setVisitTypes)
			.catch((requestError: unknown) =>
				setError(getErrorMessage(requestError)),
			);
	}, [typologiesApi]);

	const visits = sortedVisits(record).filter((visit) => {
		const date = dateOnly(visit.visitDate);
		return (
			(!appliedVisitFilters.from || date >= appliedVisitFilters.from) &&
			(!appliedVisitFilters.to || date <= appliedVisitFilters.to) &&
			(!appliedVisitFilters.typeCode ||
				visit.visitType?.code === appliedVisitFilters.typeCode)
		);
	});
	const totalElements = visits.length;
	const totalPages = Math.ceil(totalElements / pageSize);
	const visibleVisits = visits.slice(page * pageSize, (page + 1) * pageSize);

	const updateVisitFilter = (key: keyof VisitFilters, value: string) => {
		setVisitFilters((current) => ({ ...current, [key]: value }));
	};

	const openModal = (
		kind: VisitModal['kind'],
		visit?: FamilyPlanningVisitDTO,
	) => {
		if (kind === 'new') {
			setForm({
				visitDate: today(),
				visitTypeCode: visitTypes[0]?.code ?? '',
				nextAppointmentDate: '',
				notes: '',
			});
			setModal({ kind });
		} else if (visit) {
			setForm({
				visitDate: dateOnly(visit.visitDate),
				visitTypeCode: visit.visitType?.code ?? '',
				nextAppointmentDate: dateOnly(visit.nextAppointmentDate),
				notes: visit.notes ?? '',
			});
			setModal({ kind, visit });
		}
		setError('');
	};

	const submitModal = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!modal || !record?.id) {
			return;
		}
		if (
			modal.kind !== 'delete' &&
			form.nextAppointmentDate &&
			form.visitDate &&
			form.nextAppointmentDate < form.visitDate
		) {
			setError(t('maternity.fp.next_appointment_before_visit'));
			return;
		}
		const isDelete = modal.kind === 'delete';
		setSaving(true);
		setError('');
		try {
			if (modal.kind === 'delete') {
				if (!modal.visit.id) {
					return;
				}
				await firstValueFrom(
					wrapper(() =>
						api.deleteVisit({
							id: planningId,
							visitId: modal.visit.id ?? 0,
						}),
					),
				);
			} else {
				const request: FamilyPlanningVisitRequestDTO = {
					visitDate: localDateTime(form.visitDate),
					visitTypeCode: form.visitTypeCode,
					nextAppointmentDate: form.nextAppointmentDate || undefined,
					notes: form.notes || undefined,
				};
				if (modal.kind === 'new') {
					setPage(0);
					await firstValueFrom(
						wrapper(() =>
							api.createVisit({
								id: planningId,
								familyPlanningVisitRequestDTO: request,
							}),
						),
					);
				} else if (modal.visit.id) {
					await firstValueFrom(
						wrapper(() =>
							api.updateFamilyPlanningVisit({
								id: planningId,
								visitId: modal.visit.id ?? 0,
								familyPlanningVisitRequestDTO: request,
							}),
						),
					);
				}
			}
			setModal(null);
			await loadRecord();
			if (!isDelete) {
				setShowSuccessDialog(true);
			}
		} catch (requestError) {
			setError(getErrorMessage(requestError));
		} finally {
			setSaving(false);
		}
	};

	const patientName =
		[record?.patient?.firstName, record?.patient?.secondName]
			.filter(Boolean)
			.join(' ') ||
		record?.patient?.name ||
		'';
	const modalTitle =
		modal?.kind === 'new'
			? t('maternity.fp.new_visit')
			: modal?.kind === 'edit'
				? t('maternity.fp.edit_visit')
				: t('maternity.fp.delete_visit');

	return (
		<div className="family-planning maternityRegister">
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={{
					[t('nav.maternity')]: PATHS.maternity,
					[t('maternity.family_planning')]: PATHS.maternity_family_planning,
					[t('maternity.fp.visits')]:
						PATHS.maternity_family_planning_visits.replace(
							':id',
							String(planningId),
						),
				}}
			/>
			<MaternityRegisterHeader
				subtitleKey="maternity.fp.visits"
				actions={[
					{
						labelKey: 'maternity.fp.back_to_records',
						Icon: ArrowBackIcon,
						dataCy: 'fp-back-to-records',
						onClick: () => navigate(PATHS.maternity_family_planning),
					},
					...(record
						? [
								{
									labelKey: 'maternity.fp.new_visit',
									Icon: AddIcon,
									dataCy: 'fp-new-visit',
									primary: true,
									onClick: () => openModal('new'),
								},
							]
						: []),
				]}
			/>
			<main className="family-planning__page">
				<section
					className="fp-detail fp-visits-page"
					aria-label={t('maternity.fp.visits')}
				>
					{loading ? (
						<p>{t('maternity.fp.loading')}</p>
					) : record ? (
						<>
							<header
								className="fp-visits-page__record"
								data-cy="fp-visits-record"
							>
								<div>
									<h2>{patientName}</h2>
									<p>
										{t('maternity.fp.record_id')}: {record.id}
									</p>
								</div>
								<div>
									<strong>{record.currentMethod?.description}</strong>
									<p>{t('maternity.fp.visits')}</p>
								</div>
							</header>
							<section
								className="fp-filters fp-visits-filters"
								aria-label={t('maternity.fp.visit_filters')}
							>
								<form
									className="fp-visits-filters__grid"
									data-cy="fp-visits-filter-form"
									onSubmit={(event) => {
										event.preventDefault();
										setAppliedVisitFilters(visitFilters);
										setPage(0);
									}}
								>
									<div className="fp-field">
										<TextField
											field={{
												name: 'visit-from',
												value: visitFilters.from,
												onChange: () => {},
												onBlur: () => {},
											}}
											theme="regular"
											label={t('maternity.fp.visit_from')}
											type="date"
											isValid={false}
											errorText=""
											onBlur={() => {}}
											InputLabelProps={{ shrink: true }}
											inputProps={{ 'data-cy': 'fp-visits-filter-from' }}
											onChange={(event) =>
												updateVisitFilter('from', event.target.value)
											}
										/>
									</div>
									<div className="fp-field">
										<TextField
											field={{
												name: 'visit-to',
												value: visitFilters.to,
												onChange: () => {},
												onBlur: () => {},
											}}
											theme="regular"
											label={t('maternity.fp.visit_to')}
											type="date"
											isValid={false}
											errorText=""
											onBlur={() => {}}
											InputLabelProps={{ shrink: true }}
											inputProps={{ 'data-cy': 'fp-visits-filter-to' }}
											onChange={(event) =>
												updateVisitFilter('to', event.target.value)
											}
										/>
									</div>
									<div className="fp-field" data-cy="fp-visits-filter-type">
										<SelectField
											fieldName="visit-type"
											fieldValue={visitFilters.typeCode}
											label={t('maternity.fp.visit_type')}
											isValid={false}
											errorText=""
											onBlur={() => {}}
											onChange={(value) => updateVisitFilter('typeCode', value)}
											options={[
												{
													value: '',
													label: t('maternity.fp.all_visit_types'),
												},
												...visitTypes.map((visitType) => ({
													value: visitType.code ?? '',
													label: visitType.description ?? '',
												})),
											]}
										/>
									</div>
									<div className="fp-filters__actions">
										<button
											className="fp-button fp-button--primary fp-search"
											data-cy="fp-visits-search"
											type="submit"
										>
											<SearchIcon fontSize="small" />
											{t('maternity.fp.search')}
										</button>
										<button
											className="fp-button fp-button--text"
											data-cy="fp-visits-reset"
											type="button"
											onClick={() => {
												const reset = emptyVisitFilters();
												setVisitFilters(reset);
												setAppliedVisitFilters(reset);
												setPage(0);
											}}
										>
											{t('maternity.fp.reset')}
										</button>
									</div>
								</form>
							</section>
							{error && (
								<p className="fp-modal__error" role="alert" data-cy="fp-error">
									{error}
								</p>
							)}
							{visibleVisits.length ? (
								<ul className="fp-visits" data-cy="fp-visits">
									{visibleVisits.map((visit) => (
										<li key={visit.id}>
											<div className="fp-visits__content">
												<strong>{displayDate(visit.visitDate)}</strong>
												<span>{visit.visitType?.description}</span>
												{visit.notes && <small>{visit.notes}</small>}
												{visit.nextAppointmentDate && (
													<small>
														{t('maternity.fp.next')}:{' '}
														{displayDate(visit.nextAppointmentDate)}
													</small>
												)}
											</div>
											<div className="fp-visits__actions">
												<IconButton
													size="small"
													title={t('maternity.fp.edit_visit')}
													type="button"
													data-cy="fp-edit-visit"
													aria-label={t('maternity.fp.edit_visit')}
													onClick={() => openModal('edit', visit)}
												>
													<EditOutlinedIcon fontSize="medium" />
												</IconButton>
												<IconButton
													size="small"
													title={t('maternity.fp.delete_visit')}
													type="button"
													data-cy="fp-delete-visit"
													aria-label={t('maternity.fp.delete_visit')}
													onClick={() => openModal('delete', visit)}
												>
													<DeleteIcon color="primary" fontSize="medium" />
												</IconButton>
											</div>
										</li>
									))}
								</ul>
							) : (
								<p className="fp-history__empty" data-cy="fp-empty-visits">
									{t('maternity.fp.empty_visits')}
								</p>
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
								className="fp-visits-pagination"
								setPage={setPage}
							/>
						</>
					) : (
						<div className="fp-detail__blank" data-cy="fp-missing-record">
							<p role="alert">{error || t('maternity.fp.record_not_found')}</p>
						</div>
					)}
				</section>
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
								<h2 id="fp-modal-title">{modalTitle}</h2>
								<button
									className="fp-modal__close"
									type="button"
									aria-label={t('maternity.fp.cancel')}
									onClick={() =>
										modal.kind === 'delete'
											? setModal(null)
											: setConfirmCancel(true)
									}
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
							{modal.kind === 'delete' ? (
								<p className="fp-modal__confirm">
									{t('maternity.fp.confirm_delete_visit')}
								</p>
							) : (
								<div className="fp-modal__fields">
									<div className="fp-field">
										<TextField
											field={{
												name: 'form-visit-date',
												value: form.visitDate,
												onChange: () => {},
												onBlur: () => {},
											}}
											theme="regular"
											label={t('maternity.fp.visit_date')}
											type="date"
											isValid={false}
											errorText=""
											onBlur={() => {}}
											required={FIELD_VALIDATION.REQUIRED}
											InputLabelProps={{ shrink: true }}
											inputProps={{
												max: today(),
												'data-cy': 'fp-form-visit-date',
											}}
											onChange={(event) =>
												setForm((current) => ({
													...current,
													visitDate: event.target.value,
												}))
											}
										/>
									</div>
									<div className="fp-field" data-cy="fp-form-visit-type">
										<SelectField
											fieldName="form-visit-type"
											fieldValue={form.visitTypeCode}
											label={t('maternity.fp.visit_type')}
											isValid={false}
											errorText=""
											onBlur={() => {}}
											onChange={(value) =>
												setForm((current) => ({
													...current,
													visitTypeCode: value,
												}))
											}
											options={visitTypes.map((visitType) => ({
												value: visitType.code ?? '',
												label: visitType.description ?? '',
											}))}
											required={FIELD_VALIDATION.REQUIRED}
										/>
									</div>
									<div className="fp-field">
										<TextField
											field={{
												name: 'form-next-appointment',
												value: form.nextAppointmentDate,
												onChange: () => {},
												onBlur: () => {},
											}}
											theme="regular"
											label={t('maternity.fp.next_appointment')}
											type="date"
											isValid={false}
											errorText=""
											onBlur={() => {}}
											InputLabelProps={{ shrink: true }}
											inputProps={{
												min: form.visitDate || undefined,
												'data-cy': 'fp-form-next-appointment',
											}}
											onChange={(event) =>
												setForm((current) => ({
													...current,
													nextAppointmentDate: event.target.value,
												}))
											}
										/>
									</div>
									<div className="fp-field fp-field--full">
										<TextField
											field={{
												name: 'form-notes',
												value: form.notes,
												onChange: () => {},
												onBlur: () => {},
											}}
											theme="regular"
											label={t('maternity.fp.notes')}
											isValid={false}
											errorText=""
											onBlur={() => {}}
											multiline
											rows={3}
											inputProps={{ 'data-cy': 'fp-form-notes' }}
											onChange={(event) =>
												setForm((current) => ({
													...current,
													notes: event.target.value,
												}))
											}
										/>
									</div>
								</div>
							)}
							<footer className="fp-modal__actions">
								<button
									className="fp-button"
									type="button"
									data-cy="fp-modal-cancel"
									onClick={() =>
										modal.kind === 'delete'
											? setModal(null)
											: setConfirmCancel(true)
									}
								>
									{t('maternity.fp.cancel')}
								</button>
								<button
									className={`fp-button ${modal.kind === 'delete' ? 'fp-button--danger' : 'fp-button--primary'}`}
									type="submit"
									data-cy="fp-modal-save"
									disabled={saving}
								>
									{saving
										? t('maternity.fp.saving')
										: modal.kind === 'delete'
											? t('maternity.fp.delete')
											: t('maternity.fp.save')}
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
