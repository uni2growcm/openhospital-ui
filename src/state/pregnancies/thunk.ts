import { createAsyncThunk } from '@reduxjs/toolkit';
import { firstValueFrom } from 'rxjs';
import { wrapper } from '~/libraries/apiUtils/wrapper';
import {
	type GetPregnancyStatsRequest,
	PregnanciesApi,
	type SearchPregnanciesRequest,
} from '../../generated';
import { customConfiguration } from '../../libraries/apiUtils/configuration';

const api = new PregnanciesApi(customConfiguration());

export const searchPregnancies = createAsyncThunk(
	'pregnancies/searchPregnancies',
	async (request: SearchPregnanciesRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.searchPregnancies(request))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const getPregnancyStats = createAsyncThunk(
	'pregnancies/getPregnancyStats',
	async (request: GetPregnancyStatsRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.getPregnancyStats(request))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);
