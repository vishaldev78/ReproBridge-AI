export interface DashboardTotals {
  changes: number;
  analyzed: number;
  highPriority: number;
  pendingReviews: number;
  impactedProjects: number;
  actionsPendingApproval: number;
}

export interface DashboardTrendPoint {
  weekStart: string;
  label: string;
  created: number;
}

export interface DashboardStatusCount {
  status: string;
  count: number;
}

export interface DashboardActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  changeId: string | null;
  changeTitle: string | null;
  details: string;
}

export interface DashboardMetrics {
  totals: DashboardTotals;
  trends: DashboardTrendPoint[];
  statusBreakdown: DashboardStatusCount[];
  recentActivity: DashboardActivityEntry[];
  generatedAt: string;
}

export interface DashboardMetricsResponse {
  metrics: DashboardMetrics;
}

export interface ChangeRow {
  id: string;
  title: string;
  supplierName: string;
  componentId: string;
  category: string;
  status: string;
  effectiveDate: string;
  dataSource: string;
}
