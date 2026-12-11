import { ApiResponse } from '../types';
import type { IPregnancyState } from './types';

export const initial: IPregnancyState = {
	search: new ApiResponse({ status: 'IDLE' }),
	stats: new ApiResponse({ status: 'IDLE' }),
	current: new ApiResponse({ status: 'IDLE' }),
	create: new ApiResponse({ status: 'IDLE' }),
	update: new ApiResponse({ status: 'IDLE' }),
	hasActive: new ApiResponse({ status: 'IDLE' }),
};
