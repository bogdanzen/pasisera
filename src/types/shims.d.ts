declare module "suncalc3" {
  type SunCoord = { value: Date; ts: number; pos: number; name: string };
  const SunCalc: {
    getPosition: (date: Date, lat: number, lng: number) => { azimuth: number; altitude: number };
    getTimes: (
      date: Date,
      lat: number,
      lng: number,
      height?: number,
    ) => Record<string, SunCoord>;
    getSunTimes: (
      date: Date,
      lat: number,
      lng: number,
      height?: number,
      addDeprecated?: boolean,
      inUTC?: boolean,
    ) => Record<string, SunCoord>;
    getMoonPosition: (
      date: Date,
      lat: number,
      lng: number,
    ) => { azimuth: number; altitude: number; distance: number };
  };
  export default SunCalc;
}
