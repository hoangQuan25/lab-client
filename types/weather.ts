export interface DailyForecast {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
}

export interface WeatherResponse {
  locationName: string;
  isDefaultLocation: boolean;
  latitude: number;
  longitude: number;
  currentTemp: number;
  weatherCode: number;
  todayMax: number;
  todayMin: number;
  dailyForecast: DailyForecast[];
  fetchedAt: string;
}
