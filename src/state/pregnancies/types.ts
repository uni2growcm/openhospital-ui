import type {
	PagePregnancyDTO,
	PregnancyStatsDTO,
} from '../../generated';
import type { ApiResponse } from '../types';

export type IPregnancyState = {
	search: ApiResponse<PagePregnancyDTO>;
	stats: ApiResponse<PregnancyStatsDTO>;
};
