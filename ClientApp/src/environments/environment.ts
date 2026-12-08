const adminEnv = typeof window !== 'undefined' ? ((window as any).AdminEnv ?? {}) : {};

export const environment = {
  production: true,
  identityManager: adminEnv.IdentityManager,
  angularAuthLogLevel: adminEnv.AngularAuthLogLevel,
  revueRemUrl: adminEnv.RevueRemUrl,
  aceRentalApiUrl: 'https://localhost:7292/api',
  auth: {
    authority: 'http://localhost:5146/',
    clientId: 'webapp-ace-rental',
    //redirectUri: 'http://localhost:4200/signin-callback',
    postLogoutRedirectUri: 'http://localhost:4200',
    scope: 'openid profile email api roles offline_access',
    //silentRefreshRedirectUri: 'http://localhost:4200/silent-refresh.html',
  },
};
