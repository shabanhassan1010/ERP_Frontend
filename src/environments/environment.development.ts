// Development (npm start). angular.json swaps environment.ts with this file.
export const environment = {
  production: false,

  // 7204 is the https port in ErpSystem.API/Properties/launchSettings.json.
  apiUrl: 'https://localhost:7204/api',

  // true  = no backend needed: src/app/demo answers every request with sample data.
  // false = requests go to apiUrl. Switch it when the backend has the sign-in endpoint.
  useDemoApi: true,
};
