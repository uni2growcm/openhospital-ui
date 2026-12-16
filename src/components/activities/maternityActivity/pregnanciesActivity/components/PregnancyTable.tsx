import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import {
	CircularProgress,
	ListItemIcon,
	ListItemText,
	Menu,
	MenuItem,
} from '@mui/material';
import { type FC, type MouseEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Pagination from '../../../../accessories/pagination/Pagination';
import {
	formatDate,
	getGestationalProgressPercent,
} from '../pregnancyUtils';
import type {
	PregnancyRecord,
	PregnancyStatusCounts,
	PregnancyStatusFilter,
} from '../types';

interface IPregnancyTableProps {
	records: PregnancyRecord[];
	totalElements: number;
	page: number;
	totalPages: number;
	pageSize: number;
	isLoading?: boolean;
	statusFilter: PregnancyStatusFilter;
	statusCounts: PregnancyStatusCounts;
	onStatusChange: (status: PregnancyStatusFilter) => void;
	onPageChange: (page: number) => void;
	onPageSizeChange: (size: number) => void;
	onView?: (id: number) => void;
	onAddVisit?: (id: number) => void;
	onDelivery?: (id: number, status: PregnancyRecord['status']) => void;
	onEdit: (pregnancyId: number) => void;
	onDelete: (pregnancyId: number) => void;
}

const STATUS_TABS: { key: PregnancyStatusFilter; labelKey: string }[] = [
	{ key: 'ALL', labelKey: 'maternity.filters.all' },
	{ key: 'ONGOING', labelKey: 'maternity.status.ongoing' },
	{ key: 'COMPLETED', labelKey: 'maternity.status.completed' },
	{ key: 'TERMINATED', labelKey: 'maternity.status.terminated' },
];

export const PregnancyTable: FC<IPregnancyTableProps> = ({
	records,
	totalElements,
	page,
	totalPages,
	pageSize,
	isLoading = false,
	statusFilter,
	statusCounts,
	onStatusChange,
	onPageChange,
	onPageSizeChange,
	onView,
	onAddVisit,
	onDelivery,
	onEdit,
	onDelete,
}) => {
	const { t } = useTranslation();
	const [menuState, setMenuState] = useState<{
		anchorEl: HTMLElement;
		pregnancyId: number;
		status: PregnancyRecord['status'];
	} | null>(null);

	const handleOpenMenu = (
		event: MouseEvent<HTMLButtonElement>,
		pregnancyId: number,
		status: PregnancyRecord['status'],
	) => {
		setMenuState({ anchorEl: event.currentTarget, pregnancyId, status });
	};

	const handleCloseMenu = () => {
		setMenuState(null);
	};

	const handleAddVisitClick = () => {
		if (menuState) {
			const id = menuState.pregnancyId;
			handleCloseMenu();
			onAddVisit?.(id);
		}
	};

	const handleDeliveryClick = () => {
		if (menuState) {
			const { pregnancyId, status } = menuState;
			handleCloseMenu();
			onDelivery?.(pregnancyId, status);
		}
	};

	const renderGestationalAge = (record: PregnancyRecord) => {
		if (record.status === 'COMPLETED') {
			return (
				<div className="pregnancies__gestational">
					<span className="pregnancies__gestational__text">
						{t('maternity.outcome.delivered')}
						{record.outcomeDate ? ` ${formatDate(record.outcomeDate)}` : ''}
					</span>
					<div className="pregnancies__progress">
						<div
							className="pregnancies__progress__bar pregnancies__progress__bar--muted"
							style={{ width: '100%' }}
						/>
					</div>
				</div>
			);
		}

		if (record.status === 'TERMINATED') {
			return (
				<div className="pregnancies__gestational">
					<span className="pregnancies__gestational__text">
						{t('maternity.outcome.miscarriage')}
						{record.outcomeDate ? ` ${formatDate(record.outcomeDate)}` : ''}
					</span>
					<div className="pregnancies__progress">
						<div
							className="pregnancies__progress__bar pregnancies__progress__bar--muted"
							style={{ width: '100%' }}
						/>
					</div>
				</div>
			);
		}

		const progress = getGestationalProgressPercent(
			record.gestationalWeeks,
			record.gestationalDays,
		);
		const isNearTerm = record.dueIn14Days || record.gestationalWeeks >= 37;

		return (
			<div className="pregnancies__gestational">
				<span className="pregnancies__gestational__text">
					{record.gestationalWeeks}
					{t('maternity.table.weeks_short')} {record.gestationalDays}
					{t('maternity.table.days_short')}
				</span>
				<div className="pregnancies__progress">
					<div
						className={`pregnancies__progress__bar ${
							isNearTerm
								? 'pregnancies__progress__bar--danger'
								: 'pregnancies__progress__bar--normal'
						}`}
						style={{ width: `${progress}%` }}
					/>
				</div>
			</div>
		);
	};

	return (
		<section data-cy="pregnancies-table-card" className="pregnancies__table-card">
			<div
				role="tablist"
				data-cy="pregnancy-status-tabs"
				className="pregnancies__status-tabs"
			>
				{STATUS_TABS.map((tab) => {
					const isActive = statusFilter === tab.key;
					return (
						<button
							key={tab.key}
							type="button"
							role="tab"
							aria-selected={isActive}
							data-cy={`status-tab-${tab.key.toLowerCase()}`}
							className={`pregnancies__status-tab ${
								isActive ? 'pregnancies__status-tab--active' : ''
							}`}
							onClick={() => onStatusChange(tab.key)}
						>
							<span>{t(tab.labelKey)}</span>
							<span className="pregnancies__status-tab__badge">
								{statusCounts[tab.key]}
							</span>
						</button>
					);
				})}
			</div>

			<div className="pregnancies__table-wrapper">
				<table data-cy="pregnancies-table" className="pregnancies__table">
					<thead>
						<tr>
							<th>{t('maternity.table.id')}</th>
							<th>{t('maternity.table.patient')}</th>
							<th>{t('maternity.table.age')}</th>
							<th>{t('maternity.table.lmp')}</th>
							<th>{t('maternity.table.edd')}</th>
							<th>{t('maternity.table.gestational_age')}</th>
							<th>{t('maternity.table.risk')}</th>
							<th>{t('maternity.table.status')}</th>
							<th>{t('maternity.table.next_visit')}</th>
							<th className="pregnancies__table__actions-col">
								{t('maternity.table.actions')}
							</th>
						</tr>
					</thead>
					<tbody>
						{isLoading ? (
							<tr>
								<td colSpan={10} className="pregnancies__table__empty">
									<CircularProgress size={28} />
								</td>
							</tr>
						) : records.length === 0 ? (
							<tr>
								<td colSpan={10} className="pregnancies__table__empty">
									{t('common.emptydata')}
								</td>
							</tr>
						) : (
							records.map((record) => (
								<tr key={record.id} data-cy={`pregnancy-row-${record.id}`}>
									<td className="pregnancies__cell-id">#{record.id}</td>
									<td>
										<div className="pregnancies__patient">
											<span className="pregnancies__patient__name">
												{record.patientName}
											</span>
											<span className="pregnancies__patient__meta">
												{t('common.code')} {record.patientCode} · G
												{record.gravidity} P{record.parity}
											</span>
										</div>
									</td>
									<td>{record.patientAge}</td>
									<td>{formatDate(record.lmp)}</td>
									<td
										className={
											record.dueIn14Days && record.status === 'ONGOING'
												? 'pregnancies__cell-edd--urgent'
												: ''
										}
									>
										{formatDate(record.edd)}
									</td>
									<td>{renderGestationalAge(record)}</td>
									<td>
										<span
											className={`pregnancies__pill pregnancies__pill--risk-${record.riskLevel.toLowerCase()}`}
										>
											{t(`maternity.risk.${record.riskLevel.toLowerCase()}`)}
										</span>
									</td>
									<td>
										<span
											className={`pregnancies__pill pregnancies__pill--status-${record.status.toLowerCase()}`}
										>
											{t(`maternity.status.${record.status.toLowerCase()}`)}
										</span>
									</td>
									<td className="pregnancies__cell-next-visit">
										{formatDate(record.nextVisit)}
									</td>
									<td className="pregnancies__cell-actions">
										<button
											type="button"
											className="pregnancies__icon-btn pregnancies__icon-btn--danger"
											title={t('maternity.actions.view')}
											aria-label={t('maternity.actions.view')}
											data-cy={`pregnancy-view-${record.id}`}
											onClick={() => onView?.(record.id)}
										>
											<InfoOutlinedIcon fontSize="small" />
										</button>
										<button
											type="button"
											className="pregnancies__icon-btn"
											title={t('common.edit')}
											aria-label={t('common.edit')}
											data-cy={`pregnancy-edit-${record.id}`}
											onClick={() => onEdit(record.id)}
										>
											<EditIcon fontSize="small" />
										</button>
										<button
											type="button"
											className="pregnancies__icon-btn pregnancies__icon-btn--danger"
											title={t('common.delete')}
											aria-label={t('common.delete')}
											data-cy={`pregnancy-delete-${record.id}`}
											onClick={() => onDelete(record.id)}
										>
											<DeleteIcon fontSize="small" />
										</button>
										<button
											type="button"
											data-cy={`row-more-actions-${record.id}`}
											className="pregnancies__icon-btn"
											title={t('maternity.actions.more')}
											aria-label={t('maternity.actions.more')}
											onClick={(e) =>
												handleOpenMenu(e, record.id, record.status)
											}
										>
											<MoreVertIcon fontSize="small" />
										</button>
									</td>
								</tr>
							))
						)}
					</tbody>
				</table>
			</div>

			<Menu
				anchorEl={menuState?.anchorEl ?? null}
				open={Boolean(menuState)}
				onClose={handleCloseMenu}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				transformOrigin={{ vertical: 'top', horizontal: 'right' }}
			>
				<MenuItem
					data-cy="row-action-add-visit"
					onClick={handleAddVisitClick}
					sx={{ color: 'text.primary' }}
				>
					<ListItemIcon sx={{ color: 'error.main' }}>
						<EventNoteOutlinedIcon fontSize="small" />
					</ListItemIcon>
					<ListItemText>{t('maternity.details.new_visit')}</ListItemText>
				</MenuItem>
				<MenuItem
					data-cy="row-action-delivery"
					onClick={handleDeliveryClick}
					sx={{ color: 'text.primary' }}
				>
					<ListItemIcon sx={{ color: 'error.main' }}>
						<PersonOutlineIcon fontSize="small" />
					</ListItemIcon>
					<ListItemText>
						{menuState?.status === 'COMPLETED'
							? t('maternity.delivery_form.edit_title')
							: t('maternity.details.record_delivery')}
					</ListItemText>
				</MenuItem>
			</Menu>

			<div data-cy="pregnancies-pagination">
				<Pagination
					page={page}
					totalPages={totalPages}
					totalElements={totalElements}
					setPage={onPageChange}
					pageSize={pageSize}
					setPageSize={onPageSizeChange}
					disabled={isLoading}
					className="pregnancies__pagination"
				/>
			</div>
		</section>
	);
};

export default PregnancyTable;
