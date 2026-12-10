import { ApiResponse } from '../types';
import type { IPregnancyState } from './types';

export const initial: IPregnancyState = {
	current: new ApiResponse({ status: 'IDLE' }),
	create: new ApiResponse({ status: 'IDLE' }),
	update: new ApiResponse({ status: 'IDLE' }),
	hasActive: new ApiResponse({ status: 'IDLE' }),
};
