# Source Assets Directory

This directory contains assets that are processed by the React build system.

## 📁 When to Use `src/assets/`

✅ **Use `src/assets/` for:**
- SVG icons imported as components
- Images that need optimization
- Assets used in CSS/SCSS
- Dynamic imports based on props
- Assets that benefit from bundling

## 🔄 How It Works

```typescript
// Import method (src assets)
import logo from '../assets/logos/logo.svg';
import { ReactComponent as Icon } from '../assets/icons/icon.svg';

// Usage
<img src={logo} alt="Logo" />
<Icon className="w-6 h-6" />
```

## 🎯 Benefits

- **Optimization**: Automatic compression and optimization
- **Bundling**: Included in build output
- **Cache busting**: Automatic versioning
- **Tree shaking**: Unused assets excluded
- **TypeScript support**: Type checking for imports

## 📋 Recommended Structure

```
src/assets/
├── icons/              # SVG icons for import
│   ├── navigation/     # Nav icons as React components
│   └── ui/             # UI icons as React components
├── styles/             # CSS/SCSS assets
│   ├── fonts/          # Custom fonts
│   └── themes/         # Theme files
└── data/               # JSON data files
    └── constants/      # Static data
```

## 🔄 Migration Guide

**From `src/assets/` to `public/assets/`:**
1. Move static images to `public/assets/`
2. Update import statements to URL references
3. Keep SVG icons in `src/assets/` for component imports