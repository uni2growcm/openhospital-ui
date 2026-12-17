import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { PregnancyDeliveryDTO } from '../../../../../generated';
import Button from '../../../../accessories/button/Button';
import {
	extractIsoDate,
	formatDate,
} from '../../pregnanciesActivity/pregnancyUtils';

interface IDeliveryCardProps {
	delivery: PregnancyDeliveryDTO | null;
	onRecordDelivery: () => void;
}

export const DeliveryCard: FC<IDeliveryCardProps> = ({
	delivery,
	onRecordDelivery,
}) => {
	const { t } = useTranslation();
	const hasNewborns = (delivery?.newborns?.length ?? 0) > 0;

	return (
		<section
			className="pregnancy-details__card pregnancy-details__delivery-card"
			data-cy="pregnancy-details-delivery-card"
		>
			<h2 className="pregnancy-details__card-title">
				{t('maternity.details.delivery.title')}
			</h2>

			{!delivery ? (
				<div className="pregnancy-details__delivery-empty">
					<PersonOutlineIcon className="pregnancy-details__delivery-icon" />
					<p className="pregnancy-details__delivery-empty-text">
						{t('maternity.details.delivery.empty')}
					</p>
					<Button
						type="button"
						variant="contained"
						dataCy="record-delivery-button"
						className="pregnancy-details__btn-dark pregnancy-details__delivery-cta"
						onClick={onRecordDelivery}
					>
						<span>{t('maternity.details.record_delivery')}</span>
					</Button>
				</div>
			) : (
				<div className="pregnancy-details__delivery-summary">
					<dl className="pregnancy-details__kv-list">
						<div className="pregnancy-details__kv-row">
							<dt>{t('maternity.details.delivery.date')}</dt>
							<dd>{formatDate(extractIsoDate(delivery.deliveryDate))}</dd>
						</div>
						<div className="pregnancy-details__kv-row">
							<dt>{t('maternity.details.delivery.mode')}</dt>
							<dd>
								{delivery.deliveryTypeDescription ||
									delivery.deliveryMode ||
									'—'}
							</dd>
						</div>
						{delivery.estimatedBloodLoss !== undefined && (
							<div className="pregnancy-details__kv-row">
								<dt>{t('maternity.details.delivery.blood_loss')}</dt>
								<dd>{delivery.estimatedBloodLoss} ml</dd>
							</div>
						)}
						<div className="pregnancy-details__kv-row">
							<dt>{t('maternity.details.delivery.newborns')}</dt>
							<dd>{delivery.newborns?.length ?? 0}</dd>
						</div>
					</dl>

					{hasNewborns && (
						<div className="pregnancy-details__newborns-list">
							{delivery.newborns?.map((nb, idx) => (
								<div
									key={nb.id ?? idx}
									className="pregnancy-details__newborn-item"
								>
									<strong>
										{nb.babyName ||
											`${t('maternity.details.delivery.newborn')} #${idx + 1}`}
									</strong>
									<span>
										{nb.babySex ? `${nb.babySex} · ` : ''}
										{nb.birthWeight ? `${nb.birthWeight} kg` : '—'}
										{nb.apgarScore1Min !== undefined &&
										nb.apgarScore5Min !== undefined
											? ` · APGAR ${nb.apgarScore1Min}/${nb.apgarScore5Min}`
											: ''}
									</span>
								</div>
							))}
						</div>
					)}

					<Button
						type="button"
						variant="outlined"
						dataCy="edit-delivery-button"
						className="pregnancy-details__delivery-cta"
						onClick={onRecordDelivery}
					>
						<span>{t('maternity.delivery_form.edit_title')}</span>
					</Button>
				</div>
			)}

			<div className="pregnancy-details__delivery-docs">
				<button
					type="button"
					className="pregnancy-details__doc-btn"
					disabled={!hasNewborns}
				>
					{t('maternity.details.delivery.birth_declaration')}
				</button>
				<button
					type="button"
					className="pregnancy-details__doc-btn"
					disabled={!hasNewborns}
				>
					{t('maternity.details.delivery.birth_certificate')}
				</button>
			</div>

			{!hasNewborns && (
				<p className="pregnancy-details__delivery-hint">
					{t('maternity.details.delivery.docs_hint')}
				</p>
			)}
		</section>
	);
};

export default DeliveryCard;
