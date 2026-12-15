import type { SvgIconComponent } from '@mui/icons-material';
import AddIcon from '@mui/icons-material/Add';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '~/libraries/hooks/redux';
import { PATHS } from '../../../../consts';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import Button from '../../../accessories/button/Button';
import Footer from '../../../accessories/footer/Footer';
import './styles.scss';

interface IRegisterAction {
	labelKey: string;
	Icon: SvgIconComponent;
	dataCy: string;
	primary?: boolean;
	onClick?: () => void;
}

interface IRegisterActivityProps {
	breadcrumbKey: string;
	path: string;
	subtitleKey: string;
	actions: IRegisterAction[];
}

interface IMaternityRegisterHeaderProps {
	subtitleKey: string;
	actions: IRegisterAction[];
}

export const MaternityRegisterHeader: FC<IMaternityRegisterHeaderProps> = ({
	subtitleKey,
	actions,
}) => {
	const { t } = useTranslation();

	return (
		<header className="maternityRegister__header">
			<div className="maternityRegister__header__info">
				<h1 className="maternityRegister__header__title">
					{t('maternity.title')}
				</h1>
				<p className="maternityRegister__header__subtitle">{t(subtitleKey)}</p>
			</div>
			<div className="maternityRegister__header__actions">
				{actions.map(({ labelKey, Icon, dataCy, primary, onClick }) => (
					<Button
						key={dataCy}
						type="button"
						variant={primary ? 'contained' : 'outlined'}
						dataCy={dataCy}
						className={`maternityRegister__action-btn ${
							primary
								? 'maternityRegister__action-btn--primary'
								: 'maternityRegister__action-btn--secondary'
						}`}
						onClick={onClick}
					>
						<Icon fontSize="small" />
						<span>{t(labelKey)}</span>
					</Button>
				))}
			</div>
		</header>
	);
};

const MaternityRegisterActivity: FC<IRegisterActivityProps> = ({
	breadcrumbKey,
	path,
	subtitleKey,
	actions,
}) => {
	const { t } = useTranslation();
	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);
	const breadcrumbMap = {
		[t('nav.maternity')]: PATHS.maternity,
		[t(breadcrumbKey)]: path,
	};

	return (
		<div className="maternityRegister">
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={breadcrumbMap}
			/>
			<div className="maternityRegister__background">
				<div className="maternityRegister__content">
					<MaternityRegisterHeader
						subtitleKey={subtitleKey}
						actions={actions}
					/>
				</div>
			</div>
			<Footer />
		</div>
	);
};

export const HivInfantsActivity: FC = () => (
	<MaternityRegisterActivity
		breadcrumbKey="maternity.hiv_followup"
		path={PATHS.maternity_hiv_infants}
		subtitleKey="maternity.hiv_infants_subtitle"
		actions={[
			{
				labelKey: 'maternity.export_excel',
				Icon: DownloadOutlinedIcon,
				dataCy: 'export-excel-button',
			},
			{
				labelKey: 'maternity.enrol_infant',
				Icon: AddIcon,
				dataCy: 'enrol-infant-button',
				primary: true,
			},
		]}
	/>
);

export const FamilyPlanningActivity: FC = () => (
	<MaternityRegisterActivity
		breadcrumbKey="maternity.family_planning"
		path={PATHS.maternity_family_planning}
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
			},
		]}
	/>
);
