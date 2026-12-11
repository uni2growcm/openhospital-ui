import { createAsyncThunk } from '@reduxjs/toolkit';
import { firstValueFrom } from 'rxjs';
import { wrapper } from '~/libraries/apiUtils/wrapper';
import {
	type CreatePregnancyVisitRequest,
	type GetPregnancyStatsRequest,
	type GetPregnancyVisitByIdRequest,
	PregnanciesApi,
	type PregnancyDeliveryDTO,
	type SearchPregnanciesRequest,
	TypologiesApi,
	type UpdatePregnancyVisitRequest,
} from '../../generated';
import { customConfiguration } from '../../libraries/apiUtils/configuration';

const api = new PregnanciesApi(customConfiguration());
const typologiesApi = new TypologiesApi(customConfiguration());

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

export const getPregnancyById = createAsyncThunk(
	'pregnancies/getPregnancyById',
	async (id: number, thunkApi) =>
		firstValueFrom(wrapper(() => api.getPregnancyById({ id }))).catch((error) =>
			thunkApi.rejectWithValue(error.response),
		),
);

export const getPregnancyVisits = createAsyncThunk(
	'pregnancies/getPregnancyVisits',
	async (id: number, thunkApi) =>
		firstValueFrom(wrapper(() => api.getPregnancyVisits({ id }))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const getPregnancyDelivery = createAsyncThunk<
	PregnancyDeliveryDTO | null,
	number
>('pregnancies/getPregnancyDelivery', async (id: number, thunkApi) =>
	firstValueFrom(wrapper(() => api.getPregnancyDelivery({ id })))
		.then((res) => (res && typeof res === 'object' ? res : null))
		.catch((error) => {
			if (error?.status === 204 || error?.status === 404) {
				return null;
			}
			return thunkApi.rejectWithValue(error.response);
		}),
);

export const getPregnancyVisitById = createAsyncThunk(
	'pregnancies/getPregnancyVisitById',
	async (request: GetPregnancyVisitByIdRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.getPregnancyVisitById(request))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const createPregnancyVisit = createAsyncThunk(
	'pregnancies/createPregnancyVisit',
	async (request: CreatePregnancyVisitRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.createPregnancyVisit(request))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const updatePregnancyVisit = createAsyncThunk(
	'pregnancies/updatePregnancyVisit',
	async (request: UpdatePregnancyVisitRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.updatePregnancyVisit(request))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const getVisitTypologies = createAsyncThunk(
	'pregnancies/getVisitTypologies',
	async (_, thunkApi) =>
		firstValueFrom(
			wrapper(() => typologiesApi.getTypologies({ family: 'VISITTYPE' })),
		).catch((error) => thunkApi.rejectWithValue(error.response)),
);
