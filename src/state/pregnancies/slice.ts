import { createSlice } from '@reduxjs/toolkit';
import { ApiResponse } from '../types';
import { initial } from './initial';
import * as thunks from './thunk';

export const pregnancySlice = createSlice({
	name: 'pregnancies',
	initialState: initial,
	reducers: {
		resetPregnancyFormState: (state) => {
			state.create = new ApiResponse({ status: 'IDLE' });
			state.update = new ApiResponse({ status: 'IDLE' });
		},
		resetCurrentPregnancy: (state) => {
			state.current = new ApiResponse({ status: 'IDLE' });
			state.hasActive = new ApiResponse({ status: 'IDLE' });
		},
	},
	extraReducers: (builder) =>
		builder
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
			}),
});

export const { resetPregnancyFormState, resetCurrentPregnancy } =
	pregnancySlice.actions;
