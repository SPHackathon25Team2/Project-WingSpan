# Public Assets Directory

This directory contains static assets that are served directly by the web server without processing.

## 📁 Folder Structure

```
public/assets/
├── logos/              # Brand logos and icons
│   ├── SP_Logo.png     # Scottish Power logo
│   └── favicon.ico     # Browser tab icon
├── images/             # Static images
│   ├── backgrounds/    # Background images
│   ├── turbines/       # Wind turbine photos
│   └── sites/          # Site photos
└── icons/              # Static icon files
    ├── navigation/     # Navigation icons
    └── status/         # Status indicators
```

## 🎯 When to Use Public Assets

✅ **Use `public/assets/` for:**
- Static images that don't change
- Large background images
- Photos and media files
- Icons referenced by URL
- Assets loaded dynamically

❌ **Don't use `public/assets/` for:**
- Assets that need optimization
- Images imported in components
- Assets that change based on build

## 📝 Usage in Code

```typescript
// Direct URL reference (public assets)
<img src="/assets/logos/SP_Logo.png" alt="Logo" />

// Or using constants
import { LOGOS } from '../constants/assets';
<img src={LOGOS.SCOTTISH_POWER} alt="Logo" />
```

## 🚀 Benefits

- **Fast loading**: Direct server access
- **Simple URLs**: Easy to reference
- **No bundling**: Served as-is
- **Dynamic loading**: Can be loaded conditionally