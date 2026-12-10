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

export interface LineBadge {
  code: string;
  name: string;
  nameJa: string;
  operator: string;
  color: string;
}

export interface LineStation {
  stationId: string;
  hubId: string;
  code: string;
  name: string;
  nameJa: string;
  connectingLines: LineBadge[];
}

export interface TransitLineDetail {
  code: string;
  name: string;
  nameJa: string;
  operator: string;
  color: string;
  stations: LineStation[];
}

export interface StationLineRef {
  code: string;
  name: string;
  nameJa: string;
  operator: string;
  color: string;
  stationId: string;
  stationCode: string;
}

export interface StationHub {
  hubId: string;
  name: string;
  nameJa: string;
  codes: string[];
  lines: StationLineRef[];
}

export interface TransitMetadataResponse {
  configured: boolean;
  lines: TransitLineDetail[];
  stations: StationHub[];
}

export interface RouteStationNode {
  hubId: string;
  name: string;
  nameJa: string;
  code: string;
}

export interface RouteSegment {
  lineCode: string;
  lineName: string;
  lineNameJa: string;
  operator: string;
  color: string;
  lineStatus: TransitStatus;
  lineStatusLabel: string;
  directionLabel: string;
  fromStation: RouteStationNode;
  toStation: RouteStationNode;
  stopCount: number;
  durationMinutes: number;
  intermediateStations: RouteStationNode[];
}

export interface RouteOption {
  label: string;
  totalMinutes: number;
  transferCount: number;
  fareIc: number | null;
  fareTicket: number | null;
  transferDiscountApplied: boolean;
  fareNote: string | null;
  hasDelayedLine: boolean;
  segments: RouteSegment[];
}

export interface TransitRouteResponse {
  configured: boolean;
  from: RouteStationNode | null;
  to: RouteStationNode | null;
  routes: RouteOption[];
}

export interface UpcomingTrain {
  departureTime: string;
  trainType: string;
  trainTypeJa: string;
  destination: string;
  destinationJa: string;
  platform: string | null;
}

export interface TimetableGroup {
  lineCode: string;
  lineName: string;
  lineNameJa: string;
  operator: string;
  color: string;
  directionLabel: string;
  upcomingTrains: UpcomingTrain[];
}

export interface StationTimetableResponse {
  configured: boolean;
  station: StationHub | null;
  calendarType: string;
  calendarLabel: string;
  tokyoTime: string;
  groups: TimetableGroup[];
}
