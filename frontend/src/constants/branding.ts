// Scottish Power branding constants

export const BRAND_COLORS = {
  // Scottish Power Primary Colors
  PRIMARY: {
    GREEN: '#00A651',
    BLUE: '#0066CC', 
    ORANGE: '#FF6600',
  },
  
  // UI Colors
  BACKGROUND: {
    PRIMARY: '#FFFFFF',
    SECONDARY: '#F8FAFC',
    ACCENT: '#F1F5F9',
  },
  
  // Text Colors
  TEXT: {
    PRIMARY: '#1E293B',
    SECONDARY: '#64748B',
    MUTED: '#94A3B8',
  },
  
  // Status Colors
  STATUS: {
    SUCCESS: '#10B981',
    WARNING: '#F59E0B',
    ERROR: '#EF4444',
    INFO: '#3B82F6',
  },
} as const;

export const TYPOGRAPHY = {
  FONT_FAMILY: {
    PRIMARY: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    MONO: 'ui-monospace, SFMono-Regular, "SF Mono", Consolas, monospace',
  },
  
  FONT_SIZES: {
    XS: '0.75rem',    // 12px
    SM: '0.875rem',   // 14px
    BASE: '1rem',     // 16px
    LG: '1.125rem',   // 18px
    XL: '1.25rem',    // 20px
    '2XL': '1.5rem',  // 24px
    '3XL': '1.875rem', // 30px
  },
} as const;

export const SPACING = {
  SIDEBAR_WIDTH: '4rem',      // 64px
  PANEL_WIDTH: '20rem',       // 320px
  BORDER_RADIUS: '1rem',      // 16px
  SHADOW: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
} as const;