export const environment = {
  production: false,
  // identityManager: (window as any).AdminEnv.IdentityManager,
  // angularAuthLogLevel: (window as any).AdminEnv.AngularAuthLogLevel,
  // revueRemUrl: (window as any).AdminEnv.RevueRemUrl
  aceRentalApiUrl: 'https://localhost:7292/api',

  // Configuration OAuth2 / OpenID Connect (client public + PKCE)
  auth: {
    authority: 'https://localhost:7192/',
    clientId: 'webapp-ace-rental',
    //redirectUri: 'http://localhost:4200/signin-callback',
    postLogoutRedirectUri: 'http://localhost:4200',
    //scope: 'openid profile email api roles offline_access',
  },
};
