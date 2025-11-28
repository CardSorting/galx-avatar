/**
 * Asset Upload Service
 * Handles batch uploading of avatar images and metadata to decentralized storage (IPFS/Arweave)
 * Uses Metaplex's built-in storage for uploads
 */

import { Metaplex } from '@metaplex-foundation/js';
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
   * Upload a single image to decentralized storage
   */
  async uploadImage(imageUrl: string): Promise<string> {
    try {
      // Fetch image from Supabase Storage
      const imageBlob = await this.fetchImageAsBlob(imageUrl);
      
      // Extract file name from URL or generate one
      const fileName = imageUrl.split('/').pop() || `image-${Date.now()}.png`;
      
      // Create a File object from the blob
      const imageFile = new File([imageBlob], fileName, { type: imageBlob.type || 'image/png' });
      
      // Upload using Metaplex storage (handles IPFS/Arweave automatically)
      const uri = await this.metaplex.storage().upload(imageFile);
      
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

      // Upload metadata JSON using Metaplex storage
      const uri = await this.metaplex.nfts().uploadMetadata(metadata);
      
      return uri;
    } catch (error) {
      throw new Error(`Failed to upload metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Upload a single avatar asset (image + metadata)
   */
  async uploadAsset(asset: AvatarAsset): Promise<UploadedAsset> {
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

      return {
        imageUri,
        metadataUri,
        name: asset.name,
      };
    } catch (error) {
      throw new Error(`Failed to upload asset ${asset.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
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

