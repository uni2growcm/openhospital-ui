import { useMemo } from 'react';
import { Navigate } from 'react-router';
import { createBrowserRouter } from 'react-router-dom';
import { PluginBundleLocationEnum } from '~/generated/models/PluginBundle';
import { usePluginsContext } from '~/plugins';
import NotFound from '../components/activities/notFound/NotFound';
import { Private } from '../components/Private';
import { ADMIN_ROUTES } from './admin';
import { usePatientRoutes } from './patients';

export const useAppRouter = () => {
	const { remotes } = usePluginsContext();

	const patientRoutes = usePatientRoutes();

	const router = useMemo(
		() =>
			createBrowserRouter([
				{
					path: '',
					element: <Navigate to="/patients" replace />,
				},
				{
					path: 'login',
					lazy: async () =>
						import('../components/activities/loginActivity/LoginActivity').then(
							(module) => ({
								Component: module.LoginActivity,
							}),
						),
				},
				{
					path: 'forgot',
					lazy: async () =>
						import(
							'../components/activities/forgotActivity/ForgotActivity'
						).then((module) => ({
							Component: module.ForgotActivity,
						})),
				},
				{
					path: '*',
					element: <Private />,
					children: [
						{
							path: 'dashboard',
							lazy: async () =>
								import('../components/accessories/dashboard/Dashboard').then(
									(module) => ({
										Component: module.Dashboard,
									}),
								),
						},
						{
							path: 'visits',
							lazy: async () =>
								import(
									'../components/activities/visitsActivity/VisitsActivity'
								).then((module) => ({
									Component: module.VisitsActivity,
								})),
						},
						{
							path: 'laboratory',
							lazy: async () =>
								import(
									'../components/activities/laboratoryActivity/LaboratoryActivity'
								).then((module) => ({
									Component: module.LaboratoryActivity,
								})),
							children: [
								{
									path: ':id/edit',
									lazy: async () =>
										import(
											'../components/accessories/laboratory/EditLaboratoryContent'
										).then((module) => ({
											Component: module.EditLaboratoryContent,
										})),
								},
							],
						},
						{
							path: 'admin',
							lazy: async () =>
								import('./admin').then((module) => ({
									Component: module.AdminActivity,
								})),
							children: ADMIN_ROUTES,
						},
						{
							path: 'maternity',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/MaternityActivity'
								).then((module) => ({
									Component: module.MaternityActivity,
								})),
						},
						{
							path: 'maternity/pregnancies',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/pregnanciesActivity/PregnanciesActivity'
								).then((module) => ({
									Component: module.PregnanciesActivity,
								})),
						},
						{
							path: 'maternity/pregnancies/new',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/pregnancyFormActivity/PregnancyFormActivity'
								).then((module) => ({
									Component: module.PregnancyFormActivity,
								})),
						},
						{
							path: 'maternity/pregnancies/:id/edit',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/pregnancyFormActivity/PregnancyFormActivity'
								).then((module) => ({
									Component: module.PregnancyFormActivity,
								})),
						},
						{
							path: 'maternity/pregnancies/:id',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/pregnancyDetailsActivity/PregnancyDetailsActivity'
								).then((module) => ({
									Component: module.PregnancyDetailsActivity,
								})),
						},
						{
							path: 'maternity/pregnancies/:id/visits/new',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/pregnancyVisitFormActivity/PregnancyVisitFormActivity'
								).then((module) => ({
									Component: module.PregnancyVisitFormActivity,
								})),
						},
						{
							path: 'maternity/pregnancies/:id/visits/:visitId/edit',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/pregnancyVisitFormActivity/PregnancyVisitFormActivity'
								).then((module) => ({
									Component: module.PregnancyVisitFormActivity,
								})),
						},
						{
							path: 'maternity/pregnancies/:id/delivery/new',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/pregnancyDeliveryFormActivity/PregnancyDeliveryFormActivity'
								).then((module) => ({
									Component: module.PregnancyDeliveryFormActivity,
								})),
						},
						{
							path: 'maternity/pregnancies/:id/delivery/edit',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/pregnancyDeliveryFormActivity/PregnancyDeliveryFormActivity'
								).then((module) => ({
									Component: module.PregnancyDeliveryFormActivity,
								})),
						},
						{
							path: 'maternity/hiv-infants/:id/visits',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/hivInfantsActivity/HivInfantVisitsActivity'
								).then((module) => ({
									Component: module.HivInfantVisitsActivity,
								})),
						},
						{
							path: 'maternity/hiv-infants',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/hivInfantsActivity/HivInfantsActivity'
								).then((module) => ({
									Component: module.HivInfantsActivity,
								})),
						},
						{
							path: 'maternity/family-planning/:id/visits',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/familyPlanningActivity/FamilyPlanningVisitsActivity'
								).then((module) => ({
									Component: module.FamilyPlanningVisitsActivity,
								})),
						},
						{
							path: 'maternity/family-planning',
							lazy: async () =>
								import(
									'../components/activities/maternityActivity/familyPlanningActivity/FamilyPlanningActivity'
								).then((module) => ({
									Component: module.FamilyPlanningActivity,
								})),
						},
						...patientRoutes,
						...remotes
							.filter(
								(remote) => remote.location === PluginBundleLocationEnum.Main,
							)
							.map((remote) => ({
								path: `${remote.name}/*`,
								lazy: async () =>
									import('../plugins/components').then(
										({ RenderPluginApp }) => ({
											Component: () => (
												<RenderPluginApp
													plugin={{
														entry: 'app',
														location: PluginBundleLocationEnum.Main,
														remote: remote.name,
														styles: remote.styles,
													}}
												/>
											),
										}),
									),
							})),

						{ path: '*', element: <NotFound /> },
					],
				},
			]),
		[remotes.filter, patientRoutes],
	);

	return router;
};
