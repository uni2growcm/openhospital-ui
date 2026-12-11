import { ApiResponse } from '../types';
import type { IPregnancyState } from './types';

export const initial: IPregnancyState = {
	search: new ApiResponse({ status: 'IDLE' }),
	stats: new ApiResponse({ status: 'IDLE' }),
};
