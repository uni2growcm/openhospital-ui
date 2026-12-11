import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
	CircularProgress,
	Dialog,
	DialogContent,
	DialogTitle,
	IconButton,
} from '@mui/material';
import { type FC, type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '~/libraries/hooks/redux';
import type { PatientDTO } from '../../../../../generated';
import { searchPatient } from '../../../../../state/patients';
import Button from '../../../../accessories/button/Button';
import type { TValues } from '../../../searchPatientActivity/types';
import { getPatientInitials } from '../pregnancyFormUtils';
import type { SelectedPatientInfo } from '../types';

interface IPatientSelectorModalProps {
	open: boolean;
	onClose: () => void;
	onSelect: (patient: SelectedPatientInfo) => void;
}

export const PatientSelectorModal: FC<IPatientSelectorModalProps> = ({
	open,
	onClose,
	onSelect,
}) => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();

	const [code, setCode] = useState('');
	const [firstName, setFirstName] = useState('');
	const [secondName, setSecondName] = useState('');

	const searchState = useAppSelector((state) => state.patients.searchResults);

	const femalePatients: PatientDTO[] = (searchState.data ?? []).filter(
		(p) => p.sex?.toUpperCase() === 'F',
	);

	const handleSearch = (e: FormEvent) => {
		e.preventDefault();
		const criteria: Partial<TValues> = {
			id: code.trim(),
			firstName: firstName.trim(),
			secondName: secondName.trim(),
			address: '',
			birthDate: '',
		};
		dispatch(searchPatient(criteria as TValues));
	};

	const handlePick = (patient: PatientDTO) => {
		if (patient.code === undefined) {
			return;
		}
		const fullName =
			[patient.firstName, patient.secondName].filter(Boolean).join(' ') ||
			patient.name ||
			`#${patient.code}`;
		onSelect({
			code: patient.code,
			name: fullName,
			age: patient.age,
			sex: patient.sex,
		});
		onClose();
	};

	return (
		<Dialog
			open={open}
			onClose={onClose}
			maxWidth="md"
			fullWidth
			data-cy="patient-selector-modal"
		>
			<DialogTitle className="pregnancy-form__modal-title">
				<span>{t('maternity.form.select_patient')}</span>
				<IconButton size="small" onClick={onClose} aria-label={t('common.close')}>
					<CloseIcon fontSize="small" />
				</IconButton>
			</DialogTitle>
			<DialogContent dividers>
				<form
					onSubmit={handleSearch}
					className="pregnancy-form__modal-search"
				>
					<input
						type="text"
						value={code}
						onChange={(e) => setCode(e.target.value)}
						placeholder={t('patient.patientID')}
						data-cy="modal-patient-code"
					/>
					<input
						type="text"
						value={firstName}
						onChange={(e) => setFirstName(e.target.value)}
						placeholder={t('patient.firstname')}
						data-cy="modal-patient-firstname"
					/>
					<input
						type="text"
						value={secondName}
						onChange={(e) => setSecondName(e.target.value)}
						placeholder={t('patient.secondname')}
						data-cy="modal-patient-secondname"
					/>
					<Button
						type="submit"
						variant="contained"
						color="primary"
						dataCy="modal-patient-search-btn"
					>
						<SearchIcon fontSize="small" />
						<span>{t('common.search')}</span>
					</Button>
				</form>

				<div className="pregnancy-form__modal-results">
					{searchState.status === 'LOADING' && (
						<div className="pregnancy-form__modal-loading">
							<CircularProgress size={24} />
						</div>
					)}

					{searchState.status !== 'LOADING' &&
						femalePatients.length === 0 &&
						searchState.status !== 'IDLE' && (
							<p className="pregnancy-form__modal-empty">
								{t('maternity.form.no_female_patients_found')}
							</p>
						)}

					{femalePatients.map((patient) => {
						const fullName =
							[patient.firstName, patient.secondName]
								.filter(Boolean)
								.join(' ') ||
							patient.name ||
							`#${patient.code}`;
						return (
							<button
								key={patient.code}
								type="button"
								className="pregnancy-form__modal-row"
								data-cy={`modal-patient-option-${patient.code}`}
								onClick={() => handlePick(patient)}
							>
								<div className="pregnancy-form__avatar">
									{getPatientInitials(fullName)}
								</div>
								<div className="pregnancy-form__modal-row-info">
									<strong>{fullName}</strong>
									<span>
										{t('common.code')} {patient.code} ·{' '}
										{t('maternity.form.female')}
										{patient.age !== undefined
											? ` · ${patient.age} ${t('maternity.form.years')}`
											: ''}
									</span>
								</div>
							</button>
						);
					})}
				</div>
			</DialogContent>
		</Dialog>
	);
};

export default PatientSelectorModal;
