// Production build (npm run build). The page and the API must have one address,
// because the refresh cookie is SameSite=Strict.
export const environment = {
  production: true,
  apiUrl: '/api',
};
