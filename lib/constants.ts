/**
 * Shared constants used across the application
 */

export const PAGINATION = {
  ITEMS_PER_PAGE: 12,
} as const;

export const ROUTES = {
  IDEATION: '/ideation',
  COLLECTION: '/collection',
  EDITOR: '/editor',
} as const;

export const STORAGE = {
  DB_NAME: 'NanoBananaDB',
  STORE_NAME: 'avatars',
  DB_VERSION: 1,
} as const;

export const DELAYS = {
  BATCH_DOWNLOAD_MS: 500,
} as const;

