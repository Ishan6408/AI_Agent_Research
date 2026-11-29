import type { ReactNode } from 'react';

interface Props {
  title: string;
  children: ReactNode;
}

export default function AnalysisChartCard({ title, children }: Props) {
  return (
    <div className="w-full h-full flex flex-col p-4">
      <h3 className="text-xs font-bold tracking-wider mb-4 text-brand-secondary uppercase text-balance">{title}</h3>
      <div className="flex-1 w-full relative min-h-[300px]">
        {children}
      </div>
    </div>
  );
}
