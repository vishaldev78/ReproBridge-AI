import type { FC, ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
}

const EmptyState: FC<EmptyStateProps> = ({ icon, title, description }) => (
  <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
    <div
      aria-hidden="true"
      className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-navy-line bg-navy-panel2 text-slate-500"
    >
      {icon}
    </div>
    <p className="text-sm font-medium text-slate-300">{title}</p>
    <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{description}</p>
  </div>
);

export { EmptyState };
