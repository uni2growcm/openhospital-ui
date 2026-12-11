import {
	CategoryScale,
	type ChartData,
	Chart as ChartJS,
	type ChartOptions,
	LineElement,
	LinearScale,
	type Plugin,
	PointElement,
	Tooltip,
} from 'chart.js';
import type { FC } from 'react';
import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import { useTranslation } from 'react-i18next';
import {
	DIASTOLIC_BP_LIMIT,
	SYSTOLIC_BP_LIMIT,
} from '../pregnancyDetailsUtils';
import type { BloodPressurePoint } from '../types';

ChartJS.register(
	CategoryScale,
	LinearScale,
	PointElement,
	LineElement,
	Tooltip,
);

interface IBloodPressureChartProps {
	points: BloodPressurePoint[];
}

export const BloodPressureChart: FC<IBloodPressureChartProps> = ({
	points,
}) => {
	const { t } = useTranslation();

	const thresholdPlugin = useMemo<Plugin<'line'>>(
		() => ({
			id: 'bpThresholdsAndLabels',
			afterDatasetsDraw(chart) {
				const { ctx, chartArea, scales } = chart;
				const yScale = scales.y;
				if (!yScale || !chartArea) return;

				ctx.save();
				ctx.setLineDash([4, 4]);
				ctx.strokeStyle = '#dc2626';
				ctx.lineWidth = 1.25;

				[SYSTOLIC_BP_LIMIT, DIASTOLIC_BP_LIMIT].forEach((limit) => {
					const y = yScale.getPixelForValue(limit);
					if (y >= chartArea.top && y <= chartArea.bottom) {
						ctx.beginPath();
						ctx.moveTo(chartArea.left, y);
						ctx.lineTo(chartArea.right, y);
						ctx.stroke();
					}
				});

				ctx.setLineDash([]);
				const systolicMeta = chart.getDatasetMeta(0);
				if (systolicMeta?.data) {
					points.forEach((pt, idx) => {
						if (pt.isHigh && systolicMeta.data[idx]) {
							const { x, y } = systolicMeta.data[idx].getProps(
								['x', 'y'],
								true,
							);
							ctx.fillStyle = '#dc2626';
							ctx.font = '600 11px sans-serif';
							ctx.textAlign = 'center';
							ctx.fillText(`${pt.systolic}/${pt.diastolic}`, x, y - 10);
						}
					});
				}
				ctx.restore();
			},
		}),
		[points],
	);

	const data = useMemo<ChartData<'line'>>(
		() => ({
			labels: points.map((p) => p.label),
			datasets: [
				{
					label: t('maternity.details.charts.systolic'),
					data: points.map((p) => p.systolic),
					borderColor: '#0f172a',
					backgroundColor: '#0f172a',
					borderWidth: 2,
					tension: 0.15,
					pointRadius: 4,
					pointHoverRadius: 6,
					pointBackgroundColor: points.map((p) =>
						p.isHigh ? '#dc2626' : '#0f172a',
					),
					pointBorderColor: points.map((p) =>
						p.isHigh ? '#dc2626' : '#0f172a',
					),
				},
				{
					label: t('maternity.details.charts.diastolic'),
					data: points.map((p) => p.diastolic),
					borderColor: '#d99b26',
					backgroundColor: '#d99b26',
					borderWidth: 2,
					tension: 0.15,
					pointRadius: 4,
					pointHoverRadius: 6,
					pointBackgroundColor: points.map((p) =>
						p.isHigh ? '#dc2626' : '#d99b26',
					),
					pointBorderColor: points.map((p) =>
						p.isHigh ? '#dc2626' : '#d99b26',
					),
				},
			],
		}),
		[points, t],
	);

	const options = useMemo<ChartOptions<'line'>>(
		() => ({
			responsive: true,
			maintainAspectRatio: false,
			layout: {
				padding: { top: 20, right: 16, bottom: 0, left: 0 },
			},
			plugins: {
				legend: { display: false },
				tooltip: {
					mode: 'index',
					intersect: false,
				},
			},
			scales: {
				x: {
					grid: { display: false },
					border: { color: '#e5e7eb' },
					ticks: { color: '#64748b', font: { size: 11 } },
				},
				y: {
					min: 50,
					max: Math.max(
						160,
						...points.map((p) => p.systolic + 15),
					),
					grid: { color: '#f1f5f9' },
					border: { display: false },
					afterBuildTicks(axis) {
						axis.ticks = [{ value: 90 }, { value: 140 }];
					},
					ticks: {
						color: '#64748b',
						font: { size: 11 },
					},
				},
			},
		}),
		[points],
	);

	return (
		<section
			className="pregnancy-details__card pregnancy-details__chart-card"
			data-cy="pregnancy-details-bp-chart"
		>
			<h2 className="pregnancy-details__card-title">
				{t('maternity.details.charts.blood_pressure')}
			</h2>
			<div className="pregnancy-details__chart-legend">
				<span className="pregnancy-details__legend-item">
					<span className="pregnancy-details__legend-dot pregnancy-details__legend-dot--navy" />
					{t('maternity.details.charts.systolic')}
				</span>
				<span className="pregnancy-details__legend-item">
					<span className="pregnancy-details__legend-dot pregnancy-details__legend-dot--amber" />
					{t('maternity.details.charts.diastolic')}
				</span>
				<span className="pregnancy-details__legend-item">
					<span className="pregnancy-details__legend-dash" />
					{t('maternity.details.charts.bp_limit')}
				</span>
			</div>

			{points.length === 0 ? (
				<div className="pregnancy-details__chart-empty">
					{t('maternity.details.charts.no_data')}
				</div>
			) : (
				<div className="pregnancy-details__chart-canvas">
					<Line data={data} options={options} plugins={[thresholdPlugin]} />
				</div>
			)}
		</section>
	);
};

export default BloodPressureChart;
