// Names in use in 1939–40. rank 1 shows from far out, 3 only close in.
const C: [string, number, number, number][] = [
  ['London', -0.12, 51.51, 1], ['Paris', 2.35, 48.86, 1], ['Berlin', 13.4, 52.52, 1], ['Warsaw', 21.01, 52.23, 1], ['Moscow', 37.62, 55.75, 1],
  ['Rome', 12.48, 41.9, 1], ['Madrid', -3.7, 40.42, 1], ['Vienna', 16.37, 48.21, 2], ['Prague', 14.43, 50.08, 2], ['Budapest', 19.05, 47.5, 2],
  ['Bucharest', 26.1, 44.43, 2], ['Belgrade', 20.46, 44.8, 2], ['Athens', 23.73, 37.98, 2], ['Stockholm', 18.07, 59.33, 2], ['Oslo', 10.75, 59.91, 2],
  ['Copenhagen', 12.55, 55.67, 2], ['Helsinki', 24.94, 60.18, 2], ['Leningrad', 30.32, 59.94, 1], ['Kyiv', 30.52, 50.45, 2], ['Minsk', 27.56, 53.9, 2],
  ['Danzig', 18.65, 54.35, 2], ['Königsberg', 20.5, 54.71, 2], ['Breslau', 17.03, 51.11, 2], ['Kraków', 19.94, 50.06, 2], ['Łódź', 19.46, 51.77, 2],
  ['Poznań', 16.93, 52.41, 2], ['Lwów', 24.03, 49.84, 2], ['Wilno', 25.28, 54.69, 2], ['Brześć', 23.7, 52.1, 3], ['Lublin', 22.57, 51.25, 3],
  ['Białystok', 23.16, 53.13, 3], ['Kutno', 19.36, 52.23, 3], ['Radom', 21.15, 51.4, 3], ['Kaunas', 23.9, 54.9, 3], ['Riga', 24.11, 56.95, 2],
  ['Bratislava', 17.11, 48.15, 3], ['Bern', 7.45, 46.95, 2], ['Brussels', 4.35, 50.85, 2], ['Amsterdam', 4.9, 52.37, 2], ['Kock', 22.45, 51.64, 3],
  ['Kirkwall', -2.96, 58.98, 3], ['Viipuri', 28.75, 60.71, 2], ['Petsamo', 31.17, 69.55, 2], ['Murmansk', 33.08, 68.97, 2], ['Suomussalmi', 28.91, 64.89, 3], ['Tallinn', 24.75, 59.43, 2],
  ['Käkisalmi', 30.13, 61.03, 3], ['Sortavala', 30.69, 61.7, 3], ['Summa', 28.98, 60.51, 3], ['Narvik', 17.43, 68.44, 2], ['Trondheim', 10.4, 63.43, 2], ['Bergen', 5.32, 60.39, 2], ['Stavanger', 5.73, 58.97, 3], ['Drøbak', 10.63, 59.66, 3], ['Luxembourg', 6.13, 49.61, 3], ['Rotterdam', 4.48, 51.92, 3],
  ['Antwerp', 4.4, 51.22, 3], ['Sedan', 4.94, 49.7, 3], ['Arras', 2.78, 50.29, 3], ['Abbeville', 1.83, 50.11, 3], ['Lille', 3.06, 50.63, 3], ['Dunkirk', 2.38, 51.03, 3], ['Calais', 1.86, 50.95, 3], ['Dover', 1.31, 51.13, 3],
  ['Compiègne', 2.83, 49.42, 3], ['Reims', 4.03, 49.25, 3], ['Verdun', 5.38, 49.16, 3], ['Strasbourg', 7.75, 48.58, 3], ['Orléans', 1.91, 47.9, 3], ['Lyon', 4.84, 45.76, 2], ['Marseille', 5.37, 43.3, 2], ['Bordeaux', -0.58, 44.84, 2], ['Vichy', 3.43, 46.13, 2], ['Brest', -4.49, 48.39, 3],
  ['Taranto', 17.23, 40.47, 3], ['Coventry', -1.51, 52.41, 3], ['Portsmouth', -1.09, 50.8, 3], ['Cherbourg', -1.62, 49.63, 3], ['Tirana', 19.82, 41.33, 3], ['Ioannina', 20.85, 39.66, 3], ['Salonika', 22.94, 40.64, 3], ['Koritsa', 20.78, 40.62, 3], ['Metsovo', 21.18, 39.77, 3], ['Corfu', 19.92, 39.62, 3],
  ['Cairo', 31.24, 30.04, 2], ['Alexandria', 29.92, 31.2, 2], ['Mersa Matruh', 27.24, 31.35, 3], ['Sidi Barrani', 25.93, 31.61, 3], ['Bardia', 25.09, 31.76, 3], ['Tobruk', 23.96, 32.08, 2], ['Benghazi', 20.07, 32.12, 2],
  ['Tokyo', 139.75, 35.68, 1], ['Chongqing', 106.55, 29.56, 1], ['Nanjing', 118.78, 32.05, 1], ['Beijing', 116.4, 39.9, 1], ['Shanghai', 121.47, 31.23, 2], ['Wuhan', 114.29, 30.58, 2], ['Guangzhou', 113.26, 23.13, 2], ['Hong Kong', 114.17, 22.3, 1], ['Kunming', 102.71, 25.04, 2],
  ['Changsha', 112.97, 28.2, 2], ['Hanoi', 105.85, 21.03, 1], ['Haiphong', 106.68, 20.86, 2], ['Seoul', 126.98, 37.57, 2], ['Harbin', 126.63, 45.75, 2], ['Ulaanbaatar', 106.92, 47.92, 2], ['Vladivostok', 131.93, 43.13, 2], ['Khalkhin Gol', 118.6, 47.73, 1], ['Manila', 121, 14.6, 1], ['Singapore', 103.82, 1.35, 1],
  ['Derna', 22.64, 32.76, 3], ['El Agheila', 19.2, 30.26, 3], ['Tripoli', 13.18, 32.89, 2], ['Mechili', 22.27, 32.16, 3], ['Skopje', 21.43, 42.0, 3], ['Sarajevo', 18.41, 43.86, 3], ['Zagreb', 15.98, 45.81, 2], ['Canea', 24.02, 35.51, 3], ['Heraklion', 25.14, 35.33, 3], ['Maleme', 23.83, 35.525, 3], ['Baghdad', 44.37, 33.31, 2],
  ['Smolensk', 32.05, 54.78, 2], ['Vitebsk', 30.2, 55.19, 3], ['Pskov', 28.33, 57.82, 3], ['Novgorod', 31.28, 58.52, 3], ['Shlisselburg', 31.03, 59.94, 3], ['Vyazma', 34.3, 55.21, 3], ['Kharkiv', 36.23, 49.99, 2], ['Odesa', 30.73, 46.48, 2], ['Poltava', 34.55, 49.59, 3], ['Kremenchuk', 33.42, 49.07, 3], ['Lokhvytsia', 33.27, 50.36, 3], ['Chernihiv', 31.3, 51.5, 3], ['Dnipropetrovsk', 35.05, 48.46, 3],
  ['Kalinin', 35.9, 56.86, 2], ['Klin', 36.73, 56.33, 3], ['Istra', 36.86, 55.92, 3], ['Yakhroma', 37.48, 56.29, 3], ['Volokolamsk', 35.96, 56.04, 3], ['Mozhaisk', 36.02, 55.51, 3], ['Kaluga', 36.26, 54.51, 2], ['Tula', 37.62, 54.19, 2], ['Bryansk', 34.36, 53.25, 2], ['Oryol', 36.06, 52.97, 2], ['Kursk', 36.19, 51.73, 2],
  ['Rzhev', 34.33, 56.26, 3], ['Rostov-on-Don', 39.7, 47.23, 2], ['Sevastopol', 33.52, 44.6, 2], ['Tikhvin', 33.54, 59.64, 3], ['Kuibyshev', 50.15, 53.2, 2], ['Koło', 18.63, 52.2, 3], ['Chełmno nad Nerem', 18.75, 52.1125, 3],
  ['Saigon', 106.66, 10.78, 1], ['Bangkok', 100.5, 13.75, 1], ['Kota Bharu', 102.24, 6.12, 2], ['Kuala Lumpur', 101.69, 3.14, 2], ['George Town', 100.32, 5.41, 3], ['Kuching', 110.34, 1.55, 2], ['Rangoon', 96.16, 16.85, 2], ['Batavia', 106.85, -6.21, 2], ['Davao', 125.6, 7.07, 2], ['Palembang', 104.75, -2.98, 2], ['Honolulu', -157.86, 21.31, 1],
  ['Montevideo', -56.19, -34.9, 1], ['Buenos Aires', -58.38, -34.6, 1],
]
export const CITIES = {
  type: 'FeatureCollection' as const,
  features: C.map(([name, lon, lat, rank]) => ({ type: 'Feature' as const, properties: { name, rank }, geometry: { type: 'Point' as const, coordinates: [lon, lat] } })),
}
