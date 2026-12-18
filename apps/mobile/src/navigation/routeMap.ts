export type AuthRouteParams = {
  '(auth)/login': undefined;
  '(auth)/register': undefined;
};

export type AppTabRouteParams = {
  '(app)/reports': undefined;
  '(app)/cases': undefined;
  '(app)/notifications': undefined;
  '(app)/profile': undefined;
};

export type ModalRouteParams = {
  'report/[id]': { id: string };
  settings: undefined;
};

export type SidewalkRouteParamList = AuthRouteParams &
  AppTabRouteParams &
  ModalRouteParams;

export type SidewalkRouteName = keyof SidewalkRouteParamList;

export const ROUTE_MAP = {
  auth: {
    group: '(auth)',
    login: '/(auth)/login',
    register: '/(auth)/register',
  },
  app: {
    group: '(app)',
    reports: '/(app)/reports',
    cases: '/(app)/cases',
    notifications: '/(app)/notifications',
    profile: '/(app)/profile',
  },
  modals: {
    reportDetail: (id: string) => `/report/${encodeURIComponent(id)}`,
    settings: '/settings',
  },
} as const;

export const PLACEHOLDER_ROUTES: ReadonlyArray<{
  route: SidewalkRouteName;
  group: 'auth' | 'app' | 'modal';
  title: string;
}> = [
  { route: '(auth)/login', group: 'auth', title: 'Sign In' },
  { route: '(auth)/register', group: 'auth', title: 'Create Account' },
  { route: '(app)/reports', group: 'app', title: 'Reports' },
  { route: '(app)/cases', group: 'app', title: 'Cases' },
  { route: '(app)/notifications', group: 'app', title: 'Notifications' },
  { route: '(app)/profile', group: 'app', title: 'Profile' },
  { route: 'report/[id]', group: 'modal', title: 'Report Detail' },
  { route: 'settings', group: 'modal', title: 'Settings' },
];
