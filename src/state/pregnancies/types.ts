import type { PregnancyDTO } from '../../generated';
import type { ApiResponse } from '../types';

export type IPregnancyState = {
	current: ApiResponse<PregnancyDTO>;
	create: ApiResponse<PregnancyDTO>;
	update: ApiResponse<PregnancyDTO>;
	hasActive: ApiResponse<boolean>;
};
