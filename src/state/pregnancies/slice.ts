import { createSlice } from '@reduxjs/toolkit';
import { ApiResponse } from '../types';
import { initial } from './initial';
import * as thunks from './thunk';

export const pregnancySlice = createSlice({
	name: 'pregnancies',
	initialState: initial,
	reducers: {
		searchPregnanciesReset: (state) => {
			state.search = initial.search;
		},
		getPregnancyStatsReset: (state) => {
			state.stats = initial.stats;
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
			}),
});

export const { searchPregnanciesReset, getPregnancyStatsReset } =
	pregnancySlice.actions;
