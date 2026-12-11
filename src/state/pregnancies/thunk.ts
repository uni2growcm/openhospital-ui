import { createAsyncThunk } from '@reduxjs/toolkit';
import { firstValueFrom } from 'rxjs';
import { wrapper } from '~/libraries/apiUtils/wrapper';
import {
	type GetPregnancyStatsRequest,
	PregnanciesApi,
	type PregnancyDTO,
	type SearchPregnanciesRequest,
} from '../../generated';
import { customConfiguration } from '../../libraries/apiUtils/configuration';

const api = new PregnanciesApi(customConfiguration());

export const searchPregnancies = createAsyncThunk(
	'pregnancies/searchPregnancies',
	async (params: SearchPregnanciesRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.searchPregnancies(params))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const getPregnancyStats = createAsyncThunk(
	'pregnancies/getPregnancyStats',
	async (params: GetPregnancyStatsRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.getPregnancyStats(params))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const getPregnancy = createAsyncThunk(
	'pregnancies/getPregnancy',
	async (id: number, thunkApi) =>
		firstValueFrom(wrapper(() => api.getPregnancy({ id }))).catch((error) =>
			thunkApi.rejectWithValue(error.response),
		),
);

export const checkActivePregnancy = createAsyncThunk(
	'pregnancies/checkActivePregnancy',
	async (patientCode: number, thunkApi) =>
		firstValueFrom(
			wrapper(() => api.hasActivePregnancy({ patientCode })),
		).catch((error) => thunkApi.rejectWithValue(error.response)),
);

export const createPregnancy = createAsyncThunk(
	'pregnancies/createPregnancy',
	async (pregnancyDTO: PregnancyDTO, thunkApi) =>
		firstValueFrom(wrapper(() => api.newPregnancy({ pregnancyDTO }))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const updatePregnancy = createAsyncThunk(
	'pregnancies/updatePregnancy',
	async (payload: { id: number; pregnancyDTO: PregnancyDTO }, thunkApi) =>
		firstValueFrom(
			wrapper(() =>
				api.updatePregnancy({
					id: payload.id,
					pregnancyDTO: payload.pregnancyDTO,
				}),
			),
		).catch((error) => thunkApi.rejectWithValue(error.response)),
);
