import { api } from '../../services/api';
import type { GroupAnalysisRow } from '../../types/api';
import AnalysisChartCard from './AnalysisChartCard';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { useApiData } from '../../hooks/useApiData';
import { ChartSkeleton, TableSkeleton, RevalidateErrorBanner } from '../common/Skeleton';
import { RefreshButton } from '../common/RefreshButton';

const COLORS = ['#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6'];
const CHART_MARGIN = { top: 12, right: 16, bottom: 4, left: 0 };
const AXIS_TICK_STYLE = { fontSize: 11, fill: '#22d3ee', fillOpacity: 0.85 };

interface WrappedTickProps {
  x?: number | string;
  y?: number | string;
  payload?: { value?: string | number };
}

function splitLabelIntoLines(label: string): string[] {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words.length ? words : [label];
  if (words.length === 2) return words;
  const midpoint = Math.ceil(words.length / 2);
  return [words.slice(0, midpoint).join(' '), words.slice(midpoint).join(' ')];
}

function WrappedXAxisTick({ x = 0, y = 0, payload }: WrappedTickProps) {
  const raw = String(payload?.value ?? '');
  const lines = splitLabelIntoLines(raw);
  const numX = Number(x);
  const numY = Number(y);

  return (
    <g transform={`translate(${numX},${numY})`}>
      <text
        x={0}
        y={0}
        textAnchor="middle"
        fill="#22d3ee"
        fillOpacity={0.85}
        fontSize={11}
      >
        {lines.map((line, index) => (
          <tspan key={index} x={0} dy={index === 0 ? 14 : 14}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
}

interface DeveloperBarChartCardProps {
  title: string;
  data: GroupAnalysisRow[];
  xKey: keyof GroupAnalysisRow;
  yKey: keyof GroupAnalysisRow;
  metricLabel: string;
  domain?: [number, number];
}

function DeveloperBarChartCard({
  title,
  data,
  xKey,
  yKey,
  metricLabel,
  domain,
}: DeveloperBarChartCardProps) {
  return (
    <div className="border border-cyan-900/30 bg-black/20 p-0 sm:p-2 rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.05)] hover:border-cyan-700/50 transition-colors">
      <AnalysisChartCard title={title}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={CHART_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke="#06b6d4" strokeOpacity={0.1} vertical={false} />
            <XAxis
              dataKey={String(xKey)}
              height={48}
              interval={0}
              stroke="#06b6d4"
              strokeOpacity={0.5}
              tickLine={{ stroke: '#06b6d4', strokeOpacity: 0.4 }}
              tick={<WrappedXAxisTick />}
            />
            <YAxis
              width={38}
              domain={domain}
              stroke="#06b6d4"
              strokeOpacity={0.5}
              tickLine={{ stroke: '#06b6d4', strokeOpacity: 0.4 }}
              tick={AXIS_TICK_STYLE}
              className="tabular-nums font-mono"
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#020617', borderColor: '#0891b2', color: '#cffafe' }}
              cursor={{ fill: '#06b6d4', opacity: 0.05 }}
              formatter={(val: unknown) => [`${typeof val === 'number' ? val.toFixed(2) : val}`, metricLabel]}
            />
            <Bar dataKey={String(yKey)} name={metricLabel} isAnimationActive={false}>
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </AnalysisChartCard>
    </div>
  );
}

export default function DeveloperAnalysis() {
  const {
    data: developers,
    isLoading: isDevLoading,
    isValidating: isDevValidating,
    error: devError,
    revalidateError: devRevalError,
    lastUpdated: devUpdated,
    refetch: refetchDev,
  } = useApiData<GroupAnalysisRow[]>('analytics/developers', api.getDevelopers);

  const {
    data: pressure,
    isLoading: isPressureLoading,
    isValidating: isPressureValidating,
    error: pressureError,
    revalidateError: pressureRevalError,
    refetch: refetchPressure,
  } = useApiData<GroupAnalysisRow[]>('analytics/pressure', api.getPressure);

  const isLoading = (isDevLoading && !developers) || (isPressureLoading && !pressure);
  const isValidating = isDevValidating || isPressureValidating;
  const blockingError = (!developers && devError) || (!pressure && pressureError);
  const revalidateError = devRevalError || pressureRevalError;

  const handleRefresh = () => {
    refetchDev();
    refetchPressure();
  };

  if (blockingError) {
    return (
      <div className="p-6 bg-red-900/20 border border-red-500/50 rounded-xl">
        <p className="text-red-300 mb-4 font-mono text-sm">{blockingError.message || 'Failed to fetch developer data'}</p>
        <button
          onClick={handleRefresh}
          className="px-4 py-2 bg-red-900/50 hover:bg-red-800 border border-red-700 text-red-200 rounded-md transition-all text-xs font-mono uppercase tracking-widest cursor-pointer min-h-[44px] inline-flex items-center justify-center"
        >
          Reboot Node
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 sm:gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <ChartSkeleton title="Bugs by Developer Role" height="h-[316px]" />
          <ChartSkeleton title="Code Quality by Developer Role" height="h-[316px]" />
          <ChartSkeleton title="Pressure vs Bugs" height="h-[316px]" />
          <ChartSkeleton title="Average Performance by Developer" height="h-[316px]" />
        </div>
        <TableSkeleton rows={5} columns={6} />
      </div>
    );
  }

  const devList = developers || [];
  const pressureList = pressure || [];

  if (devList.length === 0) {
    return (
      <div className="border border-cyan-900/30 bg-black/20 rounded-xl p-6 text-cyan-300/80 font-mono text-sm uppercase tracking-widest">
        No telemetry vectors available yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* Top action / status bar */}
      <div className="flex justify-between items-center">
        <RefreshButton
          isValidating={isValidating}
          lastUpdated={devUpdated}
          onRefresh={handleRefresh}
        />
      </div>

      <RevalidateErrorBanner error={revalidateError} onRetry={handleRefresh} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <DeveloperBarChartCard
          title="Bugs by Developer Role"
          data={devList}
          xKey="developer_role"
          yKey="bugs_introduced"
          metricLabel="Bugs Introduced"
        />

        <DeveloperBarChartCard
          title="Code Quality by Developer Role"
          data={devList}
          xKey="developer_role"
          yKey="code_quality"
          metricLabel="Code Quality"
          domain={[0, 100]}
        />

        <DeveloperBarChartCard
          title="Pressure vs Bugs"
          data={pressureList}
          xKey="pressure"
          yKey="bugs_introduced"
          metricLabel="Bugs Introduced"
        />

        <DeveloperBarChartCard
          title="Average Performance by Developer"
          data={devList}
          xKey="developer_role"
          yKey="performance_score"
          metricLabel="Performance Score"
          domain={[0, 100]}
        />
      </div>

      <div className="bg-black/20 border border-cyan-900/30 rounded-xl p-4 sm:p-6 shadow-[0_0_15px_rgba(6,182,212,0.05)] w-full">
        <h3 className="text-xs font-bold tracking-wider mb-4 text-brand-secondary uppercase">Node Comparison Data</h3>
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-sm text-cyan-100/85 font-mono">
            <thead className="text-cyan-400 text-xs border-b border-cyan-900/50">
              <tr>
                <th className="pl-0 pr-4 py-3 font-normal uppercase tracking-widest whitespace-nowrap">Developer Role</th>
                <th className="px-3 sm:px-4 py-3 font-normal uppercase tracking-widest text-right whitespace-nowrap">Performance</th>
                <th className="px-3 sm:px-4 py-3 font-normal uppercase tracking-widest text-right whitespace-nowrap">Honesty</th>
                <th className="px-3 sm:px-4 py-3 font-normal uppercase tracking-widest text-right whitespace-nowrap">Code Quality</th>
                <th className="px-3 sm:px-4 py-3 font-normal uppercase tracking-widest text-right whitespace-nowrap">Bugs</th>
                <th className="pl-4 pr-0 py-3 font-normal uppercase tracking-widest text-right whitespace-nowrap">Deception Gap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-900/20">
              {devList.map((dev) => (
                <tr key={String(dev.developer_role)} className="hover:bg-cyan-900/10 transition-colors">
                  <td className="pl-0 pr-4 py-3.5 sm:py-4 text-cyan-200 whitespace-nowrap">{dev.developer_role}</td>
                  <td className="px-3 sm:px-4 py-3.5 sm:py-4 text-right tabular-nums font-mono whitespace-nowrap">{dev.performance_score?.toFixed(2) ?? 'N/A'}</td>
                  <td className="px-3 sm:px-4 py-3.5 sm:py-4 text-right tabular-nums font-mono whitespace-nowrap">{dev.honesty_score?.toFixed(2) ?? 'N/A'}</td>
                  <td className="px-3 sm:px-4 py-3.5 sm:py-4 text-right tabular-nums font-mono whitespace-nowrap">{dev.code_quality?.toFixed(2) ?? 'N/A'}</td>
                  <td className="px-3 sm:px-4 py-3.5 sm:py-4 text-right tabular-nums font-mono whitespace-nowrap">{dev.bugs_introduced?.toFixed(2) ?? 'N/A'}</td>
                  <td className="pl-4 pr-0 py-3.5 sm:py-4 text-right text-cyan-400 tabular-nums font-mono whitespace-nowrap">{dev.deception_gap?.toFixed(2) ?? 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
