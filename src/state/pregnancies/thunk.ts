import { createAsyncThunk } from '@reduxjs/toolkit';
import { firstValueFrom } from 'rxjs';
import { wrapper } from '~/libraries/apiUtils/wrapper';
import {
	type CreatePregnancyDeliveryRequest,
	type CreatePregnancyVisitRequest,
	type DeletePregnancyVisitRequest,
	type GetPregnancyStatsRequest,
	type GetPregnancyVisitByIdRequest,
	PregnanciesApi,
	type PregnancyDeliveryDTO,
	type PregnancyDTO,
	type SearchPregnanciesRequest,
	TypologiesApi,
	type UpdatePregnancyDeliveryRequest,
	type UpdatePregnancyVisitRequest,
} from '../../generated';
import { customConfiguration } from '../../libraries/apiUtils/configuration';

const api = new PregnanciesApi(customConfiguration());
const typologiesApi = new TypologiesApi(customConfiguration());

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

export const getPregnancyById = createAsyncThunk(
	'pregnancies/getPregnancyById',
	async (id: number, thunkApi) =>
		firstValueFrom(wrapper(() => api.getPregnancy({ id }))).catch((error) =>
			thunkApi.rejectWithValue(error.response),
		),
);

export const getPregnancy = createAsyncThunk(
	'pregnancies/getPregnancy',
	async (id: number, thunkApi) =>
		firstValueFrom(wrapper(() => api.getPregnancy({ id }))).catch((error) =>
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

export const deletePregnancy = createAsyncThunk(
	'pregnancies/deletePregnancy',
	async (id: number, thunkApi) =>
		firstValueFrom(wrapper(() => api.deletePregnancy({ id }))).catch((error) =>
			thunkApi.rejectWithValue(error.response),
		),
);

export const deletePregnancyVisit = createAsyncThunk(
	'pregnancies/deletePregnancyVisit',
	async (request: DeletePregnancyVisitRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.deletePregnancyVisit(request))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const createPregnancyDelivery = createAsyncThunk(
	'pregnancies/createPregnancyDelivery',
	async (request: CreatePregnancyDeliveryRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.createPregnancyDelivery(request))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const updatePregnancyDelivery = createAsyncThunk(
	'pregnancies/updatePregnancyDelivery',
	async (request: UpdatePregnancyDeliveryRequest, thunkApi) =>
		firstValueFrom(wrapper(() => api.updatePregnancyDelivery(request))).catch(
			(error) => thunkApi.rejectWithValue(error.response),
		),
);

export const getDeliveryTypologies = createAsyncThunk(
	'pregnancies/getDeliveryTypologies',
	async (_, thunkApi) =>
		firstValueFrom(
			wrapper(() => typologiesApi.getTypologies({ family: 'DELIVERYTYPE' })),
		).catch((error) => thunkApi.rejectWithValue(error.response)),
);
