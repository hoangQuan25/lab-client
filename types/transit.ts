export type TransitStatus = "NORMAL" | "DELAY" | "SUSPENDED" | "UNKNOWN";

export interface TransitLineStatus {
  code: string;
  name: string;
  nameJa: string;
  operator: string;
  color: string;
  status: TransitStatus;
  statusLabel: string;
  detailJa: string | null;
  detailEn: string | null;
  updatedAt: string | null;
}

export interface TransitOverviewResponse {
  configured: boolean;
  fetchedAt: string;
  lines: TransitLineStatus[];
}
