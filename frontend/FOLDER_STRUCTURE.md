# Frontend Folder Structure

## 📁 Project Organization

```
frontend/src/
├── 📁 assets/                    # Static assets
│   ├── 📁 logos/                 # Scottish Power & app logos
│   ├── 📁 images/                # Wind turbine photos, backgrounds
│   ├── 📁 icons/                 # SVG icons for navigation
│   ├── 📁 branding/              # Brand guidelines, colors
│   └── README.md                 # Asset documentation
│
├── 📁 components/                # React components
│   ├── 📁 common/                # Reusable UI components
│   ├── 📁 layout/                # Layout components (Sidebar, etc.)
│   ├── 📁 dashboard/             # Dashboard-specific components
│   └── 📁 ui/                    # Basic UI components (removed)
│
├── 📁 constants/                 # Application constants
│   ├── assets.ts                 # Asset path constants
│   └── branding.ts               # Brand colors, typography
│
├── 📁 hooks/                     # Custom React hooks
├── 📁 services/                  # API services
├── 📁 types/                     # TypeScript type definitions
├── 📁 utils/                     # Utility functions
│   └── assets.ts                 # Asset management utilities
│
├── App.tsx                       # Main application component
├── index.tsx                     # Application entry point
└── index.css                     # Global styles
```

## 🎨 Asset Management

### Where to Place Your Files:

1. **Scottish Power Logo**: `src/assets/logos/scottish-power-logo.svg`
2. **Wind Turbine Photos**: `src/assets/images/wind-turbine-*.jpg`
3. **Navigation Icons**: `src/assets/icons/*.svg`
4. **Brand Assets**: `src/assets/branding/`

### Usage Example:

```typescript
import { LOGOS, IMAGES } from './constants/assets';
import { getAssetUrl } from './utils/assets';

// Use in components
<img src={getAssetUrl(LOGOS.SCOTTISH_POWER)} alt="Scottish Power" />
```

## 🚀 Next Steps

1. **Drop your assets** into the appropriate folders
2. **Update constants/assets.ts** with actual file paths
3. **Replace placeholder logo** in Sidebar component
4. **Add real wind turbine images** to the dashboard

## 📝 File Naming Convention

- Use kebab-case: `scottish-power-logo.svg`
- Be descriptive: `wind-turbine-aerial-view.jpg`
- Include dimensions when relevant: `hero-image-1920x1080.jpg`