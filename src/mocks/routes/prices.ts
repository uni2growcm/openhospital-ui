import type { PollyServer } from '@pollyjs/core';
import { priceDTO } from '../fixtures/priceDTO';

export const pricesRoutes = (server: PollyServer) => {
	server.get('/pricelists').intercept((_req, res) => {
		res.status(200).json([
			{
				id: 1,
				code: 'LIST001',
				name: 'Basic',
				description: 'Basic price list',
				currency: 'FCFA',
			},
		]);
	});

	server.get('/pricesothers').intercept((_req, res) => {
		res.status(200).json([]);
	});

	server.namespace('/pricelists/prices', () => {
		server.get('/').intercept((req, res) => {
			const code = req.params.code;
			switch (code) {
				case '1':
					res.status(400);
					break;
				case '2':
					res.status(204);

					break;
				default:
					res.status(200).json(priceDTO);
			}
		});
	});
};
