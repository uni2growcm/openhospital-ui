import type {
	PagePregnancyDTO,
	PregnancyDTO,
	PregnancyStatsDTO,
} from '../../generated';
import type { ApiResponse } from '../types';

export type IPregnancyState = {
	search: ApiResponse<PagePregnancyDTO>;
	stats: ApiResponse<PregnancyStatsDTO>;
	current: ApiResponse<PregnancyDTO>;
	create: ApiResponse<PregnancyDTO>;
	update: ApiResponse<PregnancyDTO>;
	hasActive: ApiResponse<boolean>;
};
