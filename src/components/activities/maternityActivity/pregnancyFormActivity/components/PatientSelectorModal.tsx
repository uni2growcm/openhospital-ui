import CloseIcon from '@mui/icons-material/Close';
import {
	Dialog,
	DialogContent,
	DialogTitle,
	IconButton,
	Button as MuiButton,
} from '@mui/material';
import { useFormik } from 'formik';
import { get, has } from 'lodash';
import { type FC, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { number, object } from 'yup';
import { useAppDispatch, useAppSelector } from '~/libraries/hooks/redux';
import SearchIcon from '../../../../../assets/SearchIcon';
import type { PatientDTO } from '../../../../../generated';
import { formatAllFieldValues } from '../../../../../libraries/formDataHandling/functions';
import {
	searchPatient,
	searchPatientsReset,
} from '../../../../../state/patients';
import DateField from '../../../../accessories/dateField/DateField';
import InfoBox from '../../../../accessories/infoBox/InfoBox';
import TextField from '../../../../accessories/textField/TextField';
import { initialFields } from '../../../searchPatientActivity/consts';
import PatientSearchItem from '../../../searchPatientActivity/PatientSearchItem';
import '../../../searchPatientActivity/styles.scss';
import type { TValues } from '../../../searchPatientActivity/types';
import { useIsSearchById } from '../../../searchPatientActivity/useIsSearchById';
import type { SelectedPatientInfo } from '../types';

interface IPatientSelectorModalProps {
	open: boolean;
	onClose: () => void;
	onSelect: (patient: SelectedPatientInfo) => void;
}

const initialValues: TValues = {
	id: '',
	firstName: '',
	secondName: '',
	birthDate: '',
	address: '',
};

const validationSchema = object({
	id: number(),
});

export const PatientSelectorModal: FC<IPatientSelectorModalProps> = ({
	open,
	onClose,
	onSelect,
}) => {
	const { t } = useTranslation();
	const dispatch = useAppDispatch();

	const searchState = useAppSelector((state) => state.patients.searchResults);
	const searchStatus = searchState.status || 'IDLE';
	const errorMessage =
		(searchState.error as { message?: string } | undefined)?.message ||
		t('common.somethingwrong');

	const femalePatients: PatientDTO[] = (searchState.data ?? []).filter(
		(p) => p.sex?.toUpperCase() === 'F',
	);

	const formik = useFormik({
		initialValues,
		validationSchema,
		onSubmit: (values: TValues) => {
			const formattedValues = formatAllFieldValues(initialFields, values);
			dispatch(searchPatient(formattedValues as TValues));
		},
	});

	const { setFieldValue, resetForm } = formik;

	const onSelectRef = useRef(onSelect);
	const onCloseRef = useRef(onClose);
	const pickedRef = useRef(false);

	onSelectRef.current = onSelect;
	onCloseRef.current = onClose;

	useEffect(() => {
		if (open) {
			pickedRef.current = false;
			resetForm();
			dispatch(searchPatientsReset());
		}
	}, [open, resetForm, dispatch]);

	const isSearchById = useIsSearchById(formik);

	const isValid = (fieldName: string): boolean => {
		return has(formik.touched, fieldName) && has(formik.errors, fieldName);
	};

	const getErrorText = (fieldName: string): string => {
		return has(formik.touched, fieldName)
			? (get(formik.errors, fieldName) as string)
			: '';
	};

	const dateFieldHandleOnChange = useCallback(
		(fieldName: string) => (value: unknown) => {
			setFieldValue(fieldName, value);
		},
		[setFieldValue],
	);

	const handlePick = useCallback((patient: PatientDTO) => {
		if (pickedRef.current || patient.code === undefined) {
			return;
		}
		pickedRef.current = true;
		const fullName =
			[patient.firstName, patient.secondName].filter(Boolean).join(' ') ||
			patient.name ||
			`#${patient.code}`;
		onSelectRef.current({
			code: patient.code,
			name: fullName,
			age: patient.age,
			sex: patient.sex,
		});
		onCloseRef.current();
	}, []);

	const renderSearchResults = () => {
		switch (searchStatus) {
			case 'IDLE':
				return null;

			case 'LOADING':
				return (
					<h3 className="searchPatient__loading">{t('common.searching')}</h3>
				);

			case 'SUCCESS':
				if (femalePatients.length === 0) {
					return (
						<div className="searchPatient__results">
							<InfoBox type="info" message={t('common.searchnotfound')} />
						</div>
					);
				}
				return (
					<div className="searchPatient__results">
						<div className="searchPatient__results_count">
							{t('common.results')}: <strong>{femalePatients.length}</strong>
						</div>
						<div className="searchPatient__results_list">
							{femalePatients.map((patient) => (
								<div
									key={patient.code}
									data-cy={`modal-patient-row-${patient.code}`}
								>
									<PatientSearchItem
										patient={patient}
										getPatientSuccessCallback={handlePick}
									/>
								</div>
							))}
						</div>
					</div>
				);

			case 'SUCCESS_EMPTY':
				return (
					<div className="searchPatient__results">
						<InfoBox type="info" message={t('common.searchnotfound')} />
					</div>
				);

			default:
				return (
					<div className="searchPatient__results">
						<InfoBox type="error" message={errorMessage} />
					</div>
				);
		}
	};

	return (
		<Dialog
			open={open}
			onClose={onClose}
			maxWidth="lg"
			fullWidth
			data-cy="patient-selector-modal"
		>
			<DialogTitle className="pregnancy-form__modal-title">
				<span>{t('nav.searchpatient')}</span>
				<IconButton
					size="small"
					onClick={onClose}
					aria-label={t('common.close')}
				>
					<CloseIcon fontSize="small" />
				</IconButton>
			</DialogTitle>
			<DialogContent dividers className="pregnancy-form__modal-content">
				<div className="searchPatient">
					<form
						data-cy="search-patient-panel"
						className="searchPatient__panel"
						onSubmit={formik.handleSubmit}
					>
						<div className="searchPatient__primary">
							<div className="row center-xs">
								<div
									className="searchPatient__formItem"
									data-cy="modal-patient-code"
								>
									<TextField
										theme="light"
										field={formik.getFieldProps('id')}
										label={t('patient.patientID')}
										isValid={isValid('id')}
										errorText={getErrorText('id')}
										onBlur={formik.handleBlur}
										type="number"
									/>
								</div>
							</div>
						</div>
						<div className="searchPatient__buttonContainer">
							<MuiButton
								className="searchPatient__button"
								type="submit"
								disabled={searchStatus === 'LOADING'}
								data-cy="modal-patient-search-btn"
							>
								<SearchIcon width="20" height="20" />
								<div className="searchPatient__button__label">
									{t('common.search')}
								</div>
							</MuiButton>
						</div>
						<div className="searchPatient__secondary">
							<div className="searchPatient__info">
								{t('common.searchpatientinstruction')}
							</div>
							<div className="row center-xs">
								<div
									className="searchPatient__formItem"
									data-cy="modal-patient-firstname"
								>
									<TextField
										field={formik.getFieldProps('firstName')}
										theme="regular"
										label={t('patient.firstname')}
										isValid={isValid('firstName')}
										errorText={getErrorText('firstName')}
										onBlur={formik.handleBlur}
										disabled={isSearchById}
									/>
								</div>
								<div
									className="searchPatient__formItem"
									data-cy="modal-patient-secondname"
								>
									<TextField
										field={formik.getFieldProps('secondName')}
										theme="regular"
										label={t('patient.secondname')}
										isValid={isValid('secondName')}
										errorText={getErrorText('secondName')}
										onBlur={formik.handleBlur}
										disabled={isSearchById}
									/>
								</div>
							</div>
							<div className="row center-xs">
								<div className="searchPatient__formItem">
									<DateField
										theme="regular"
										fieldName="birthDate"
										fieldValue={formik.values.birthDate}
										disableFuture={false}
										disabled={isSearchById}
										format="dd/MM/yyyy"
										isValid={isValid('birthDate')}
										errorText={getErrorText('birthDate')}
										label={t('patient.birthdate')}
										onChange={dateFieldHandleOnChange('birthDate')}
									/>
								</div>
								<div className="searchPatient__formItem">
									<TextField
										field={formik.getFieldProps('address')}
										theme="regular"
										label={t('patient.address')}
										isValid={isValid('address')}
										errorText={getErrorText('address')}
										onBlur={formik.handleBlur}
										disabled={isSearchById}
									/>
								</div>
							</div>
						</div>
					</form>
					{renderSearchResults()}
				</div>
			</DialogContent>
		</Dialog>
	);
};

export default PatientSelectorModal;
