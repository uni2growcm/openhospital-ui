import { createSlice } from '@reduxjs/toolkit';
import { ApiResponse } from '../types';
import { initial } from './initial';
import * as thunks from './thunk';

export const pregnancySlice = createSlice({
	name: 'pregnancies',
	initialState: initial,
	reducers: {
		resetSearchPregnancies: (state) => {
			state.search = new ApiResponse({ status: 'IDLE' });
		},
		searchPregnanciesReset: (state) => {
			state.search = initial.search;
		},
		getPregnancyStatsReset: (state) => {
			state.stats = initial.stats;
		},
		resetPregnancyFormState: (state) => {
			state.create = new ApiResponse({ status: 'IDLE' });
			state.update = new ApiResponse({ status: 'IDLE' });
		},
		resetCurrentPregnancy: (state) => {
			state.current = new ApiResponse({ status: 'IDLE' });
			state.hasActive = new ApiResponse({ status: 'IDLE' });
		},
		getPregnancyByIdReset: (state) => {
			state.detail = initial.detail;
		},
		getPregnancyVisitsReset: (state) => {
			state.visits = initial.visits;
		},
		getPregnancyDeliveryReset: (state) => {
			state.delivery = initial.delivery;
		},
		getPregnancyVisitByIdReset: (state) => {
			state.visitDetail = initial.visitDetail;
		},
		createPregnancyVisitReset: (state) => {
			state.createVisit = initial.createVisit;
		},
		updatePregnancyVisitReset: (state) => {
			state.updateVisit = initial.updateVisit;
		},
		deletePregnancyVisitReset: (state) => {
			state.deleteVisit = initial.deleteVisit;
		},
		deletePregnancyReset: (state) => {
			state.delete = initial.delete;
		},
		createPregnancyDeliveryReset: (state) => {
			state.createDelivery = initial.createDelivery;
		},
		updatePregnancyDeliveryReset: (state) => {
			state.updateDelivery = initial.updateDelivery;
		},
	},
	extraReducers: (builder) =>
		builder
			.addCase(thunks.searchPregnancies.pending, (state) => {
				state.search = ApiResponse.loading();
			})
			.addCase(thunks.searchPregnancies.fulfilled, (state, action) => {
				state.search = ApiResponse.value(action.payload);
			})
			.addCase(thunks.searchPregnancies.rejected, (state, action) => {
				state.search = ApiResponse.error(action.payload);
			})
			.addCase(thunks.getPregnancyStats.pending, (state) => {
				state.stats = ApiResponse.loading();
			})
			.addCase(thunks.getPregnancyStats.fulfilled, (state, action) => {
				state.stats = ApiResponse.value(action.payload);
			})
			.addCase(thunks.getPregnancyStats.rejected, (state, action) => {
				state.stats = ApiResponse.error(action.payload);
			})
			.addCase(thunks.getPregnancyById.pending, (state) => {
				state.detail = ApiResponse.loading();
			})
			.addCase(thunks.getPregnancyById.fulfilled, (state, action) => {
				state.detail = ApiResponse.value(action.payload);
			})
			.addCase(thunks.getPregnancyById.rejected, (state, action) => {
				state.detail = ApiResponse.error(action.payload);
			})
			.addCase(thunks.getPregnancyVisits.pending, (state) => {
				state.visits = ApiResponse.loading();
			})
			.addCase(thunks.getPregnancyVisits.fulfilled, (state, action) => {
				state.visits = ApiResponse.value(action.payload);
			})
			.addCase(thunks.getPregnancyVisits.rejected, (state, action) => {
				state.visits = ApiResponse.error(action.payload);
			})
			.addCase(thunks.getPregnancyDelivery.pending, (state) => {
				state.delivery = ApiResponse.loading();
			})
			.addCase(thunks.getPregnancyDelivery.fulfilled, (state, action) => {
				state.delivery = ApiResponse.value(action.payload);
			})
			.addCase(thunks.getPregnancyDelivery.rejected, (state, action) => {
				state.delivery = ApiResponse.error(action.payload);
			})
			.addCase(thunks.getPregnancyVisitById.pending, (state) => {
				state.visitDetail = ApiResponse.loading();
			})
			.addCase(thunks.getPregnancyVisitById.fulfilled, (state, action) => {
				state.visitDetail = ApiResponse.value(action.payload);
			})
			.addCase(thunks.getPregnancyVisitById.rejected, (state, action) => {
				state.visitDetail = ApiResponse.error(action.payload);
			})
			.addCase(thunks.createPregnancyVisit.pending, (state) => {
				state.createVisit = ApiResponse.loading();
			})
			.addCase(thunks.createPregnancyVisit.fulfilled, (state, action) => {
				state.createVisit = ApiResponse.value(action.payload);
			})
			.addCase(thunks.createPregnancyVisit.rejected, (state, action) => {
				state.createVisit = ApiResponse.error(action.payload);
			})
			.addCase(thunks.updatePregnancyVisit.pending, (state) => {
				state.updateVisit = ApiResponse.loading();
			})
			.addCase(thunks.updatePregnancyVisit.fulfilled, (state, action) => {
				state.updateVisit = ApiResponse.value(action.payload);
			})
			.addCase(thunks.updatePregnancyVisit.rejected, (state, action) => {
				state.updateVisit = ApiResponse.error(action.payload);
			})
			.addCase(thunks.getVisitTypologies.pending, (state) => {
				state.visitTypologies = ApiResponse.loading();
			})
			.addCase(thunks.getVisitTypologies.fulfilled, (state, action) => {
				state.visitTypologies = ApiResponse.value(action.payload);
			})
			.addCase(thunks.getVisitTypologies.rejected, (state, action) => {
				state.visitTypologies = ApiResponse.error(action.payload);
			})
			.addCase(thunks.getPregnancy.pending, (state) => {
				state.current = ApiResponse.loading();
			})
			.addCase(thunks.getPregnancy.fulfilled, (state, action) => {
				state.current = ApiResponse.value(action.payload);
			})
			.addCase(thunks.getPregnancy.rejected, (state, action) => {
				state.current = ApiResponse.error(action.payload);
			})
			.addCase(thunks.checkActivePregnancy.pending, (state) => {
				state.hasActive = ApiResponse.loading();
			})
			.addCase(thunks.checkActivePregnancy.fulfilled, (state, action) => {
				state.hasActive = ApiResponse.value(action.payload);
			})
			.addCase(thunks.checkActivePregnancy.rejected, (state, action) => {
				state.hasActive = ApiResponse.error(action.payload);
			})
			.addCase(thunks.createPregnancy.pending, (state) => {
				state.create = ApiResponse.loading();
			})
			.addCase(thunks.createPregnancy.fulfilled, (state, action) => {
				state.create = ApiResponse.value(action.payload);
			})
			.addCase(thunks.createPregnancy.rejected, (state, action) => {
				state.create = ApiResponse.error(action.payload);
			})
			.addCase(thunks.updatePregnancy.pending, (state) => {
				state.update = ApiResponse.loading();
			})
			.addCase(thunks.updatePregnancy.fulfilled, (state, action) => {
				state.update = ApiResponse.value(action.payload);
			})
			.addCase(thunks.updatePregnancy.rejected, (state, action) => {
				state.update = ApiResponse.error(action.payload);
			})
			.addCase(thunks.deletePregnancy.pending, (state) => {
				state.delete = ApiResponse.loading();
			})
			.addCase(thunks.deletePregnancy.fulfilled, (state, action) => {
				state.delete = ApiResponse.value(action.payload);
			})
			.addCase(thunks.deletePregnancy.rejected, (state, action) => {
				state.delete = ApiResponse.error(action.payload);
			})
			.addCase(thunks.deletePregnancyVisit.pending, (state) => {
				state.deleteVisit = ApiResponse.loading();
			})
			.addCase(thunks.deletePregnancyVisit.fulfilled, (state, action) => {
				state.deleteVisit = ApiResponse.value(action.payload);
			})
			.addCase(thunks.deletePregnancyVisit.rejected, (state, action) => {
				state.deleteVisit = ApiResponse.error(action.payload);
			})
			.addCase(thunks.createPregnancyDelivery.pending, (state) => {
				state.createDelivery = ApiResponse.loading();
			})
			.addCase(thunks.createPregnancyDelivery.fulfilled, (state, action) => {
				state.createDelivery = ApiResponse.value(action.payload);
			})
			.addCase(thunks.createPregnancyDelivery.rejected, (state, action) => {
				state.createDelivery = ApiResponse.error(action.payload);
			})
			.addCase(thunks.updatePregnancyDelivery.pending, (state) => {
				state.updateDelivery = ApiResponse.loading();
			})
			.addCase(thunks.updatePregnancyDelivery.fulfilled, (state, action) => {
				state.updateDelivery = ApiResponse.value(action.payload);
			})
			.addCase(thunks.updatePregnancyDelivery.rejected, (state, action) => {
				state.updateDelivery = ApiResponse.error(action.payload);
			})
			.addCase(thunks.getDeliveryTypologies.pending, (state) => {
				state.deliveryTypologies = ApiResponse.loading();
			})
			.addCase(thunks.getDeliveryTypologies.fulfilled, (state, action) => {
				state.deliveryTypologies = ApiResponse.value(action.payload);
			})
			.addCase(thunks.getDeliveryTypologies.rejected, (state, action) => {
				state.deliveryTypologies = ApiResponse.error(action.payload);
			}),
});

export const {
	searchPregnanciesReset,
	getPregnancyStatsReset,
	getPregnancyByIdReset,
	getPregnancyVisitsReset,
	getPregnancyDeliveryReset,
	getPregnancyVisitByIdReset,
	createPregnancyVisitReset,
	updatePregnancyVisitReset,
	deletePregnancyVisitReset,
	deletePregnancyReset,
	createPregnancyDeliveryReset,
	updatePregnancyDeliveryReset,
	resetSearchPregnancies,
	resetPregnancyFormState,
	resetCurrentPregnancy,
} = pregnancySlice.actions;
