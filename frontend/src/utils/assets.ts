// Utility functions for asset management

/**
 * Get the full URL for an asset path
 * @param path - Relative path to the asset
 * @returns Full URL to the asset
 */
export const getAssetUrl = (path: string): string => {
  // In development, assets are served from the public directory
  if (process.env.NODE_ENV === 'development') {
    return path.startsWith('/') ? path : `/${path}`;
  }
  
  // In production, return the path as-is (handled by build process)
  return path;
};

/**
 * Preload an image asset
 * @param src - Image source URL
 * @returns Promise that resolves when image is loaded
 */
export const preloadImage = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = src;
  });
};

/**
 * Preload multiple images
 * @param sources - Array of image source URLs
 * @returns Promise that resolves when all images are loaded
 */
export const preloadImages = async (sources: string[]): Promise<void> => {
  await Promise.all(sources.map(preloadImage));
};

/**
 * Check if an asset exists
 * @param path - Path to the asset
 * @returns Promise that resolves to boolean
 */
export const assetExists = async (path: string): Promise<boolean> => {
  try {
    const response = await fetch(path, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
};