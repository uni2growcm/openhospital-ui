import SearchIcon from '@mui/icons-material/Search';
import {
	FormControl,
	InputAdornment,
	InputLabel,
	MenuItem,
	Select,
	TextField,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import type { FC, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../../accessories/button/Button';
import type { PregnancyFilters, PregnancyRiskFilter } from '../types';

interface IPregnancyFiltersBarProps {
	draftFilters: PregnancyFilters;
	onChange: <K extends keyof PregnancyFilters>(
		key: K,
		value: PregnancyFilters[K],
	) => void;
	onSearch: () => void;
	onReset: () => void;
}

const parseIsoDate = (iso: string): Date | null => {
	if (!iso) return null;
	const parts = iso.split('-').map(Number);
	if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
	const [year, month, day] = parts;
	return new Date(year, month - 1, day);
};

const formatIsoDate = (date: Date | null): string => {
	if (!date || Number.isNaN(date.getTime())) return '';
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
};

export const PregnancyFiltersBar: FC<IPregnancyFiltersBarProps> = ({
	draftFilters,
	onChange,
	onSearch,
	onReset,
}) => {
	const { t } = useTranslation();

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onSearch();
	};

	return (
		<section
			data-cy="pregnancy-filters-bar"
			className="pregnancies__filters-card"
		>
			<form onSubmit={handleSubmit} className="pregnancies__filters-form">
				<div className="pregnancies__filters-row">
					<div className="pregnancies__filter-group pregnancies__filter-group--patient">
						<TextField
							id="pregnancy-filter-patient"
							fullWidth
							size="small"
							variant="outlined"
							label={t('maternity.filters.patient')}
							value={draftFilters.patient}
							onChange={(e) => onChange('patient', e.target.value)}
							slotProps={{
								htmlInput: { 'data-cy': 'filter-patient' },
								input: {
									endAdornment: (
										<InputAdornment position="end">
											<SearchIcon fontSize="small" color="action" />
										</InputAdornment>
									),
								},
							}}
						/>
					</div>

					<div className="pregnancies__filter-group">
						<DatePicker
							format="dd/MM/yyyy"
							label={t('maternity.filters.lmp_from')}
							value={parseIsoDate(draftFilters.lmpFrom)}
							onChange={(date) => onChange('lmpFrom', formatIsoDate(date))}
							slotProps={{
								textField: {
									id: 'pregnancy-filter-lmp-from',
									size: 'small',
									fullWidth: true,
									variant: 'outlined',
									inputProps: { 'data-cy': 'filter-lmp-from' },
								},
							}}
						/>
					</div>

					<div className="pregnancies__filter-group">
						<DatePicker
							format="dd/MM/yyyy"
							label={t('maternity.filters.lmp_to')}
							value={parseIsoDate(draftFilters.lmpTo)}
							onChange={(date) => onChange('lmpTo', formatIsoDate(date))}
							slotProps={{
								textField: {
									id: 'pregnancy-filter-lmp-to',
									size: 'small',
									fullWidth: true,
									variant: 'outlined',
									inputProps: { 'data-cy': 'filter-lmp-to' },
								},
							}}
						/>
					</div>

					<div className="pregnancies__filter-group">
						<FormControl fullWidth size="small" variant="outlined">
							<InputLabel id="pregnancy-filter-risk-label">
								{t('maternity.filters.risk_level')}
							</InputLabel>
							<Select
								labelId="pregnancy-filter-risk-label"
								id="pregnancy-filter-risk"
								data-cy="filter-risk-level"
								label={t('maternity.filters.risk_level')}
								value={
									draftFilters.riskLevel === 'ALL' ? '' : draftFilters.riskLevel
								}
								onChange={(e) =>
									onChange(
										'riskLevel',
										((e.target.value as string) ||
											'ALL') as PregnancyRiskFilter,
									)
								}
							>
								<MenuItem value="">{t('maternity.filters.all')}</MenuItem>
								<MenuItem value="HIGH">{t('maternity.risk.high')}</MenuItem>
								<MenuItem value="MEDIUM">{t('maternity.risk.medium')}</MenuItem>
								<MenuItem value="LOW">{t('maternity.risk.low')}</MenuItem>
							</Select>
						</FormControl>
					</div>
				</div>

				<div
					data-cy="more-filters-panel"
					className="pregnancies__filters-row pregnancies__filters-row--extra"
				>
					<div className="pregnancies__filter-group">
						<DatePicker
							format="dd/MM/yyyy"
							label={t('maternity.filters.registration_date_from')}
							value={parseIsoDate(draftFilters.registrationDateFrom)}
							onChange={(date) =>
								onChange('registrationDateFrom', formatIsoDate(date))
							}
							slotProps={{
								textField: {
									id: 'pregnancy-filter-reg-from',
									size: 'small',
									fullWidth: true,
									variant: 'outlined',
									inputProps: { 'data-cy': 'filter-reg-date-from' },
								},
							}}
						/>
					</div>

					<div className="pregnancies__filter-group">
						<DatePicker
							format="dd/MM/yyyy"
							label={t('maternity.filters.registration_date_to')}
							value={parseIsoDate(draftFilters.registrationDateTo)}
							onChange={(date) =>
								onChange('registrationDateTo', formatIsoDate(date))
							}
							slotProps={{
								textField: {
									id: 'pregnancy-filter-reg-to',
									size: 'small',
									fullWidth: true,
									variant: 'outlined',
									inputProps: { 'data-cy': 'filter-reg-date-to' },
								},
							}}
						/>
					</div>

					<div className="pregnancies__filter-group pregnancies__filter-group--age">
						<TextField
							id="pregnancy-filter-age-from"
							type="number"
							fullWidth
							size="small"
							variant="outlined"
							label={t('maternity.filters.age_from')}
							value={draftFilters.ageFrom}
							onChange={(e) => onChange('ageFrom', e.target.value)}
							slotProps={{
								htmlInput: {
									min: 0,
									max: 120,
									'data-cy': 'filter-age-from',
								},
							}}
						/>
					</div>

					<div className="pregnancies__filter-group pregnancies__filter-group--age">
						<TextField
							id="pregnancy-filter-age-to"
							type="number"
							fullWidth
							size="small"
							variant="outlined"
							label={t('maternity.filters.age_to')}
							value={draftFilters.ageTo}
							onChange={(e) => onChange('ageTo', e.target.value)}
							slotProps={{
								htmlInput: {
									min: 0,
									max: 120,
									'data-cy': 'filter-age-to',
								},
							}}
						/>
					</div>

					<div className="pregnancies__filter-actions">
						<Button
							type="submit"
							variant="contained"
							color="primary"
							dataCy="filter-search-button"
							className="pregnancies__action-btn pregnancies__action-btn--primary"
						>
							{t('common.search')}
						</Button>
						<Button
							type="button"
							variant="outlined"
							dataCy="filter-reset-button"
							className="pregnancies__action-btn pregnancies__action-btn--secondary"
							onClick={onReset}
						>
							{t('common.reset')}
						</Button>
					</div>
				</div>
			</form>
		</section>
	);
};

export default PregnancyFiltersBar;
