import type { PollyServer } from '@pollyjs/core';
import { billResults } from '../fixtures/billDTO';
import { billItemDTOs } from '../fixtures/billItemDTO';
import { billPaymentsDTOs } from '../fixtures/billPaymentsDTO';

export const billRoutes = (server: PollyServer) => {
	server.namespace('/bills', () => {
		server.post('/').intercept((req, res) => {
			const body = req.jsonBody();
			switch (body.id) {
				case 'fail':
					res.status(400);
					break;
				default:
					res.status(201).json(body);
					break;
			}
		});

		server.get('/config').intercept((_req, res) => {
			res.status(200).json({
				allowBillGuarantor: true,
				partnersModuleEnabled: false,
				stockMvtOnBillSave: true,
				patientHasPartners: false,
			});
		});

		server.get('/item-groups').intercept((_req, res) => {
			res.status(200).json([
				{
					id: 1,
					title: 'Standard Consultation Pack',
					description: 'Consultation + basic blood test',
					total: 11000,
					items: [
						{
							id: 1,
							price: true,
							priceId: 'OTH01',
							description: 'General consultation',
							amount: 5000,
							quantity: 1,
						},
					],
				},
			]);
		});

		server.get('/prescriptions/:patientCode').intercept((_req, res) => {
			res.status(200).json([]);
		});

		server.get('/prices/patient/:patientCode').intercept((_req, res) => {
			res.status(200).json([]);
		});

		server.get('/pending').intercept((req, res) => {
			const code = req.query.patient_code;
			res.status(201).json(
				billResults.filter((item) => {
					return (
						(!code ||
							+code === 1 ||
							item.id === 10 ||
							item.patient?.code === +code) &&
						item.status === 'O'
					);
				}),
			);
		});

		server.get('/').intercept((req, res) => {
			const code = req.query.patient_code;
			res.status(201).json(
				billResults.filter((item) => {
					return (
						(!code || +code === 0 || item.patient?.code === +code) &&
						(!req.query.datefrom ||
							new Date(req.query.datefrom?.toString()).getFullYear() ===
								new Date(item.date).getFullYear())
					);
				}),
			);
		});

		server.get('/payments/:bill_id').intercept((_req, res) => {
			res.status(201).json(billPaymentsDTOs);
		});

		server.get('/items/:bill_id').intercept((_req, res) => {
			res.status(201).json(billItemDTOs);
		});

		server.get('/payments').intercept((req, res) => {
			const code = req.query.patient_code;
			res.status(200).json(
				billPaymentsDTOs.filter((item) => {
					const bill = billResults.find((bill) => bill.id === item.billId);
					return !code || +code === 0 || bill?.patient?.code === +code;
				}),
			);
		});

		server.get('/:id/receipt').intercept((_req, res) => {
			res.status(200).send('%PDF-1.4');
		});

		server.get('/:id').intercept((req, res) => {
			const id = +(req.params.id ?? '0');
			const found = billResults.find((item) => item.id === id);
			if (!found) {
				res.status(404).json({ message: 'Bill not found' });
				return;
			}
			res.status(200).json(found);
		});

		server.delete('/:id').intercept((req, res) => {
			const code = req.params.id;
			switch (code) {
				case '-1':
					res.status(400);
					break;
				default:
					res.status(200);
					break;
			}
		});

		server.put('/:id').intercept((req, res) => {
			const code = req.params.id;
			if (code === '-1') {
				res.status(400);
				return;
			}
			res.status(200).json(req.jsonBody());
		});
	});
};
