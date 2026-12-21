import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MedicationOutlinedIcon from '@mui/icons-material/MedicationOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import UndoOutlinedIcon from '@mui/icons-material/UndoOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
	Checkbox,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	TextField,
} from '@mui/material';
import { type FC, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { firstValueFrom } from 'rxjs';
import {
	type AdmissionDTO,
	AdmissionsApi,
	type BillConfigDTO,
	type BillDTO,
	type BillItemGroupDTO,
	type BillPrescriptionDTO,
	BillsApi,
	MedicalStockWardApi,
	type MedicalWardDTO,
	OthersPriceApi,
	type PatientDTO,
	type PriceDTO,
	type PriceListDTO,
	PriceListsApi,
	type PricesOthersDTO,
	type UserDTO,
	UsersApi,
	type WardDTO,
	WardsApi,
} from '~/generated';
import { customConfiguration } from '~/libraries/apiUtils/configuration';
import { wrapper } from '~/libraries/apiUtils/wrapper';
import { useAppSelector } from '~/libraries/hooks/redux';
import checkIcon from '../../../../assets/check-icon.png';
import warningIcon from '../../../../assets/warning-icon.png';
import { PATHS } from '../../../../consts';
import AppHeader from '../../../accessories/appHeader/AppHeader';
import ConfirmationDialog from '../../../accessories/confirmationDialog/ConfirmationDialog';
import Footer from '../../../accessories/footer/Footer';
import InfoBox from '../../../accessories/infoBox/InfoBox';
import PatientPicker from '../../../accessories/patientPicker/PatientPicker';
import classes from './BillFormActivity.module.scss';
import {
	buildFullBillPayload,
	buildPriceId,
	computeBillTotals,
	computeChangeDue,
	formatAmount,
	getPatientFullName,
	getPatientInitials,
	inferItemGroup,
	mapBillItemsDtoToRows,
	mapBillPaymentsDtoToRows,
	nextLocalId,
	repriceItemsForList,
	toDateTimeLocal,
	validateBillForm,
} from './billFormUtils';
import type {
	ActiveModal,
	BillItemRow,
	BillPaymentRow,
	ItemPickerGroup,
	PrescriptionCandidate,
} from './types';

const DEFAULT_CURRENCY = 'FCFA';

const extractErrorMessage = (err: unknown, fallback: string): string => {
	if (typeof err === 'object' && err !== null) {
		const record = err as Record<string, unknown>;
		const response = record.response as Record<string, unknown> | undefined;
		const msg =
			(typeof response?.message === 'string' && response.message) ||
			(typeof record.message === 'string' && record.message);
		if (msg && msg !== 'ajax error') return msg;
	}
	return fallback;
};

const GROUP_LABEL_KEY: Record<ItemPickerGroup | 'CUSTOM', string> = {
	MED: 'accounting.billForm.groups.medical',
	EXA: 'accounting.billForm.groups.exam',
	OPE: 'accounting.billForm.groups.operation',
	OTH: 'accounting.billForm.groups.other',
	CUSTOM: 'accounting.billForm.groups.custom',
};

export const BillFormActivity: FC = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { id } = useParams<{ id?: string }>();
	const billId = id ? Number.parseInt(id, 10) : undefined;
	const isEditMode = billId !== undefined && !Number.isNaN(billId);

	const userCredentials = useAppSelector(
		(state) => state.main.authentication?.data,
	);
	const currentUsername = userCredentials?.username ?? 'admin';

	const apis = useMemo(() => {
		const cfg = customConfiguration();
		return {
			bills: new BillsApi(cfg),
			prices: new PriceListsApi(cfg),
			othersPrice: new OthersPriceApi(cfg),
			wards: new WardsApi(cfg),
			stockWard: new MedicalStockWardApi(cfg),
			users: new UsersApi(cfg),
			admissions: new AdmissionsApi(cfg),
		};
	}, []);

	// Reference data
	const [priceLists, setPriceLists] = useState<PriceListDTO[]>([]);
	const [allPrices, setAllPrices] = useState<PriceDTO[]>([]);
	const [patientPrices, setPatientPrices] = useState<PriceDTO[]>([]);
	const [pricesOthers, setPricesOthers] = useState<PricesOthersDTO[]>([]);
	const [wards, setWards] = useState<WardDTO[]>([]);
	const [users, setUsers] = useState<UserDTO[]>([]);
	const [itemGroups, setItemGroups] = useState<BillItemGroupDTO[]>([]);
	const [wardStock, setWardStock] = useState<Record<string, number>>({});
	const [wardMedicalDescriptions, setWardMedicalDescriptions] = useState<
		string[]
	>([]);
	const [wardMedicalDetails, setWardMedicalDetails] = useState<
		Record<
			string,
			{ prodCode?: string; description?: string; centralStockQty: number }
		>
	>({});

	// Bill state
	const [existingBill, setExistingBill] = useState<BillDTO | null>(null);
	const [savedBillId, setSavedBillId] = useState<number | undefined>(billId);
	const [patient, setPatient] = useState<PatientDTO | null>(null);
	const [admission, setAdmission] = useState<AdmissionDTO | null>(null);
	const [pendingBills, setPendingBills] = useState<BillDTO[]>([]);
	const [patientHistory, setPatientHistory] = useState<BillDTO[]>([]);
	const [historyLoading, setHistoryLoading] = useState<boolean>(false);
	const [printingReceipt, setPrintingReceipt] = useState<boolean>(false);
	const [prescriptions, setPrescriptions] = useState<PrescriptionCandidate[]>(
		[],
	);
	const [billDate, setBillDate] = useState<string>(() => toDateTimeLocal());
	const [priceListId, setPriceListId] = useState<number | null>(null);
	const [wardCode, setWardCode] = useState<string>('');
	const [guarantorUsername, setGuarantorUsername] = useState<string>('');
	const [billConfig, setBillConfig] = useState<BillConfigDTO>({
		allowBillGuarantor: true,
		partnersModuleEnabled: false,
		stockMvtOnBillSave: true,
		patientHasPartners: false,
	});
	const [items, setItems] = useState<BillItemRow[]>([]);
	const [payments, setPayments] = useState<BillPaymentRow[]>([]);

	// UI state
	const [loading, setLoading] = useState<boolean>(true);
	const [saving, setSaving] = useState<boolean>(false);
	const [error, setError] = useState<string | null>(null);
	const [activeModal, setActiveModal] = useState<ActiveModal>(null);
	const [openCancelDialog, setOpenCancelDialog] = useState<boolean>(false);
	const [openSuccessDialog, setOpenSuccessDialog] = useState<boolean>(false);

	// Modal & quick-add form states
	const [pickerSearch, setPickerSearch] = useState<string>('');
	const [customDesc, setCustomDesc] = useState<string>('');
	const [customQty, setCustomQty] = useState<string>('1');
	const [customPrice, setCustomPrice] = useState<string>('');
	const [selectedRxKeys, setSelectedRxKeys] = useState<Record<string, boolean>>(
		{},
	);
	const [paymentAmount, setPaymentAmount] = useState<string>('');
	const [paymentDate, setPaymentDate] = useState<string>(() =>
		toDateTimeLocal(),
	);
	const [refundAmount, setRefundAmount] = useState<string>('');
	const [refundDate, setRefundDate] = useState<string>(() => toDateTimeLocal());
	const [variablePriceInput, setVariablePriceInput] = useState<string>('');
	const [medicalQtyInput, setMedicalQtyInput] = useState<string>('1');
	const [tenderedAmount, setTenderedAmount] = useState<string>('');
	const [quickSearch, setQuickSearch] = useState<string>('');
	const [quickSelectedPrice, setQuickSelectedPrice] = useState<PriceDTO | null>(
		null,
	);
	const [quickDesc, setQuickDesc] = useState<string>('');
	const [quickQty, setQuickQty] = useState<string>('1');
	const [quickAmount, setQuickAmount] = useState<string>('');
	const [quickDropdownOpen, setQuickDropdownOpen] = useState<boolean>(false);

	const effectivePrices = useMemo(
		() => (patientPrices.length > 0 ? patientPrices : allPrices),
		[patientPrices, allPrices],
	);

	const currency = useMemo(() => {
		const selectedList = priceLists.find((l) => l.id === priceListId);
		return selectedList?.currency?.trim() || DEFAULT_CURRENCY;
	}, [priceLists, priceListId]);

	const totals = useMemo(
		() => computeBillTotals(items, payments),
		[items, payments],
	);

	const isReadOnly = existingBill?.status === 'D';
	const isPatientMissing = !patient;
	const isFormLocked = isReadOnly || isPatientMissing;

	const resolveUnitPrice = useCallback(
		(group: string, itemCode: string, listId: number | null): number => {
			if (!listId) return 0;
			const targetPriceId = buildPriceId(group, itemCode).toUpperCase();
			const match = effectivePrices.find(
				(p) =>
					p.list?.id === listId &&
					(buildPriceId(p.group, p.item).toUpperCase() === targetPriceId ||
						(p.group.toUpperCase() === group.toUpperCase() &&
							p.item === itemCode)),
			);
			return match?.price ?? 0;
		},
		[effectivePrices],
	);

	// Load reference catalogs + existing bill when editing
	useEffect(() => {
		let cancelled = false;
		const load = async () => {
			setLoading(true);
			setError(null);
			try {
				const [listsRes, pricesRes, othersRes, wardsRes, usersRes, groupsRes] =
					await Promise.all([
						firstValueFrom(wrapper(() => apis.prices.getPriceLists())).catch(
							() => [] as PriceListDTO[],
						),
						firstValueFrom(wrapper(() => apis.prices.getPrices())).catch(
							() => [] as PriceDTO[],
						),
						firstValueFrom(
							wrapper(() => apis.othersPrice.getPricesOthers()),
						).catch(() => [] as PricesOthersDTO[]),
						firstValueFrom(wrapper(() => apis.wards.getWards())).catch(
							() => [] as WardDTO[],
						),
						firstValueFrom(wrapper(() => apis.users.getUser({}))).catch(
							() => [] as UserDTO[],
						),
						firstValueFrom(wrapper(() => apis.bills.getBillItemGroups())).catch(
							() => [] as BillItemGroupDTO[],
						),
					]);

				if (cancelled) return;
				setPriceLists(listsRes);
				setAllPrices(pricesRes);
				setPricesOthers(Array.isArray(othersRes) ? othersRes : []);
				setWards(wardsRes);
				setUsers(usersRes);
				setItemGroups(groupsRes);

				if (isEditMode && billId !== undefined) {
					const [billDto, itemDtos, paymentDtos] = await Promise.all([
						firstValueFrom(wrapper(() => apis.bills.getBill({ id: billId }))),
						firstValueFrom(
							wrapper(() => apis.bills.getItems({ billId })),
						).catch(() => []),
						firstValueFrom(
							wrapper(() => apis.bills.getPaymentsByBillId({ billId })),
						).catch(() => []),
					]);
					if (cancelled) return;
					setExistingBill(billDto);
					setPatient(billDto.patient ?? null);
					setBillDate(toDateTimeLocal(billDto.date));
					const matchedList =
						listsRes.find((l) => l.id === billDto.listId) ??
						listsRes.find((l) => l.name === billDto.listName) ??
						listsRes[0];
					setPriceListId(matchedList?.id ?? null);
					setWardCode(billDto.wardCode ?? '');
					setGuarantorUsername(
						billDto.guarantorUsername ?? billDto.user ?? currentUsername,
					);
					setItems(mapBillItemsDtoToRows(itemDtos));
					setPayments(mapBillPaymentsDtoToRows(paymentDtos));
				} else {
					setPriceListId(listsRes[0]?.id ?? null);
					const pharmacyWard = wardsRes.find((w) =>
						(w.description ?? '').toLowerCase().includes('pharm'),
					);
					setWardCode(pharmacyWard?.code ?? wardsRes[0]?.code ?? '');
					setGuarantorUsername('');
				}
			} catch (err) {
				if (!cancelled) {
					setError(extractErrorMessage(err, t('common.somethingwrong')));
				}
			} finally {
				if (!cancelled) {
					setLoading(false);
				}
			}
		};
		void load();
		return () => {
			cancelled = true;
		};
	}, [apis, billId, isEditMode, currentUsername, t]);

	// Load ward stock when ward changes
	useEffect(() => {
		setQuickSearch('');
		setQuickSelectedPrice(null);
		setQuickDesc('');
		setQuickAmount('');
		setQuickDropdownOpen(false);
		setWardStock({});
		setWardMedicalDescriptions([]);
		setWardMedicalDetails({});
		if (!wardCode) {
			return;
		}
		let cancelled = false;
		firstValueFrom(wrapper(() => apis.stockWard.getMedicalsWard({ wardCode })))
			.then((rows: MedicalWardDTO[]) => {
				if (cancelled) return;
				const safeRows = Array.isArray(rows) ? rows : [];
				const rawMap: Record<string, number> = {};
				const rawDetails: Record<
					string,
					{ prodCode?: string; description?: string; centralStockQty: number }
				> = {};
				for (const row of safeRows) {
					const rowWardCode = row.id?.ward?.code;
					if (rowWardCode && rowWardCode !== wardCode) {
						continue;
					}
					const med = row.id?.medical;
					if (med?.code !== undefined) {
						const key = String(med.code);
						rawMap[key] =
							(rawMap[key] ?? 0) +
							(row.in_quantity ?? 0) -
							(row.out_quantity ?? 0);
						const centralStockQty =
							(med.initialqty ?? 0) + (med.inqty ?? 0) - (med.outqty ?? 0);
						rawDetails[key] = {
							prodCode: med.prod_code,
							description: med.description,
							centralStockQty,
						};
					}
				}
				const map: Record<string, number> = {};
				const descriptions = new Set<string>();
				const details: Record<
					string,
					{ prodCode?: string; description?: string; centralStockQty: number }
				> = {};
				for (const [key, qty] of Object.entries(rawMap)) {
					if (qty <= 0) continue;
					map[key] = qty;
					if (rawDetails[key]) {
						details[key] = rawDetails[key];
						if (rawDetails[key].description) {
							descriptions.add(rawDetails[key].description);
						}
					}
				}
				setWardStock(map);
				setWardMedicalDescriptions(Array.from(descriptions));
				setWardMedicalDetails(details);
			})
			.catch(() => {
				if (!cancelled) {
					setWardStock({});
					setWardMedicalDescriptions([]);
					setWardMedicalDetails({});
				}
			});
		return () => {
			cancelled = true;
		};
	}, [apis.stockWard, wardCode]);

	// Load billing config (guarantor/partners/stock flags + whether selected patient has a partner)
	useEffect(() => {
		let cancelled = false;
		firstValueFrom(
			wrapper(() => apis.bills.getBillConfig({ patientCode: patient?.code })),
		)
			.then((cfg) => {
				if (!cancelled && cfg) {
					setBillConfig(cfg);
				}
			})
			.catch(() => {
				// keep defaults
			});
		return () => {
			cancelled = true;
		};
	}, [apis.bills, patient?.code]);

	// Load patient-specific reduced prices when patient or price list changes
	useEffect(() => {
		const patCode = patient?.code;
		if (!patCode) {
			setPatientPrices([]);
			return;
		}
		let cancelled = false;
		firstValueFrom(
			wrapper(() =>
				apis.bills.getPatientBillPrices({
					patientCode: patCode,
					listId: priceListId ?? undefined,
				}),
			),
		)
			.then((rows) => {
				if (cancelled) return;
				const safeRows = Array.isArray(rows) ? rows : [];
				setPatientPrices(safeRows);
				if (safeRows.length > 0 && priceListId) {
					setItems((prev) => repriceItemsForList(prev, priceListId, safeRows));
				}
			})
			.catch(() => {
				if (!cancelled) setPatientPrices([]);
			});
		return () => {
			cancelled = true;
		};
	}, [apis.bills, patient?.code, priceListId]);

	// Load patient-specific admission, pending bills, and prescriptions
	useEffect(() => {
		const patCode = patient?.code;
		if (!patCode) {
			setAdmission(null);
			setPendingBills([]);
			setPrescriptions([]);
			return;
		}
		let cancelled = false;
		const loadPatientContext = async () => {
			const [admRes, pendingRes, rxRes] = await Promise.all([
				firstValueFrom(
					wrapper(() =>
						apis.admissions.getCurrentAdmission({ patientCode: patCode }),
					),
				).catch(() => null),
				firstValueFrom(
					wrapper(() =>
						apis.bills.getPendingBills({ patientCode: patCode }),
					),
				).catch(() => [] as BillDTO[]),
				firstValueFrom(
					wrapper(() =>
						apis.bills.getBillPrescriptions({ patientCode: patCode }),
					),
				).catch(() => [] as BillPrescriptionDTO[]),
			]);

			if (cancelled) return;
			setAdmission(admRes);
			const safePending = Array.isArray(pendingRes) ? pendingRes : [];
			setPendingBills(
				safePending.filter((b) => b.status === 'O' && b.id !== billId),
			);

			const safeRx = Array.isArray(rxRes) ? rxRes : [];
			const candidates: PrescriptionCandidate[] = [];
			for (const rx of safeRx) {
				const rawGroup = (rx.group ?? '').toUpperCase();
				if (rawGroup !== 'MED' && rawGroup !== 'EXA' && rawGroup !== 'OPE') {
					continue;
				}
				const itemId = rx.itemId ?? '';
				if (!itemId) continue;
				const priceId = buildPriceId(rawGroup, itemId);
				const priceMatch = effectivePrices.find(
					(p) => p.group.toUpperCase() === rawGroup && p.item === itemId,
				);
				candidates.push({
					key: `${rawGroup}-${rx.prescriptionId ?? itemId}-${candidates.length}`,
					prescriptionId: rx.prescriptionId,
					group: rawGroup,
					itemId,
					priceId,
					description:
						rx.description || priceMatch?.description || `${rawGroup} #${itemId}`,
					quantity: Math.max(1, Math.round(rx.quantity ?? 1)),
					unitPrice: resolveUnitPrice(rawGroup, itemId, priceListId),
					date: rx.date,
				});
			}
			setPrescriptions(candidates);
		};
		void loadPatientContext();
		return () => {
			cancelled = true;
		};
	}, [apis, patient?.code, billId, effectivePrices, priceListId, resolveUnitPrice]);

	const handlePriceListChange = (nextListId: number) => {
		setPriceListId(nextListId);
		setItems((prev) => repriceItemsForList(prev, nextListId, effectivePrices));
	};

	const isVariablePriceEligible = useCallback(
		(price?: PriceDTO | null): boolean => {
			if (!price || !price.variable) return false;
			if (price.group.toUpperCase() === 'OTH') {
				const othId = Number.parseInt(price.item, 10);
				if (
					!Number.isNaN(othId) &&
					pricesOthers.some((o) => o.id === othId && Boolean(o.undefined))
				) {
					return false;
				}
			}
			return true;
		},
		[pricesOthers],
	);

	const getMedicalStockForPrice = useCallback(
		(price: PriceDTO) => {
			const directDetails = wardMedicalDetails[price.item];
			const matchedEntry =
				directDetails ??
				Object.values(wardMedicalDetails).find(
					(d) => d.description && d.description === price.description,
				);
			const matchedKey = Object.hasOwn(wardStock, price.item)
				? price.item
				: Object.entries(wardMedicalDetails).find(
						([, d]) => d.description && d.description === price.description,
					)?.[0];
			const wardQty = matchedKey !== undefined ? (wardStock[matchedKey] ?? 0) : 0;
			const alreadyBilledQty = items.reduce((sum, bi) => {
				const matchCode =
					bi.itemId === price.item ||
					bi.priceId.toUpperCase() ===
						buildPriceId(price.group, price.item).toUpperCase() ||
					(matchedEntry?.prodCode &&
						bi.itemDisplayCode === matchedEntry.prodCode);
				const matchDesc =
					bi.itemDescription && bi.itemDescription === price.description;
				return matchCode || matchDesc ? sum + bi.itemQuantity : sum;
			}, 0);
			return {
				prodCode: matchedEntry?.prodCode ?? '',
				availableInWard: Math.max(0, wardQty - alreadyBilledQty),
				centralStockQty: matchedEntry?.centralStockQty ?? 0,
			};
		},
		[wardMedicalDetails, wardStock, items],
	);

	const handleAddPriceItem = (
		price: PriceDTO,
		sourceLabel?: string,
		qty = 1,
		overrideAmount?: number,
	) => {
		const isVar = isVariablePriceEligible(price);
		if (isVar && overrideAmount === undefined) {
			setVariablePriceInput(String(price.price ?? 0));
			setActiveModal({ type: 'variablePrice', price, qty, sourceLabel });
			return;
		}
		const group = inferItemGroup(buildPriceId(price.group, price.item));
		const priceId = buildPriceId(price.group, price.item);
		const unitPrice = overrideAmount ?? price.price;
		const safeQty = Math.max(1, qty);
		const medInfo =
			group === 'MED' ? wardMedicalDetails[price.item] : undefined;
		setItems((prev) => {
			const existingIdx = isVar
				? -1
				: prev.findIndex((row) => row.isPrice && row.priceId === priceId);
			if (existingIdx >= 0) {
				const updated = [...prev];
				updated[existingIdx] = {
					...updated[existingIdx],
					itemQuantity: updated[existingIdx].itemQuantity + safeQty,
				};
				return updated;
			}
			return [
				...prev,
				{
					localId: nextLocalId('item'),
					isPrice: true,
					isVariable: isVar,
					priceId,
					itemId: price.item,
					itemDisplayCode: medInfo?.prodCode || price.item,
					itemDescription: price.description,
					group,
					sourceLabel,
					itemQuantity: safeQty,
					itemAmount: unitPrice,
				},
			];
		});
		setError(null);
	};

	const handleSelectPriceFromPickerOrSearch = (
		price: PriceDTO,
		sourceLabel?: string,
		overrideAmount?: number,
	) => {
		if (price.group.toUpperCase() === 'MED') {
			setMedicalQtyInput('1');
			setActiveModal({
				type: 'medicalQty',
				price,
				sourceLabel,
				overrideAmount,
			});
			return;
		}
		if (!isVariablePriceEligible(price)) {
			setActiveModal(null);
		}
		handleAddPriceItem(price, sourceLabel, 1, overrideAmount);
	};

	const handleConfirmMedicalQty = () => {
		if (activeModal?.type !== 'medicalQty') return;
		const parsedQty = Number.parseInt(medicalQtyInput, 10);
		if (Number.isNaN(parsedQty) || parsedQty <= 0) return;
		const { price, sourceLabel, overrideAmount } = activeModal;
		if (!isVariablePriceEligible(price) || overrideAmount !== undefined) {
			setActiveModal(null);
		}
		handleAddPriceItem(price, sourceLabel, parsedQty, overrideAmount);
		setMedicalQtyInput('1');
	};

	const handleConfirmVariablePrice = () => {
		if (activeModal?.type !== 'variablePrice') return;
		const parsed = Number.parseFloat(variablePriceInput);
		if (Number.isNaN(parsed) || parsed < 0) return;
		handleAddPriceItem(
			activeModal.price,
			activeModal.sourceLabel,
			activeModal.qty ?? 1,
			parsed,
		);
		setVariablePriceInput('');
		setActiveModal(null);
	};

	const handleQuickAdd = () => {
		if (isFormLocked) return;
		const qty = Math.max(1, Number.parseInt(quickQty, 10) || 1);
		if (quickSelectedPrice) {
			const enteredAmount = Number.parseFloat(quickAmount);
			const override =
				isVariablePriceEligible(quickSelectedPrice) &&
				!Number.isNaN(enteredAmount) &&
				enteredAmount >= 0
					? enteredAmount
					: undefined;
			handleAddPriceItem(quickSelectedPrice, undefined, qty, override);
		} else {
			const desc = quickDesc.trim() || quickSearch.trim();
			const unitPrice = Number.parseFloat(quickAmount);
			if (!desc || Number.isNaN(unitPrice) || unitPrice < 0) return;
			setItems((prev) => [
				...prev,
				{
					localId: nextLocalId('custom'),
					isPrice: false,
					priceId: '',
					itemId: '',
					itemDisplayCode: '',
					itemDescription: desc,
					group: 'CUSTOM',
					itemQuantity: qty,
					itemAmount: unitPrice,
				},
			]);
		}
		setQuickSearch('');
		setQuickSelectedPrice(null);
		setQuickDesc('');
		setQuickQty('1');
		setQuickAmount('');
		setQuickDropdownOpen(false);
		setError(null);
	};

	const handleAddCustomItem = () => {
		const qty = Number.parseInt(customQty, 10);
		const unitPrice = Number.parseFloat(customPrice);
		if (
			!customDesc.trim() ||
			Number.isNaN(qty) ||
			qty <= 0 ||
			Number.isNaN(unitPrice) ||
			unitPrice < 0
		) {
			return;
		}
		setItems((prev) => [
			...prev,
			{
				localId: nextLocalId('custom'),
				isPrice: false,
				priceId: '',
				itemId: '',
				itemDisplayCode: '',
				itemDescription: customDesc.trim(),
				group: 'CUSTOM',
				itemQuantity: qty,
				itemAmount: unitPrice,
			},
		]);
		setCustomDesc('');
		setCustomQty('1');
		setCustomPrice('');
		setActiveModal(null);
		setError(null);
	};

	const availablePrescriptions = useMemo(
		() =>
			prescriptions.filter(
				(rx) =>
					!items.some((row) =>
						rx.prescriptionId !== undefined
							? row.prescriptionId === rx.prescriptionId &&
								row.group === rx.group
							: row.priceId === rx.priceId &&
								row.group === rx.group &&
								row.sourceLabel ===
									t('accounting.billForm.sources.fromPrescription'),
					),
			),
		[prescriptions, items, t],
	);

	const handleAddSelectedPrescriptions = () => {
		const chosen = availablePrescriptions.filter(
			(rx) => selectedRxKeys[rx.key],
		);
		if (chosen.length === 0) return;
		setItems((prev) => {
			const next = [...prev];
			for (const rx of chosen) {
				const alreadyAdded = next.some((row) =>
					rx.prescriptionId !== undefined
						? row.prescriptionId === rx.prescriptionId &&
							row.group === rx.group
						: row.priceId === rx.priceId &&
							row.group === rx.group &&
							row.sourceLabel ===
								t('accounting.billForm.sources.fromPrescription'),
				);
				if (alreadyAdded) continue;
				next.push({
					localId: nextLocalId('rx'),
					isPrice: true,
					priceId: rx.priceId,
					itemId: rx.itemId,
					itemDisplayCode: rx.itemId,
					itemDescription: rx.description,
					group: rx.group,
					sourceLabel: t('accounting.billForm.sources.fromPrescription'),
					prescriptionId: rx.prescriptionId,
					itemQuantity: rx.quantity,
					itemAmount: rx.unitPrice,
				});
			}
			return next;
		});
		setSelectedRxKeys({});
		setActiveModal(null);
		setError(null);
	};

	const handleAddItemGroup = (group: BillItemGroupDTO) => {
		const groupItems = group.items ?? [];
		if (groupItems.length === 0) return;
		setItems((prev) => [
			...prev,
			...groupItems.map((gi) => ({
				localId: nextLocalId('grp'),
				isPrice: Boolean(gi.price),
				priceId: gi.priceId ?? '',
				itemId: gi.priceId ?? '',
				itemDisplayCode: gi.priceId ?? '',
				itemDescription: gi.description ?? '',
				group: inferItemGroup(gi.priceId),
				sourceLabel: group.title,
				itemQuantity: gi.quantity ?? 1,
				itemAmount: gi.amount ?? 0,
			})),
		]);
		setActiveModal(null);
		setError(null);
	};

	const updateItemQty = (localId: string, nextQty: number) => {
		const clamped = Math.max(1, Number.isNaN(nextQty) ? 1 : nextQty);
		setItems((prev) =>
			prev.map((row) =>
				row.localId === localId ? { ...row, itemQuantity: clamped } : row,
			),
		);
	};

	const removeItem = (localId: string) => {
		setItems((prev) => prev.filter((row) => row.localId !== localId));
	};

	const handleAddPayment = () => {
		const amount = Number.parseFloat(paymentAmount);
		if (Number.isNaN(amount) || amount <= 0) return;
		setPayments((prev) => [
			...prev,
			{
				localId: nextLocalId('pay'),
				date: paymentDate || toDateTimeLocal(),
				amount,
				user: currentUsername,
			},
		]);
		setPaymentAmount('');
		setActiveModal(null);
	};

	const handlePaidInFull = () => {
		if (totals.balance <= 0) return;
		setPayments((prev) => [
			...prev,
			{
				localId: nextLocalId('pay'),
				date: toDateTimeLocal(),
				amount: totals.balance,
				user: currentUsername,
			},
		]);
	};

	const handleAddRefund = () => {
		const amount = Number.parseFloat(refundAmount);
		if (Number.isNaN(amount) || amount <= 0) return;
		if (amount > totals.overpaid + 0.001) {
			setError(
				t('accounting.billForm.errors.refundTooHigh', {
					max: formatAmount(totals.overpaid),
					currency,
				}),
			);
			return;
		}
		setPayments((prev) => [
			...prev,
			{
				localId: nextLocalId('refund'),
				date: refundDate || toDateTimeLocal(),
				amount: -amount,
				user: currentUsername,
			},
		]);
		setRefundAmount('');
		setActiveModal(null);
		setError(null);
	};

	const handleOpenHistory = async () => {
		if (!patient?.code) return;
		setActiveModal({ type: 'history' });
		setHistoryLoading(true);
		try {
			const rows = await firstValueFrom(
				wrapper(() =>
					apis.bills.searchBills({
						datefrom: '2000-01-01T00:00:00.000Z',
						dateto: new Date().toISOString(),
						patientCode: patient.code,
					}),
				),
			);
			setPatientHistory(Array.isArray(rows) ? rows : []);
		} catch {
			setPatientHistory([]);
		} finally {
			setHistoryLoading(false);
		}
	};

	const handlePrintReceipt = async (targetId?: number) => {
		const idToPrint = targetId ?? savedBillId ?? billId;
		if (!idToPrint) return;
		setPrintingReceipt(true);
		setError(null);
		try {
			const blob = await firstValueFrom(
				wrapper(() => apis.bills.getBillReceipt({ id: idToPrint })),
			);
			const url = URL.createObjectURL(blob);
			window.open(url, '_blank', 'noopener,noreferrer');
		} catch (err) {
			setError(extractErrorMessage(err, t('common.somethingwrong')));
		} finally {
			setPrintingReceipt(false);
		}
	};

	const removePayment = (localId: string) => {
		setPayments((prev) => prev.filter((p) => p.localId !== localId));
	};

	const handleSave = async () => {
		const validationKey = validateBillForm(
			patient,
			items,
			priceListId,
			billDate,
			payments,
			{
				wardCode,
				guarantorUsername,
				allowBillGuarantor: billConfig.allowBillGuarantor,
				partnersModuleEnabled: billConfig.partnersModuleEnabled,
				patientHasPartners: billConfig.patientHasPartners,
			},
		);
		if (validationKey) {
			setError(t(validationKey));
			return;
		}
		if (!patient || !priceListId) return;
		const selectedList = priceLists.find((l) => l.id === priceListId);
		const payload = buildFullBillPayload({
			existingBill,
			patient,
			billDate,
			priceListId,
			priceListName: selectedList?.name ?? existingBill?.listName ?? '',
			wardCode,
			guarantorUsername,
			currentUser: currentUsername,
			items,
			payments,
		});

		setSaving(true);
		setError(null);
		try {
			if (isEditMode && billId !== undefined) {
				await firstValueFrom(
					wrapper(() =>
						apis.bills.updateBill({ id: billId, fullBillDTO: payload }),
					),
				);
				setSavedBillId(billId);
			} else {
				const created = await firstValueFrom(
					wrapper(() => apis.bills.newBill({ fullBillDTO: payload })),
				);
				if (created?.bill?.id) {
					setSavedBillId(created.bill.id);
				}
			}
			setOpenSuccessDialog(true);
		} catch (err) {
			setError(extractErrorMessage(err, t('common.somethingwrong')));
		} finally {
			setSaving(false);
		}
	};

	const filteredPickerPrices = useMemo(() => {
		if (activeModal?.type !== 'picker') return [];
		if (activeModal.group === 'MED' && !wardCode) return [];
		const q = pickerSearch.trim().toLowerCase();
		const wardDescSet =
			activeModal.group === 'MED' ? new Set(wardMedicalDescriptions) : null;
		return effectivePrices.filter(
			(p) =>
				p.list?.id === priceListId &&
				p.group.toUpperCase() === activeModal.group &&
				(activeModal.group !== 'MED' ||
					Object.hasOwn(wardStock, p.item) ||
					(wardDescSet?.has(p.description ?? '') ?? false)) &&
				(!q ||
					(p.description ?? '').toLowerCase().includes(q) ||
					(p.item ?? '').toLowerCase().includes(q)),
		);
	}, [
		activeModal,
		effectivePrices,
		priceListId,
		pickerSearch,
		wardCode,
		wardStock,
		wardMedicalDescriptions,
	]);

	const quickAddMatches = useMemo(() => {
		const q = quickSearch.trim().toLowerCase();
		if (!q || !priceListId || !wardCode) return [];
		const wardDescSet = new Set(wardMedicalDescriptions);
		return effectivePrices
			.filter(
				(p) =>
					p.list?.id === priceListId &&
					(p.group.toUpperCase() !== 'MED' ||
						Object.hasOwn(wardStock, p.item) ||
						wardDescSet.has(p.description ?? '')) &&
					((p.description ?? '').toLowerCase().includes(q) ||
						(p.item ?? '').toLowerCase().includes(q)),
			)
			.slice(0, 12);
	}, [
		quickSearch,
		priceListId,
		effectivePrices,
		wardCode,
		wardStock,
		wardMedicalDescriptions,
	]);

	const selectedWardName =
		wards.find((w) => w.code === wardCode)?.description ?? '';

	const breadcrumbMap = useMemo(
		() => ({
			[t('nav.accounting')]: PATHS.accounting,
			[t('accounting.tabs.bills')]: PATHS.accounting_bills,
			[isEditMode && billId
				? t('accounting.billForm.editTitle', { id: billId })
				: t('accounting.billForm.newTitle')]: '',
		}),
		[t, isEditMode, billId],
	);

	const firstPendingBill = pendingBills[0];
	const changeDue = computeChangeDue(
		Number.parseFloat(tenderedAmount),
		totals.balance,
	);

	return (
		<div className={classes.billFormPage} data-cy="bill-form-activity">
			<AppHeader
				userCredentials={userCredentials ?? {}}
				breadcrumbMap={breadcrumbMap}
			/>

			<div className={classes.background}>
				<div className={classes.container}>
					<header className={classes.header}>
						<button
							type="button"
							className={classes.backBtn}
							data-cy="bill-form-back"
							aria-label={t('common.back')}
							onClick={() => setOpenCancelDialog(true)}
						>
							<ArrowBackIosNewIcon fontSize="small" />
						</button>
						<div className={classes.titleWrap}>
							<h1 className={classes.title} data-cy="bill-form-title">
								{isEditMode && billId
									? t('accounting.billForm.editTitle', { id: billId })
									: t('accounting.billForm.newTitle')}
							</h1>
							<span className={classes.statusHint}>
								{isEditMode
									? existingBill?.status === 'C'
										? t('accounting.billForm.status.closed')
										: existingBill?.status === 'D'
											? t('accounting.billForm.status.deleted')
											: t('accounting.billForm.status.open')
									: t('accounting.billForm.status.draft')}
							</span>
						</div>
					</header>

					{error && <InfoBox type="error" message={error} />}

					{loading ? (
						<div className={classes.loadingWrap}>
							<CircularProgress size={32} />
						</div>
					) : (
						<div className={classes.layout}>
							{/* Left column */}
							<div className={classes.leftCol}>
								{/* Patient & metadata card */}
								<section className={classes.card}>
									<div className={classes.patientRow}>
										{patient ? (
											<div className={classes.patientInfo}>
												<div className={classes.avatar}>
													{getPatientInitials(patient)}
												</div>
												<div>
													<div
														className={classes.patientName}
														data-cy="bill-patient-name"
													>
														{getPatientFullName(patient)}
													</div>
													<div className={classes.patientMeta}>
														{t('accounting.billForm.patientCode', {
															code: patient.code,
														})}
														{patient.sex
															? ` · ${
																	patient.sex === 'M'
																		? t('common.male')
																		: t('common.female')
																}`
															: ''}
														{patient.age !== undefined
															? ` · ${patient.age} ${t('common.years')}`
															: ''}
														{admission?.ward?.description
															? ` · ${t('accounting.billForm.admittedWard', {
																	ward: admission.ward.description,
																})}`
															: ` · ${t('accounting.billForm.outpatient')}`}
													</div>
												</div>
											</div>
										) : (
											<div className={classes.patientMeta}>
												{t('accounting.billForm.noPatientSelected')}
											</div>
										)}

										<div className={classes.patientActions}>
											<button
												type="button"
												className={`${classes.outlineBtn} ${classes.selectPatientBtn}`}
												data-cy="bill-change-patient"
												disabled={isReadOnly || isEditMode}
												onClick={() => setActiveModal({ type: 'patient' })}
											>
												{patient
													? t('accounting.billForm.changePatient')
													: t('accounting.billForm.selectPatient')}
											</button>
											{patient && !isEditMode && !isReadOnly && (
												<button
													type="button"
													className={classes.iconSquareBtn}
													data-cy="bill-clear-patient"
													aria-label={t('common.clear')}
													onClick={() => setPatient(null)}
												>
													<CloseIcon fontSize="small" />
												</button>
											)}
										</div>
									</div>

									{firstPendingBill && (
										<div
											className={classes.pendingAlert}
											data-cy="bill-pending-alert"
										>
											<span className={classes.pendingAlertText}>
												<WarningAmberRoundedIcon fontSize="small" />
												<span>
													{t('accounting.billForm.pendingBillWarning', {
														id: firstPendingBill.id,
														balance: formatAmount(
															firstPendingBill.balance ?? 0,
														),
														currency: currency,
													})}
												</span>
											</span>
											<button
												type="button"
												className={classes.pendingOpenLink}
												onClick={() =>
													navigate(
														PATHS.accounting_bills_edit.replace(
															':id',
															String(firstPendingBill.id),
														),
													)
												}
											>
												{t('accounting.billForm.openPendingBill', {
													id: firstPendingBill.id,
												})}
											</button>
										</div>
									)}

									<div className={classes.metaGrid}>
										<TextField
											id="bill-date"
											type="datetime-local"
											fullWidth
											size="small"
											variant="outlined"
											disabled={isFormLocked}
											label={t('accounting.billForm.fields.billDate')}
											value={billDate}
											onChange={(e) => setBillDate(e.target.value)}
											slotProps={{
												inputLabel: { shrink: true },
												htmlInput: { 'data-cy': 'bill-date-input' },
											}}
										/>

										<TextField
											id="bill-price-list"
											select
											fullWidth
											size="small"
											variant="outlined"
											disabled={isFormLocked}
											label={t('accounting.billForm.fields.priceList')}
											value={priceListId ?? ''}
											onChange={(e) =>
												handlePriceListChange(Number(e.target.value))
											}
											slotProps={{
												select: { native: true },
												inputLabel: { shrink: true },
												htmlInput: { 'data-cy': 'bill-price-list' },
											}}
										>
											{priceLists.map((list) => (
												<option key={list.id} value={list.id}>
													{list.name}
												</option>
											))}
										</TextField>

										<TextField
											id="bill-ward"
											select
											fullWidth
											size="small"
											variant="outlined"
											disabled={isFormLocked}
											label={t('accounting.billForm.fields.wardStock')}
											value={wardCode}
											onChange={(e) => setWardCode(e.target.value)}
											slotProps={{
												select: { native: true },
												inputLabel: { shrink: true },
												htmlInput: { 'data-cy': 'bill-ward-select' },
											}}
										>
											<option value="">—</option>
											{wards.map((ward) => (
												<option key={ward.code} value={ward.code}>
													{ward.description}
												</option>
											))}
										</TextField>

										<TextField
											id="bill-guarantor"
											select
											fullWidth
											size="small"
											variant="outlined"
											disabled={isFormLocked}
											label={t('accounting.billForm.fields.guarantor')}
											value={guarantorUsername}
											onChange={(e) => setGuarantorUsername(e.target.value)}
											slotProps={{
												select: { native: true },
												inputLabel: { shrink: true },
												htmlInput: { 'data-cy': 'bill-guarantor-select' },
											}}
										>
											<option value="">—</option>
											{users.map((u) => (
												<option key={u.userName} value={u.userName}>
													{u.userName}
												</option>
											))}
										</TextField>
									</div>
								</section>

								{/* Items card */}
								<section className={classes.card}>
									<div className={classes.cardHeader}>
										<h2 className={classes.cardTitle}>
											{t('accounting.billForm.itemsTitle')}
										</h2>
										{items.length > 0 && !isFormLocked && (
											<button
												type="button"
												className={classes.textDangerBtn}
												data-cy="bill-remove-all"
												onClick={() => setItems([])}
											>
												{t('accounting.billForm.removeAll')}
											</button>
										)}
									</div>

									<div
										className={classes.toolbar}
										title={
											isPatientMissing
												? t('accounting.billForm.errors.patientRequired')
												: undefined
										}
									>
										<button
											type="button"
											className={classes.toolbarBtn}
											data-cy="bill-add-med"
											disabled={isFormLocked || !priceListId || !wardCode}
											onClick={() => {
												setPickerSearch('');
												setActiveModal({ type: 'picker', group: 'MED' });
											}}
										>
											<MedicationOutlinedIcon />
											{t('accounting.billForm.groups.medical')}
										</button>
										<button
											type="button"
											className={classes.toolbarBtn}
											data-cy="bill-add-exa"
											disabled={isFormLocked || !priceListId}
											onClick={() => {
												setPickerSearch('');
												setActiveModal({ type: 'picker', group: 'EXA' });
											}}
										>
											<ScienceOutlinedIcon />
											{t('accounting.billForm.groups.exam')}
										</button>
										<button
											type="button"
											className={classes.toolbarBtn}
											data-cy="bill-add-ope"
											disabled={isFormLocked || !priceListId}
											onClick={() => {
												setPickerSearch('');
												setActiveModal({ type: 'picker', group: 'OPE' });
											}}
										>
											<BuildOutlinedIcon />
											{t('accounting.billForm.groups.operation')}
										</button>
										<button
											type="button"
											className={classes.toolbarBtn}
											data-cy="bill-add-oth"
											disabled={isFormLocked || !priceListId}
											onClick={() => {
												setPickerSearch('');
												setActiveModal({ type: 'picker', group: 'OTH' });
											}}
										>
											<AddCircleOutlineIcon />
											{t('accounting.billForm.groups.other')}
										</button>
										<button
											type="button"
											className={classes.toolbarBtn}
											data-cy="bill-add-custom"
											disabled={isFormLocked}
											onClick={() => setActiveModal({ type: 'custom' })}
										>
											<EditOutlinedIcon />
											{t('accounting.billForm.groups.custom')}
										</button>
										<button
											type="button"
											className={classes.toolbarBtn}
											data-cy="bill-add-prescription"
											disabled={isFormLocked}
											onClick={() => {
												setSelectedRxKeys({});
												setActiveModal({ type: 'prescriptions' });
											}}
										>
											<DescriptionOutlinedIcon />
											{t('accounting.billForm.fromPrescription')}
											{availablePrescriptions.length > 0 && (
												<span className={classes.badge}>
													{availablePrescriptions.length}
												</span>
											)}
										</button>
										<button
											type="button"
											className={classes.toolbarBtn}
											data-cy="bill-add-group"
											disabled={isFormLocked}
											onClick={() => setActiveModal({ type: 'groups' })}
										>
											<LayersOutlinedIcon />
											{t('accounting.billForm.itemGroup')}
										</button>
									</div>

									<div className={classes.quickAddBar}>
										<div className={classes.quickSearchWrap}>
											<TextField
												fullWidth
												size="small"
												variant="outlined"
												disabled={isFormLocked || !wardCode}
												label={t('common.search')}
												value={quickSearch}
												onFocus={() => setQuickDropdownOpen(true)}
												onBlur={() =>
													setTimeout(() => setQuickDropdownOpen(false), 150)
												}
												onChange={(e) => {
													setQuickSearch(e.target.value);
													setQuickSelectedPrice(null);
													setQuickDropdownOpen(true);
												}}
												onKeyDown={(e) => {
													if (e.key === 'Enter') {
														e.preventDefault();
														if (
															!quickSelectedPrice &&
															quickAddMatches.length === 1
														) {
															const only = quickAddMatches[0];
															setQuickSearch('');
															setQuickDropdownOpen(false);
															handleSelectPriceFromPickerOrSearch(only);
														} else {
															handleQuickAdd();
														}
													}
												}}
												slotProps={{
													htmlInput: { 'data-cy': 'bill-quick-search' },
												}}
											/>
											{quickDropdownOpen && quickAddMatches.length > 0 && (
												<div className={classes.quickDropdown}>
													{quickAddMatches.map((price) => {
														const isMed = price.group.toUpperCase() === 'MED';
														const stockInfo = isMed
															? getMedicalStockForPrice(price)
															: null;
														return (
															<button
																key={`${price.id ?? price.item}-${price.group}`}
																type="button"
																className={classes.quickDropdownItem}
																onMouseDown={(e) => {
																	e.preventDefault();
																	setQuickDropdownOpen(false);
																	if (isMed) {
																		setQuickSearch('');
																		setQuickSelectedPrice(null);
																		setQuickDesc('');
																		setQuickAmount('');
																		handleSelectPriceFromPickerOrSearch(price);
																	} else {
																		setQuickSelectedPrice(price);
																		setQuickSearch(price.description);
																		setQuickDesc(price.description);
																		setQuickAmount(String(price.price));
																	}
																}}
															>
																<span>
																	{price.description}
																	{stockInfo ? (
																		<span className={classes.itemSub}>
																			{' '}
																			({t('accounting.billForm.stockShort')}:{' '}
																			{stockInfo.availableInWard})
																		</span>
																	) : null}
																</span>
																<strong>
																	{formatAmount(price.price)} {currency}
																</strong>
															</button>
														);
													})}
												</div>
											)}
										</div>
										<TextField
											fullWidth
											size="small"
											variant="outlined"
											disabled={isFormLocked || Boolean(quickSelectedPrice)}
											label={t('accounting.billForm.columns.item')}
											value={quickDesc}
											onChange={(e) => setQuickDesc(e.target.value)}
											slotProps={{
												htmlInput: { 'data-cy': 'bill-quick-desc' },
											}}
										/>
										<TextField
											fullWidth
											size="small"
											type="number"
											variant="outlined"
											disabled={isFormLocked}
											label={t('accounting.billForm.columns.qty')}
											value={quickQty}
											onChange={(e) => setQuickQty(e.target.value)}
											slotProps={{
												htmlInput: { min: 1, 'data-cy': 'bill-quick-qty' },
											}}
										/>
										<TextField
											fullWidth
											size="small"
											type="number"
											variant="outlined"
											disabled={
												isFormLocked ||
												(Boolean(quickSelectedPrice) &&
													!isVariablePriceEligible(quickSelectedPrice))
											}
											label={t('accounting.billForm.columns.amount')}
											value={quickAmount}
											onChange={(e) => setQuickAmount(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === 'Enter') {
													e.preventDefault();
													handleQuickAdd();
												}
											}}
											slotProps={{
												htmlInput: { min: 0, 'data-cy': 'bill-quick-amount' },
											}}
										/>
										<button
											type="button"
											className={classes.outlineBtn}
											data-cy="bill-quick-add"
											disabled={
												isFormLocked ||
												(!quickSelectedPrice &&
													(!quickDesc.trim() || !quickAmount.trim()))
											}
											onClick={handleQuickAdd}
										>
											{t('common.add')}
										</button>
									</div>

									{items.length === 0 ? (
										<div
											className={classes.emptyState}
											data-cy="bill-items-empty"
										>
											{isPatientMissing
												? t('accounting.billForm.errors.patientRequired')
												: t('accounting.billForm.emptyItems')}
										</div>
									) : (
										<div className={classes.tableWrap}>
											<table
												className={classes.itemsTable}
												data-cy="bill-items-table"
											>
												<thead>
													<tr>
														<th>{t('accounting.billForm.columns.item')}</th>
														<th className={classes.qtyCol}>
															{t('accounting.billForm.columns.qty')}
														</th>
														<th className={classes.numCol}>
															{t('accounting.billForm.columns.unitPrice')}
														</th>
														<th className={classes.numCol}>
															{t('accounting.billForm.columns.amount')}
														</th>
														<th aria-label={t('common.actions')} />
													</tr>
												</thead>
												<tbody>
													{items.map((row) => {
														const stock =
															row.group === 'MED' && row.itemId
																? wardStock[row.itemId]
																: undefined;
														const lowStock =
															stock !== undefined && row.itemQuantity > stock;
														const lineTotal =
															row.itemQuantity * row.itemAmount;
														return (
															<tr key={row.localId}>
																<td>
																	<div className={classes.itemName}>
																		{row.itemDescription}
																	</div>
																	<div
																		className={`${classes.itemSub} ${
																			lowStock ? classes.stockWarn : ''
																		}`}
																	>
																		{t(GROUP_LABEL_KEY[row.group])}
																		{' · '}
																		{lowStock
																			? t('accounting.billForm.lowStock', {
																					count: stock,
																					ward: selectedWardName,
																				})
																			: row.sourceLabel ||
																				(row.isPrice
																					? t(
																							'accounting.billForm.sources.priceList',
																						)
																					: t(
																							'accounting.billForm.groups.custom',
																						))}
																	</div>
																</td>
																<td className={classes.qtyCol}>
																	<div className={classes.qtyStepper}>
																		<button
																			type="button"
																			className={classes.qtyBtn}
																			disabled={
																				isFormLocked || row.itemQuantity <= 1
																			}
																			onClick={() =>
																				updateItemQty(
																					row.localId,
																					row.itemQuantity - 1,
																				)
																			}
																		>
																			−
																		</button>
																		<input
																			type="number"
																			min={1}
																			className={classes.qtyInput}
																			disabled={isFormLocked}
																			value={row.itemQuantity}
																			onChange={(e) =>
																				updateItemQty(
																					row.localId,
																					Number.parseInt(e.target.value, 10),
																				)
																			}
																		/>
																		<button
																			type="button"
																			className={classes.qtyBtn}
																			disabled={isFormLocked}
																			onClick={() =>
																				updateItemQty(
																					row.localId,
																					row.itemQuantity + 1,
																				)
																			}
																		>
																			+
																		</button>
																	</div>
																</td>
																<td className={classes.numCol}>
																	{formatAmount(row.itemAmount)}
																</td>
																<td className={classes.amountCell}>
																	{formatAmount(lineTotal)}
																</td>
																<td className={classes.numCol}>
																	<button
																		type="button"
																		className={classes.trashBtn}
																		disabled={isReadOnly}
																		aria-label={t('common.delete')}
																		onClick={() => removeItem(row.localId)}
																	>
																		<DeleteOutlineIcon fontSize="small" />
																	</button>
																</td>
															</tr>
														);
													})}
												</tbody>
											</table>
										</div>
									)}
								</section>
							</div>

							{/* Right column */}
							<aside className={classes.rightCol}>
								<section className={classes.card}>
									<div className={classes.summaryRow}>
										<span>{t('accounting.billForm.summary.items')}</span>
										<strong data-cy="bill-summary-count">
											{totals.itemCount}
										</strong>
									</div>
									<div className={classes.summaryRow}>
										<span>{t('accounting.billForm.summary.total')}</span>
										<strong data-cy="bill-summary-total">
											{formatAmount(totals.total)}
										</strong>
									</div>
									<div className={classes.summaryRow}>
										<span>{t('accounting.billForm.summary.paid')}</span>
										<strong data-cy="bill-summary-paid">
											{formatAmount(totals.paid)}
										</strong>
									</div>
									<hr className={classes.divider} />
									<div className={classes.toPayRow}>
										<span className={classes.toPayLabel}>
											{t('accounting.billForm.summary.toPay')}
										</span>
										<span
											className={classes.toPayAmount}
											data-cy="bill-summary-balance"
										>
											{formatAmount(totals.balance)}
											<span>{currency}</span>
										</span>
									</div>

									<div className={classes.payBtnsRow}>
										<button
											type="button"
											className={classes.outlineBtn}
											data-cy="bill-add-payment"
											disabled={isFormLocked || totals.balance <= 0}
											onClick={() => {
												setPaymentAmount(String(totals.balance));
												setPaymentDate(toDateTimeLocal());
												setActiveModal({ type: 'payment' });
											}}
										>
											{t('accounting.billForm.summary.paymentBtn')}
										</button>
										<button
											type="button"
											className={classes.darkBtn}
											data-cy="bill-paid-in-full"
											disabled={isFormLocked || totals.balance <= 0}
											onClick={handlePaidInFull}
										>
											{t('accounting.billForm.summary.paidInFull')}
										</button>
									</div>

									<div className={classes.secondaryBtnsRow}>
										<button
											type="button"
											className={classes.softBtn}
											data-cy="bill-give-change"
											disabled={isPatientMissing || totals.balance <= 0}
											onClick={() => {
												setTenderedAmount('');
												setActiveModal({ type: 'change' });
											}}
										>
											{t('accounting.billForm.summary.giveChange')}
										</button>
										<button
											type="button"
											className={classes.outlineBtn}
											data-cy="bill-add-refund"
											disabled={isFormLocked || totals.overpaid <= 0}
											onClick={() => {
												setRefundAmount(String(totals.overpaid));
												setRefundDate(toDateTimeLocal());
												setActiveModal({ type: 'refund' });
											}}
										>
											<UndoOutlinedIcon fontSize="small" />
											{t('accounting.billForm.summary.refundBtn')}
										</button>
									</div>

									<div className={classes.secondaryBtnsRow}>
										<button
											type="button"
											className={classes.outlineBtn}
											data-cy="bill-history-btn"
											disabled={isPatientMissing}
											onClick={() => void handleOpenHistory()}
										>
											<HistoryOutlinedIcon fontSize="small" />
											{t('accounting.billForm.summary.historyBtn')}
										</button>
										<button
											type="button"
											className={classes.outlineBtn}
											data-cy="bill-print-receipt"
											disabled={!(savedBillId ?? billId) || printingReceipt}
											onClick={() => void handlePrintReceipt()}
										>
											<PrintOutlinedIcon fontSize="small" />
											{t('accounting.billForm.summary.printReceipt')}
										</button>
									</div>
								</section>

								<section className={classes.card}>
									<h2 className={classes.cardTitle}>
										{t('accounting.billForm.paymentsTitle')}
									</h2>
									{payments.length === 0 ? (
										<p className={classes.itemSub}>
											{t('accounting.billForm.emptyPayments')}
										</p>
									) : (
										<ul
											className={classes.paymentsList}
											data-cy="bill-payments-list"
										>
											{payments.map((p) => (
												<li key={p.localId} className={classes.paymentItem}>
													<div>
														<div
															className={`${classes.paymentAmount} ${
																p.amount < 0 ? classes.refundAmount : ''
															}`}
														>
															{formatAmount(p.amount)} {currency}
															{p.amount < 0
																? ` (${t('accounting.billForm.summary.refundBtn')})`
																: ''}
														</div>
														<div className={classes.paymentMeta}>
															{new Date(p.date).toLocaleString()} · {p.user}
														</div>
													</div>
													{!isReadOnly && (
														<button
															type="button"
															className={classes.trashBtn}
															aria-label={t('common.delete')}
															onClick={() => removePayment(p.localId)}
														>
															<DeleteOutlineIcon fontSize="small" />
														</button>
													)}
												</li>
											))}
										</ul>
									)}
								</section>

								<div className={classes.footerActions}>
									<button
										type="button"
										className={classes.outlineBtn}
										data-cy="bill-cancel-button"
										disabled={saving}
										onClick={() => setOpenCancelDialog(true)}
									>
										{t('common.cancel')}
									</button>
									<button
										type="button"
										className={classes.primaryBtn}
										data-cy="bill-save-button"
										disabled={isReadOnly || saving}
										onClick={() => void handleSave()}
									>
										{saving
											? t('common.saving')
											: t('accounting.billForm.saveBill')}
									</button>
								</div>
							</aside>
						</div>
					)}
				</div>
			</div>

			<Footer />

			{/* Patient Picker Dialog */}
			<Dialog
				open={activeModal?.type === 'patient'}
				onClose={() => setActiveModal(null)}
				maxWidth="sm"
				fullWidth
			>
				<DialogTitle>{t('accounting.billForm.selectPatient')}</DialogTitle>
				<DialogContent>
					<div className={classes.dialogStack}>
						<PatientPicker
							fieldName="bill-patient"
							fieldValue={patient?.code ?? 0}
							initialValue={patient ?? undefined}
							label={t('accounting.billForm.fields.patient')}
							isValid={false}
							errorText=""
							enableFocus={false}
							onBlur={() => {}}
							onPatientSelect={(selected: PatientDTO) => {
								if (selected?.code) {
									setPatient(selected);
									setActiveModal(null);
									setError(null);
								}
							}}
						/>
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.close')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Item Picker Dialog (MED / EXA / OPE / OTH) */}
			<Dialog
				open={activeModal?.type === 'picker'}
				onClose={() => setActiveModal(null)}
				maxWidth="sm"
				fullWidth
			>
				<DialogTitle>
					{activeModal?.type === 'picker'
						? t('accounting.billForm.dialogs.addItem', {
								group: t(GROUP_LABEL_KEY[activeModal.group]),
							})
						: ''}
				</DialogTitle>
				<DialogContent>
					<div className={classes.dialogStack}>
						<TextField
							autoFocus
							fullWidth
							size="small"
							variant="outlined"
							label={t('common.search')}
							value={pickerSearch}
							onChange={(e) => setPickerSearch(e.target.value)}
							slotProps={{ htmlInput: { 'data-cy': 'bill-picker-search' } }}
						/>
						<div className={classes.pickerList}>
							{filteredPickerPrices.length === 0 ? (
								<div className={classes.emptyState}>{t('common.noData')}</div>
							) : (
								filteredPickerPrices.slice(0, 100).map((price) => (
									<button
										key={`${price.id ?? price.item}-${price.group}`}
										type="button"
										className={classes.pickerItem}
										onClick={() => {
											handleSelectPriceFromPickerOrSearch(price);
										}}
									>
										<div>
											<div className={classes.itemName}>
												{price.description}
											</div>
											<div className={classes.itemSub}>{price.item}</div>
										</div>
										<strong>
											{formatAmount(price.price)} {currency}
										</strong>
									</button>
								))
							)}
						</div>
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.close')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Custom Item Dialog */}
			<Dialog
				open={activeModal?.type === 'custom'}
				onClose={() => setActiveModal(null)}
				maxWidth="xs"
				fullWidth
			>
				<DialogTitle>{t('accounting.billForm.dialogs.customItem')}</DialogTitle>
				<DialogContent>
					<div className={classes.dialogStack}>
						<TextField
							autoFocus
							required
							fullWidth
							size="small"
							label={t('accounting.billForm.columns.item')}
							value={customDesc}
							onChange={(e) => setCustomDesc(e.target.value)}
							slotProps={{ htmlInput: { 'data-cy': 'bill-custom-desc' } }}
						/>
						<TextField
							required
							type="number"
							fullWidth
							size="small"
							label={t('accounting.billForm.columns.qty')}
							value={customQty}
							onChange={(e) => setCustomQty(e.target.value)}
							slotProps={{
								htmlInput: { min: 1, 'data-cy': 'bill-custom-qty' },
							}}
						/>
						<TextField
							required
							type="number"
							fullWidth
							size="small"
							label={`${t('accounting.billForm.columns.unitPrice')} (${currency})`}
							value={customPrice}
							onChange={(e) => setCustomPrice(e.target.value)}
							slotProps={{
								htmlInput: { min: 0, 'data-cy': 'bill-custom-price' },
							}}
						/>
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.cancel')}
					</button>
					<button
						type="button"
						className={classes.primaryBtn}
						data-cy="bill-custom-confirm"
						onClick={handleAddCustomItem}
					>
						{t('common.add')}
					</button>
				</DialogActions>
			</Dialog>

			{/* From Prescription Dialog */}
			<Dialog
				open={activeModal?.type === 'prescriptions'}
				onClose={() => setActiveModal(null)}
				maxWidth="sm"
				fullWidth
			>
				<DialogTitle>{t('accounting.billForm.fromPrescription')}</DialogTitle>
				<DialogContent>
					<div className={classes.pickerList}>
						{availablePrescriptions.length === 0 ? (
							<div className={classes.emptyState}>
								{t('accounting.billForm.noPrescriptions')}
							</div>
						) : (
							(['MED', 'EXA', 'OPE'] as const).map((group) => {
								const groupRows = availablePrescriptions.filter(
									(rx) => rx.group === group,
								);
								if (groupRows.length === 0) return null;
								const groupLabel = t(GROUP_LABEL_KEY[group]);
								const groupTotal = groupRows.reduce(
									(sum, rx) => sum + rx.unitPrice * rx.quantity,
									0,
								);
								const groupSelectedRows = groupRows.filter((rx) =>
									Boolean(selectedRxKeys[rx.key]),
								);
								const groupSelectedTotal = groupSelectedRows.reduce(
									(sum, rx) => sum + rx.unitPrice * rx.quantity,
									0,
								);
								const allChecked =
									groupSelectedRows.length === groupRows.length;
								const someChecked =
									groupSelectedRows.length > 0 && !allChecked;
								return (
									<div key={group}>
										<div className={classes.rxSectionHeader}>
											<span className={classes.patientInfo}>
												<Checkbox
													id={`rx-select-all-${group}`}
													size="small"
													checked={allChecked}
													indeterminate={someChecked}
													onChange={(e) => {
														const checked = e.target.checked;
														setSelectedRxKeys((prev) => {
															const next = { ...prev };
															for (const rx of groupRows) {
																next[rx.key] = checked;
															}
															return next;
														});
													}}
												/>
												<span>
													{t('accounting.billForm.selectAll', {
														group: groupLabel.toLowerCase(),
													})}
												</span>
											</span>
											<span className={classes.rxTotals}>
												<span>
													{t('accounting.billForm.summary.total')}:{' '}
													<strong>
														{formatAmount(groupTotal)} {currency}
													</strong>
												</span>
												<span>
													{t('accounting.billForm.selected')}:{' '}
													<strong>
														{formatAmount(groupSelectedTotal)} {currency}
													</strong>
												</span>
											</span>
										</div>
										{groupRows.map((rx) => (
											<div key={rx.key} className={classes.pickerItem}>
												<span className={classes.patientInfo}>
													<Checkbox
														id={rx.key}
														size="small"
														checked={Boolean(selectedRxKeys[rx.key])}
														onChange={(e) =>
															setSelectedRxKeys((prev) => ({
																...prev,
																[rx.key]: e.target.checked,
															}))
														}
													/>
													<span>
														<div className={classes.itemName}>
															{rx.description}
														</div>
														<div className={classes.itemSub}>
															{rx.quantity > 1
																? `${formatAmount(rx.unitPrice)} ${currency} × ${rx.quantity}`
																: `×${rx.quantity}`}
														</div>
													</span>
												</span>
												<strong>
													{formatAmount(rx.unitPrice * rx.quantity)} {currency}
												</strong>
											</div>
										))}
									</div>
								);
							})
						)}
					</div>
					{availablePrescriptions.length > 0 && (
						<div className={classes.rxSummaryBar}>
							<span>
								{t('accounting.billForm.summary.total')}:{' '}
								<strong>
									{formatAmount(
										availablePrescriptions.reduce(
											(sum, rx) => sum + rx.unitPrice * rx.quantity,
											0,
										),
									)}{' '}
									{currency}
								</strong>
							</span>
							<span>
								{t('accounting.billForm.selected')}:{' '}
								<strong>
									{formatAmount(
										availablePrescriptions.reduce(
											(sum, rx) =>
												selectedRxKeys[rx.key]
													? sum + rx.unitPrice * rx.quantity
													: sum,
											0,
										),
									)}{' '}
									{currency}
								</strong>
							</span>
						</div>
					)}
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.cancel')}
					</button>
					<button
						type="button"
						className={classes.primaryBtn}
						disabled={
							!availablePrescriptions.some((rx) => selectedRxKeys[rx.key])
						}
						onClick={handleAddSelectedPrescriptions}
					>
						{t('common.add')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Item Group Dialog */}
			<Dialog
				open={activeModal?.type === 'groups'}
				onClose={() => setActiveModal(null)}
				maxWidth="sm"
				fullWidth
			>
				<DialogTitle>{t('accounting.billForm.itemGroup')}</DialogTitle>
				<DialogContent>
					<div className={classes.pickerList}>
						{itemGroups.length === 0 ? (
							<div className={classes.emptyState}>
								{t('accounting.billForm.noItemGroups')}
							</div>
						) : (
							itemGroups.map((group) => (
								<button
									key={group.id}
									type="button"
									className={classes.pickerItem}
									onClick={() => handleAddItemGroup(group)}
								>
									<div>
										<div className={classes.itemName}>{group.title}</div>
										<div className={classes.itemSub}>
											{group.description ||
												t('accounting.billForm.groupItemsCount', {
													count: group.items?.length ?? 0,
												})}
										</div>
									</div>
									<strong>
										{formatAmount(group.total ?? 0)} {currency}
									</strong>
								</button>
							))
						)}
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.close')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Payment Dialog */}
			<Dialog
				open={activeModal?.type === 'payment'}
				onClose={() => setActiveModal(null)}
				maxWidth="xs"
				fullWidth
			>
				<DialogTitle>{t('accounting.billForm.dialogs.addPayment')}</DialogTitle>
				<DialogContent>
					<div className={classes.dialogStack}>
						<TextField
							autoFocus
							required
							type="number"
							fullWidth
							size="small"
							label={`${t('accounting.billForm.columns.amount')} (${currency})`}
							value={paymentAmount}
							onChange={(e) => setPaymentAmount(e.target.value)}
							slotProps={{
								htmlInput: { min: 1, 'data-cy': 'bill-payment-amount' },
							}}
						/>
						<TextField
							type="datetime-local"
							fullWidth
							size="small"
							label={t('accounting.billForm.fields.paymentDate')}
							value={paymentDate}
							onChange={(e) => setPaymentDate(e.target.value)}
							slotProps={{ inputLabel: { shrink: true } }}
						/>
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.cancel')}
					</button>
					<button
						type="button"
						className={classes.primaryBtn}
						data-cy="bill-payment-confirm"
						onClick={handleAddPayment}
					>
						{t('common.add')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Give Change Dialog */}
			<Dialog
				open={activeModal?.type === 'change'}
				onClose={() => setActiveModal(null)}
				maxWidth="xs"
				fullWidth
			>
				<DialogTitle>{t('accounting.billForm.summary.giveChange')}</DialogTitle>
				<DialogContent>
					<div className={classes.dialogStack}>
						<div className={classes.summaryRow}>
							<span>{t('accounting.billForm.summary.toPay')}</span>
							<strong>
								{formatAmount(totals.balance)} {currency}
							</strong>
						</div>
						<TextField
							autoFocus
							type="number"
							fullWidth
							size="small"
							label={`${t('accounting.billForm.dialogs.amountReceived')} (${currency})`}
							value={tenderedAmount}
							onChange={(e) => setTenderedAmount(e.target.value)}
							slotProps={{ htmlInput: { min: 0 } }}
						/>
						<div className={classes.changeResult}>
							<span>{t('accounting.billForm.dialogs.changeToReturn')}</span>
							<span>
								{formatAmount(changeDue)} {currency}
							</span>
						</div>
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.primaryBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.ok')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Medical Quantity & Stock Dialog (aligned with desktop askMedicalQuantity) */}
			<Dialog
				open={activeModal?.type === 'medicalQty'}
				onClose={() => setActiveModal(null)}
				maxWidth="xs"
				fullWidth
			>
				<DialogTitle>
					{t('accounting.billForm.dialogs.medicalQtyTitle')}
				</DialogTitle>
				<DialogContent>
					{activeModal?.type === 'medicalQty' &&
						(() => {
							const info = getMedicalStockForPrice(activeModal.price);
							const titleText = info.prodCode
								? `${activeModal.price.description} (${info.prodCode})`
								: activeModal.price.description;
							return (
								<div className={classes.dialogStack}>
									<div className={classes.itemName}>{titleText}</div>
									<div
										className={
											info.availableInWard > 0
												? classes.stockAvailOk
												: classes.stockAvailZero
										}
									>
										{selectedWardName
											? t('accounting.billForm.dialogs.availableInWard', {
													ward: selectedWardName,
													qty: info.availableInWard,
												})
											: t('accounting.billForm.dialogs.availableInWardGeneral', {
													qty: info.availableInWard,
												})}
									</div>
									<div className={classes.stockTotalLine}>
										{t('accounting.billForm.dialogs.totalStock', {
											qty: info.centralStockQty,
										})}
									</div>
									<TextField
										autoFocus
										fullWidth
										size="small"
										type="number"
										variant="outlined"
										label={t('accounting.billForm.dialogs.insertQuantity')}
										value={medicalQtyInput}
										onChange={(e) => setMedicalQtyInput(e.target.value)}
										onKeyDown={(e) => {
											if (e.key === 'Enter') {
												e.preventDefault();
												handleConfirmMedicalQty();
											}
										}}
										slotProps={{
											htmlInput: { min: 1, 'data-cy': 'bill-medical-qty-input' },
										}}
									/>
								</div>
							);
						})()}
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.cancel')}
					</button>
					<button
						type="button"
						className={classes.primaryBtn}
						data-cy="bill-medical-qty-confirm"
						onClick={handleConfirmMedicalQty}
					>
						{t('common.ok')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Variable Price Dialog */}
			<Dialog
				open={activeModal?.type === 'variablePrice'}
				onClose={() => setActiveModal(null)}
				maxWidth="xs"
				fullWidth
			>
				<DialogTitle>
					{t('accounting.billForm.dialogs.variablePriceTitle')}
				</DialogTitle>
				<DialogContent>
					<div className={classes.dialogStack}>
						{activeModal?.type === 'variablePrice' && (
							<div className={classes.itemName}>
								{activeModal.price.description}
							</div>
						)}
						<TextField
							autoFocus
							fullWidth
							size="small"
							type="number"
							variant="outlined"
							label={`${t('accounting.billForm.columns.unitPrice')} (${currency})`}
							value={variablePriceInput}
							onChange={(e) => setVariablePriceInput(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									handleConfirmVariablePrice();
								}
							}}
							slotProps={{
								htmlInput: { min: 0, 'data-cy': 'bill-variable-price-input' },
							}}
						/>
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.cancel')}
					</button>
					<button
						type="button"
						className={classes.primaryBtn}
						data-cy="bill-variable-price-confirm"
						onClick={handleConfirmVariablePrice}
					>
						{t('common.add')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Refund Dialog */}
			<Dialog
				open={activeModal?.type === 'refund'}
				onClose={() => setActiveModal(null)}
				maxWidth="xs"
				fullWidth
			>
				<DialogTitle>
					{t('accounting.billForm.dialogs.refundTitle')}
				</DialogTitle>
				<DialogContent>
					<div className={classes.dialogStack}>
						<div className={classes.summaryRow}>
							<span>{t('accounting.billForm.dialogs.dueRefund')}</span>
							<strong>
								{formatAmount(totals.overpaid)} {currency}
							</strong>
						</div>
						<TextField
							autoFocus
							fullWidth
							size="small"
							type="number"
							variant="outlined"
							label={`${t('accounting.billForm.columns.amount')} (${currency})`}
							value={refundAmount}
							onChange={(e) => setRefundAmount(e.target.value)}
							slotProps={{
								htmlInput: {
									min: 0,
									max: totals.overpaid,
									'data-cy': 'bill-refund-amount',
								},
							}}
						/>
						<TextField
							fullWidth
							size="small"
							type="datetime-local"
							variant="outlined"
							label={t('accounting.billForm.fields.billDate')}
							value={refundDate}
							onChange={(e) => setRefundDate(e.target.value)}
							slotProps={{ inputLabel: { shrink: true } }}
						/>
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.cancel')}
					</button>
					<button
						type="button"
						className={classes.primaryBtn}
						data-cy="bill-refund-confirm"
						onClick={handleAddRefund}
					>
						{t('accounting.billForm.summary.refundBtn')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Patient Bill History Dialog */}
			<Dialog
				open={activeModal?.type === 'history'}
				onClose={() => setActiveModal(null)}
				maxWidth="sm"
				fullWidth
			>
				<DialogTitle>
					{t('accounting.billForm.dialogs.historyTitle')}
				</DialogTitle>
				<DialogContent>
					<div className={classes.pickerList}>
						{historyLoading ? (
							<div className={classes.loadingWrap}>
								<CircularProgress size={28} />
							</div>
						) : patientHistory.length === 0 ? (
							<div className={classes.emptyState}>{t('common.noData')}</div>
						) : (
							patientHistory.map((b) => (
								<button
									key={b.id}
									type="button"
									className={classes.pickerItem}
									onClick={() => {
										setActiveModal(null);
										if (b.id) {
											navigate(
												PATHS.accounting_bills_edit.replace(
													':id',
													String(b.id),
												),
											);
										}
									}}
								>
									<div>
										<div className={classes.itemName}>
											#{b.id} ·{' '}
											{b.date ? new Date(b.date).toLocaleDateString() : '—'}
										</div>
										<div className={classes.itemSub}>
											{b.listName ?? '—'} ·{' '}
											{b.status === 'C'
												? t('accounting.billForm.status.closed')
												: b.status === 'D'
													? t('accounting.billForm.status.deleted')
													: t('accounting.billForm.status.open')}
										</div>
									</div>
									<strong>
										{formatAmount(b.amount ?? 0)} {currency}
									</strong>
								</button>
							))
						)}
					</div>
				</DialogContent>
				<DialogActions>
					<button
						type="button"
						className={classes.outlineBtn}
						onClick={() => setActiveModal(null)}
					>
						{t('common.close')}
					</button>
				</DialogActions>
			</Dialog>

			{/* Cancel Confirmation */}
			<ConfirmationDialog
				isOpen={openCancelDialog}
				title={t('common.cancel')}
				icon={warningIcon}
				info={t('accounting.billForm.confirmCancel')}
				primaryButtonLabel={t('common.yes')}
				secondaryButtonLabel={t('common.no')}
				handlePrimaryButtonClick={() => {
					setOpenCancelDialog(false);
					navigate(PATHS.accounting_bills);
				}}
				handleSecondaryButtonClick={() => setOpenCancelDialog(false)}
			/>

			{/* Save Success Dialog */}
			<ConfirmationDialog
				isOpen={openSuccessDialog}
				title={t('accounting.billForm.savedTitle')}
				icon={checkIcon}
				info={t('accounting.billForm.savedSuccess')}
				primaryButtonLabel={t('common.ok')}
				handlePrimaryButtonClick={() => {
					setOpenSuccessDialog(false);
					navigate(PATHS.accounting_bills);
				}}
				handleSecondaryButtonClick={() => {
					setOpenSuccessDialog(false);
					navigate(PATHS.accounting_bills);
				}}
			/>
		</div>
	);
};

export default BillFormActivity;
