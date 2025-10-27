// Asset path constants for easy management

export const LOGOS = {
  SCOTTISH_POWER: '/assets/logos/SP_Logo.png',
  SCOTTISH_POWER_ICON: '/assets/logos/SP_Logo.png',
  APP_LOGO: '/assets/logos/SP_Logo.png',
} as const;

export const IMAGES = {
  WIND_TURBINE_1: '/src/assets/images/wind-turbine-1.jpg',
  WIND_TURBINE_2: '/src/assets/images/wind-turbine-2.jpg',
  AERIAL_VIEW: '/src/assets/images/aerial-view-background.jpg',
  TURBINE_DETAIL: '/src/assets/images/turbine-detail.jpg',
} as const;

export const ICONS = {
  TURBINE: '/src/assets/icons/turbine.svg',
  ANALYTICS: '/src/assets/icons/analytics.svg',
  PLANNING: '/src/assets/icons/planning.svg',
  ENVIRONMENTAL: '/src/assets/icons/environmental.svg',
  REPORTS: '/src/assets/icons/reports.svg',
  SETTINGS: '/src/assets/icons/settings.svg',
  HELP: '/src/assets/icons/help.svg',
} as const;

// Helper function to get asset URL
export const getAssetUrl = (path: string): string => {
  return new URL(path, import.meta.url).href;
};