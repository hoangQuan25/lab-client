export interface CurrencyRateResponse {
  base: string;
  target: string;
  rate: number;
  fetchedAt: string;
  providerUpdatedAt: string | null;
}
