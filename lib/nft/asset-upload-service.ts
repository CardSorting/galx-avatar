/**
 * Asset Upload Service
 * Handles batch uploading of avatar images and metadata to decentralized storage (IPFS/Arweave)
 * Uses Metaplex's built-in storage for uploads
 */

import { Metaplex, toMetaplexFile } from '@metaplex-foundation/js';
import { Connection } from '@solana/web3.js';

export interface AvatarAsset {
  id: string;
  imageUrl: string; // URL from Supabase Storage
  name: string;
  description?: string;
  properties?: Record<string, any>;
}

export interface UploadedAsset {
  imageUri: string;
  metadataUri: string;
  name: string;
}

export interface BatchUploadResult {
  success: boolean;
  assets: UploadedAsset[];
  error?: string;
}

/**
 * Asset Upload Service for Candy Machine drops
 * Handles uploading images and metadata to decentralized storage
 */
export class AssetUploadService {
  private metaplex: Metaplex;

  constructor(metaplex: Metaplex) {
    this.metaplex = metaplex;
  }

  /**
   * Fetch image from URL and convert to File/blob for upload
   */
  private async fetchImageAsBlob(imageUrl: string): Promise<Blob> {
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.statusText}`);
      }
      return await response.blob();
    } catch (error) {
      throw new Error(`Error fetching image from ${imageUrl}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Verify that an uploaded file is accessible on Arweave
   * Note: Arweave can be slow to propagate, so we log warnings but don't fail
   */
  private async verifyUpload(uri: string): Promise<void> {
    try {
      // Bundlr returns Arweave URIs (ar:// or https://arweave.net/)
      // Convert to HTTP URL if needed
      let httpUrl = uri;
      
      if (uri.startsWith('ar://')) {
        // Convert Arweave URI to HTTP URL
        const txId = uri.replace('ar://', '');
        httpUrl = `https://arweave.net/${txId}`;
      } else if (!uri.startsWith('http')) {
        // Assume it's already an Arweave transaction ID
        httpUrl = `https://arweave.net/${uri}`;
      }
      
      // Verify upload is accessible
      // Use HEAD request to check if file exists without downloading
      const response = await fetch(httpUrl, { 
        method: 'HEAD',
        signal: AbortSignal.timeout(10000) // 10 second timeout (Arweave can be slow)
      });
      
      if (!response.ok) {
        // Log warning but don't throw - Arweave uploads are eventually consistent
        console.warn(`Upload verification warning: ${httpUrl} returned ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      // Arweave can be slow to propagate, so we'll log but not fail
      console.warn(`Upload verification warning (may be propagation delay):`, error);
      // Don't throw - Arweave uploads are eventually consistent
      // Files may take 1-5 minutes to be accessible
    }
  }

  /**
   * Upload a single image to decentralized storage
   */
  async uploadImage(imageUrl: string): Promise<string> {
    try {
      // Fetch image from Supabase Storage
      const imageBlob = await this.fetchImageAsBlob(imageUrl);
      
      // Validate file type and size
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      
      if (!allowedTypes.includes(imageBlob.type)) {
        throw new Error(`Invalid file type: ${imageBlob.type}. Allowed types: ${allowedTypes.join(', ')}`);
      }
      
      if (imageBlob.size > maxSize) {
        throw new Error(`File size (${(imageBlob.size / (1024 * 1024)).toFixed(2)}MB) exceeds maximum of ${(maxSize / (1024 * 1024)).toFixed(2)}MB`);
      }
      
      if (imageBlob.size === 0) {
        throw new Error('File cannot be empty');
      }
      
      // Extract file name from URL or generate one
      // Sanitize filename to prevent path traversal
      const rawFileName = imageUrl.split('/').pop() || `image-${Date.now()}.png`;
      const fileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, '_') || `image-${Date.now()}.png`;
      
      // Convert blob to MetaplexFile
      const arrayBuffer = await imageBlob.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const imageFile = toMetaplexFile(buffer, fileName);
      
      // Upload using Metaplex storage (Bundlr/Arweave)
      const uri = await this.metaplex.storage().upload(imageFile);
      
      // Verify upload (non-blocking - Arweave can be slow)
      await this.verifyUpload(uri);
      
      return uri;
    } catch (error) {
      throw new Error(`Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create and upload metadata JSON file
   */
  async uploadMetadata(
    name: string,
    imageUri: string,
    description?: string,
    properties?: Record<string, any>
  ): Promise<string> {
    try {
      const metadata = {
        name,
        description: description || name,
        image: imageUri,
        properties: {
          ...properties,
          created_at: new Date().toISOString(),
        },
      };

      // Upload metadata JSON using Metaplex storage (Bundlr/Arweave)
      const { uri } = await this.metaplex.nfts().uploadMetadata(metadata);
      
      // Verify upload (non-blocking - Arweave can be slow)
      await this.verifyUpload(uri);
      
      return uri;
    } catch (error) {
      throw new Error(`Failed to upload metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Upload a single avatar asset (image + metadata) with retry logic
   */
  async uploadAsset(asset: AvatarAsset, retries = 3): Promise<UploadedAsset> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        // Upload image first
        const imageUri = await this.uploadImage(asset.imageUrl);
        
        // Create and upload metadata
        const metadataUri = await this.uploadMetadata(
          asset.name,
          imageUri,
          asset.description,
          {
            ...asset.properties,
            avatarId: asset.id,
          }
        );

        // Verify both uploads (non-blocking)
        await Promise.all([
          this.verifyUpload(imageUri),
          this.verifyUpload(metadataUri)
        ]);

        return {
          imageUri,
          metadataUri,
          name: asset.name,
        };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        
        // If this was the last attempt, throw the error
        if (attempt === retries) {
          throw new Error(`Failed to upload asset ${asset.name} after ${retries} attempts: ${lastError.message}`);
        }
        
        // Exponential backoff before retry
        const delay = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s...
        console.warn(`Upload attempt ${attempt} failed for ${asset.name}, retrying in ${delay}ms...`, error);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    // This should never be reached, but TypeScript needs it
    throw lastError || new Error(`Failed to upload asset ${asset.name}`);
  }

  /**
   * Batch upload multiple avatar assets
   * Uploads images and creates metadata files for each avatar
   */
  async batchUploadAssets(
    assets: AvatarAsset[],
    onProgress?: (completed: number, total: number) => void
  ): Promise<BatchUploadResult> {
    const uploadedAssets: UploadedAsset[] = [];
    let completed = 0;

    try {
      for (const asset of assets) {
        try {
          const uploaded = await this.uploadAsset(asset);
          uploadedAssets.push(uploaded);
          completed++;
          
          // Report progress
          if (onProgress) {
            onProgress(completed, assets.length);
          }
        } catch (error) {
          console.error(`Failed to upload asset ${asset.name}:`, error);
          // Continue with other assets even if one fails
          // You may want to handle this differently based on requirements
        }
      }

      if (uploadedAssets.length === 0) {
        return {
          success: false,
          assets: [],
          error: 'No assets were successfully uploaded',
        };
      }

      return {
        success: true,
        assets: uploadedAssets,
      };
    } catch (error) {
      return {
        success: false,
        assets: uploadedAssets,
        error: error instanceof Error ? error.message : 'Unknown error during batch upload',
      };
    }
  }

  /**
   * Upload collection metadata
   */
  async uploadCollectionMetadata(
    name: string,
    description: string,
    imageUri: string,
    properties?: Record<string, any>
  ): Promise<string> {
    try {
      const metadata = {
        name,
        description,
        image: imageUri,
        properties: {
          ...properties,
          created_at: new Date().toISOString(),
        },
      };

      const { uri } = await this.metaplex.nfts().uploadMetadata(metadata);
      
      // Verify upload (non-blocking - Arweave can be slow)
      await this.verifyUpload(uri);
      
      return uri;
    } catch (error) {
      throw new Error(`Failed to upload collection metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

/**
 * Create an AssetUploadService instance with a Metaplex instance
 */
export function createAssetUploadService(metaplex: Metaplex): AssetUploadService {
  return new AssetUploadService(metaplex);
}

