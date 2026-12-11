import {
	CategoryScale,
	type ChartData,
	Chart as ChartJS,
	type ChartOptions,
	Filler,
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
import type { FundalHeightPoint } from '../types';

ChartJS.register(
	CategoryScale,
	LinearScale,
	PointElement,
	LineElement,
	Filler,
	Tooltip,
);

interface IFundalHeightChartProps {
	points: FundalHeightPoint[];
}

export const FundalHeightChart: FC<IFundalHeightChartProps> = ({ points }) => {
	const { t } = useTranslation();

	const labelPlugin = useMemo<Plugin<'line'>>(
		() => ({
			id: 'fundalHeightLastLabel',
			afterDatasetsDraw(chart) {
				const measuredMeta = chart.getDatasetMeta(2);
				if (!measuredMeta?.data) return;

				let lastIdx = -1;
				for (let i = points.length - 1; i >= 0; i--) {
					if (points[i].measured !== null) {
						lastIdx = i;
						break;
					}
				}
				if (lastIdx === -1 || !measuredMeta.data[lastIdx]) return;

				const { ctx } = chart;
				const { x, y } = measuredMeta.data[lastIdx].getProps(['x', 'y'], true);
				ctx.save();
				ctx.fillStyle = '#0f172a';
				ctx.font = '600 11px sans-serif';
				ctx.textAlign = 'center';
				ctx.fillText(`${points[lastIdx].measured} cm`, x, y - 10);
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
					label: t('maternity.details.charts.expected_min'),
					data: points.map((p) => p.expectedMin),
					borderColor: 'transparent',
					backgroundColor: 'transparent',
					pointRadius: 0,
					pointHoverRadius: 0,
					fill: false,
				},
				{
					label: t('maternity.details.charts.expected_range'),
					data: points.map((p) => p.expectedMax),
					borderColor: 'transparent',
					backgroundColor: 'rgba(59, 130, 246, 0.14)',
					pointRadius: 0,
					pointHoverRadius: 0,
					fill: '-1',
				},
				{
					label: t('maternity.details.charts.measured_cm'),
					data: points.map((p) => p.measured),
					borderColor: '#0f172a',
					backgroundColor: '#0f172a',
					borderWidth: 2,
					tension: 0.15,
					pointRadius: 4,
					pointHoverRadius: 6,
					spanGaps: false,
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
					filter: (item) => item.datasetIndex === 2,
				},
			},
			scales: {
				x: {
					grid: { display: false },
					border: { color: '#e5e7eb' },
					ticks: { color: '#64748b', font: { size: 11 } },
				},
				y: {
					min: 0,
					max: Math.max(
						44,
						...points.map((p) => Math.max(p.measured ?? 0, p.expectedMax) + 4),
					),
					grid: { color: '#f1f5f9' },
					border: { display: false },
					ticks: { display: false },
				},
			},
		}),
		[points],
	);

	return (
		<section
			className="pregnancy-details__card pregnancy-details__chart-card"
			data-cy="pregnancy-details-fh-chart"
		>
			<h2 className="pregnancy-details__card-title">
				{t('maternity.details.charts.fundal_height')}
			</h2>
			<div className="pregnancy-details__chart-legend">
				<span className="pregnancy-details__legend-item">
					<span className="pregnancy-details__legend-dot pregnancy-details__legend-dot--navy" />
					{t('maternity.details.charts.measured_cm')}
				</span>
				<span className="pregnancy-details__legend-item">
					<span className="pregnancy-details__legend-band" />
					{t('maternity.details.charts.expected_range')}
				</span>
			</div>

			{points.length === 0 ? (
				<div className="pregnancy-details__chart-empty">
					{t('maternity.details.charts.no_data')}
				</div>
			) : (
				<div className="pregnancy-details__chart-canvas">
					<Line data={data} options={options} plugins={[labelPlugin]} />
				</div>
			)}
		</section>
	);
};

export default FundalHeightChart;
