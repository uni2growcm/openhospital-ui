import AddIcon from '@mui/icons-material/Add';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAppSelector } from '~/libraries/hooks/redux';
import { PATHS } from '../../../../consts';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import Button from '../../../accessories/button/Button';
import Footer from '../../../accessories/footer/Footer';
import './styles.scss';

export const PregnanciesActivity: FC = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();

	const breadcrumbMap = {
		[t('nav.maternity')]: PATHS.maternity,
		[t('maternity.pregnancy_care')]: PATHS.maternity_pregnancies,
	};

	const userCredentials = useAppSelector(
		(state) => state.main.authentication.data,
	);

	return (
		<div data-cy="pregnancies-activity" className="pregnancies">
			<AppHeader
				userCredentials={userCredentials}
				breadcrumbMap={breadcrumbMap}
			/>
			<div className="pregnancies__background">
				<div className="pregnancies__content">
					<div className="pregnancies__container">
						<header
							data-cy="pregnancies-header"
							className="pregnancies__header"
						>
							<div className="pregnancies__header__info">
								<h1
									data-cy="pregnancies-title"
									className="pregnancies__header__title"
								>
									{t('maternity.title')}
								</h1>
								<p
									data-cy="pregnancies-subtitle"
									className="pregnancies__header__subtitle"
								>
									{t('maternity.subtitle')}
								</p>
							</div>
							<div className="pregnancies__header__actions">
								<Button
									type="button"
									variant="outlined"
									dataCy="export-excel-button"
									className="pregnancies__action-btn pregnancies__action-btn--secondary"
								>
									<DownloadOutlinedIcon fontSize="small" />
									<span>{t('maternity.export_excel')}</span>
								</Button>
								<Button
									type="button"
									variant="outlined"
									dataCy="reports-button"
									className="pregnancies__action-btn pregnancies__action-btn--secondary"
								>
									<DescriptionOutlinedIcon fontSize="small" />
									<span>{t('maternity.reports')}</span>
								</Button>
								<Button
									type="button"
									variant="contained"
									color="primary"
									dataCy="new-pregnancy-button"
									className="pregnancies__action-btn pregnancies__action-btn--primary"
									onClick={() => navigate(PATHS.maternity_pregnancies_new)}
								>
									<AddIcon fontSize="small" />
									<span>{t('maternity.new_pregnancy')}</span>
								</Button>
							</div>
						</header>
					</div>
				</div>
			</div>
			<Footer />
		</div>
	);
};

export default PregnanciesActivity;
