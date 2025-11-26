export interface Avatar {
  id: string;
  imageData: string;
  prompt: string;
  createdAt: number;
  parentId?: string; // For tracking lineage
}

export interface Trait {
  id: string;
  name: string;
  category: TraitCategory;
  promptSuffix: string;
  icon: string;
}

export enum TraitCategory {
  BACKGROUND = 'Background',
  EYES = 'Eyes & Face',
  ACCESSORIES = 'Accessories',
  EFFECTS = 'SFX/VFX',
  STYLE = 'Art Style',
  LIGHTING = 'Cinematic Lighting',
  CAMERA = 'Camera & Lens',
  TEXTURE = 'Skin & Texture',
  ATMOSPHERE = 'Atmosphere'
}

export type LoadingState = 'idle' | 'generating' | 'editing' | 'error';

// Centralized State Shape
export interface AvatarState {
  avatars: Avatar[];
  selectedAvatarId: string | null;
  loadingState: LoadingState;
  error: string | null;
}

// Action Types for Reducer
export type AvatarAction =
  | { type: 'GENERATE_START' }
  | { type: 'GENERATE_SUCCESS'; payload: Avatar }
  | { type: 'GENERATE_FAILURE'; payload: string }
  | { type: 'SELECT_AVATAR'; payload: string }
  | { type: 'EDIT_START' }
  | { type: 'EDIT_SUCCESS'; payload: Avatar }
  | { type: 'EDIT_FAILURE'; payload: string }
  | { type: 'DELETE_AVATAR'; payload: string }
  | { type: 'DELETE_ALL' }
  | { type: 'DISMISS_ERROR' }
  | { type: 'LOAD_SUCCESS'; payload: Avatar[] };

// API Request/Response types
export interface GenerateAvatarRequest {
  prompt: string;
}

export interface GenerateAvatarResponse {
  imageData: string;
}

export interface EditAvatarRequest {
  imageData: string;
  instruction: string;
}

export interface EditAvatarResponse {
  imageData: string;
}

export interface ApiError {
  error: string;
  details?: string;
}

