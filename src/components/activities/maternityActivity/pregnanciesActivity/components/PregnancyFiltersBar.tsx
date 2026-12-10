import SearchIcon from '@mui/icons-material/Search';
import { type FC, type FormEvent, useState } from 'react';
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

export const PregnancyFiltersBar: FC<IPregnancyFiltersBarProps> = ({
	draftFilters,
	onChange,
	onSearch,
	onReset,
}) => {
	const { t } = useTranslation();
	const [showMoreFilters, setShowMoreFilters] = useState(false);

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
						<label htmlFor="pregnancy-filter-patient">
							{t('maternity.filters.patient')}
						</label>
						<div className="pregnancies__search-input">
							<SearchIcon
								fontSize="small"
								className="pregnancies__search-input__icon"
							/>
							<input
								id="pregnancy-filter-patient"
								data-cy="filter-patient"
								type="text"
								value={draftFilters.patient}
								onChange={(e) => onChange('patient', e.target.value)}
								placeholder={t('maternity.filters.patient_placeholder')}
							/>
						</div>
					</div>

					<div className="pregnancies__filter-group">
						<label htmlFor="pregnancy-filter-lmp-from">
							{t('maternity.filters.lmp_from')}
						</label>
						<input
							id="pregnancy-filter-lmp-from"
							data-cy="filter-lmp-from"
							type="date"
							value={draftFilters.lmpFrom}
							onChange={(e) => onChange('lmpFrom', e.target.value)}
						/>
					</div>

					<div className="pregnancies__filter-group">
						<label htmlFor="pregnancy-filter-lmp-to">
							{t('maternity.filters.lmp_to')}
						</label>
						<input
							id="pregnancy-filter-lmp-to"
							data-cy="filter-lmp-to"
							type="date"
							value={draftFilters.lmpTo}
							onChange={(e) => onChange('lmpTo', e.target.value)}
						/>
					</div>

					<div className="pregnancies__filter-group">
						<label htmlFor="pregnancy-filter-risk">
							{t('maternity.filters.risk_level')}
						</label>
						<select
							id="pregnancy-filter-risk"
							data-cy="filter-risk-level"
							value={draftFilters.riskLevel}
							onChange={(e) =>
								onChange('riskLevel', e.target.value as PregnancyRiskFilter)
							}
						>
							<option value="ALL">{t('maternity.filters.all')}</option>
							<option value="HIGH">{t('maternity.risk.high')}</option>
							<option value="MEDIUM">{t('maternity.risk.medium')}</option>
							<option value="LOW">{t('maternity.risk.low')}</option>
						</select>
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

				<div className="pregnancies__more-filters-toggle">
					<button
						type="button"
						data-cy="toggle-more-filters"
						className="pregnancies__more-filters-btn"
						onClick={() => setShowMoreFilters((prev) => !prev)}
					>
						{t('maternity.filters.more_filters')}
					</button>
				</div>

				{showMoreFilters && (
					<div
						data-cy="more-filters-panel"
						className="pregnancies__filters-row pregnancies__filters-row--extra"
					>
						<div className="pregnancies__filter-group">
							<label htmlFor="pregnancy-filter-reg-from">
								{t('maternity.filters.registration_date_from')}
							</label>
							<input
								id="pregnancy-filter-reg-from"
								data-cy="filter-reg-date-from"
								type="date"
								value={draftFilters.registrationDateFrom}
								onChange={(e) =>
									onChange('registrationDateFrom', e.target.value)
								}
							/>
						</div>

						<div className="pregnancies__filter-group">
							<label htmlFor="pregnancy-filter-reg-to">
								{t('maternity.filters.registration_date_to')}
							</label>
							<input
								id="pregnancy-filter-reg-to"
								data-cy="filter-reg-date-to"
								type="date"
								value={draftFilters.registrationDateTo}
								onChange={(e) => onChange('registrationDateTo', e.target.value)}
							/>
						</div>

						<div className="pregnancies__filter-group pregnancies__filter-group--age">
							<label htmlFor="pregnancy-filter-age-from">
								{t('maternity.filters.age_from')}
							</label>
							<input
								id="pregnancy-filter-age-from"
								data-cy="filter-age-from"
								type="number"
								min={0}
								max={120}
								placeholder="0"
								value={draftFilters.ageFrom}
								onChange={(e) => onChange('ageFrom', e.target.value)}
							/>
						</div>

						<div className="pregnancies__filter-group pregnancies__filter-group--age">
							<label htmlFor="pregnancy-filter-age-to">
								{t('maternity.filters.age_to')}
							</label>
							<input
								id="pregnancy-filter-age-to"
								data-cy="filter-age-to"
								type="number"
								min={0}
								max={120}
								placeholder="99"
								value={draftFilters.ageTo}
								onChange={(e) => onChange('ageTo', e.target.value)}
							/>
						</div>
					</div>
				)}
			</form>
		</section>
	);
};

export default PregnancyFiltersBar;
