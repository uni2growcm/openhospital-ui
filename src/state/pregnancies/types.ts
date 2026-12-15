import type {
	PagePregnancyDTO,
	PregnancyDeliveryDTO,
	PregnancyDTO,
	PregnancyStatsDTO,
	PregnancyVisitDTO,
	TypologyDTO,
} from '../../generated';
import type { ApiResponse } from '../types';

export type IPregnancyState = {
	search: ApiResponse<PagePregnancyDTO>;
	stats: ApiResponse<PregnancyStatsDTO>;
	detail: ApiResponse<PregnancyDTO>;
	visits: ApiResponse<PregnancyVisitDTO[]>;
	delivery: ApiResponse<PregnancyDeliveryDTO | null>;
	visitDetail: ApiResponse<PregnancyVisitDTO>;
	createVisit: ApiResponse<PregnancyVisitDTO>;
	updateVisit: ApiResponse<PregnancyVisitDTO>;
	visitTypologies: ApiResponse<TypologyDTO[]>;
	current: ApiResponse<PregnancyDTO>;
	create: ApiResponse<PregnancyDTO>;
	update: ApiResponse<PregnancyDTO>;
	hasActive: ApiResponse<boolean>;
};
