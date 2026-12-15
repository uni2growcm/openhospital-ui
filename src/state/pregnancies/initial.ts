import { ApiResponse } from '../types';
import type { IPregnancyState } from './types';

export const initial: IPregnancyState = {
	search: new ApiResponse({ status: 'IDLE' }),
	stats: new ApiResponse({ status: 'IDLE' }),
	detail: new ApiResponse({ status: 'IDLE' }),
	visits: new ApiResponse({ status: 'IDLE' }),
	delivery: new ApiResponse({ status: 'IDLE' }),
	visitDetail: new ApiResponse({ status: 'IDLE' }),
	createVisit: new ApiResponse({ status: 'IDLE' }),
	updateVisit: new ApiResponse({ status: 'IDLE' }),
	deleteVisit: new ApiResponse({ status: 'IDLE' }),
	visitTypologies: new ApiResponse({ status: 'IDLE' }),
	deliveryTypologies: new ApiResponse({ status: 'IDLE' }),
	createDelivery: new ApiResponse({ status: 'IDLE' }),
	updateDelivery: new ApiResponse({ status: 'IDLE' }),
	current: new ApiResponse({ status: 'IDLE' }),
	create: new ApiResponse({ status: 'IDLE' }),
	update: new ApiResponse({ status: 'IDLE' }),
	delete: new ApiResponse({ status: 'IDLE' }),
	hasActive: new ApiResponse({ status: 'IDLE' }),
};
