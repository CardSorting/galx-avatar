/**
 * Candy Machine Creator Service
 * Handles creation of Candy Machine V3 using Metaplex JS SDK
 */

import { Metaplex, toBigNumber, toDateTime } from '@metaplex-foundation/js';
import { PublicKey } from '@solana/web3.js';
import type { UploadedAsset } from './asset-upload-service';

export interface CreateCandyMachineParams {
  items: UploadedAsset[];
  priceLamports: number;
  goLiveDate: Date | null;
  endDate: Date | null;
  treasuryWallet: PublicKey;
  creator: PublicKey;
  name: string;
  symbol?: string;
  sellerFeeBasisPoints?: number;
  collectionMetadataUri?: string;
}

export interface CandyMachineCreationResult {
  candyMachineAddress: string;
  collectionAddress: string;
  collectionUpdateAuthority: string;
  signature: string;
}

/**
 * Create a Candy Machine using Metaplex JS SDK
 */
export async function createCandyMachineV3(
  metaplex: Metaplex,
  params: CreateCandyMachineParams
): Promise<CandyMachineCreationResult> {
  try {
    // Step 1: Create a collection NFT for this drop
    const { nft: collectionNft } = await metaplex.nfts().create({
      uri: params.collectionMetadataUri || params.items[0]?.metadataUri || '',
      name: params.name,
      sellerFeeBasisPoints: params.sellerFeeBasisPoints || 500, // 5% default
      symbol: params.symbol || 'DROP',
      isCollection: true,
      creators: [
        {
          address: params.creator,
          share: 100,
        },
      ],
    }, {
      commitment: 'confirmed',
    });

    // Step 2: Prepare guard settings
    const guards: any = {};

    // Add SOL payment guard if price > 0
    // All payments go directly to the creator's wallet
    // Platform monetization is handled via upfront creation fees only
    // This avoids complications with platform holding funds or splitting payments
    if (params.priceLamports > 0) {
      guards.solPayment = {
        lamports: toBigNumber(params.priceLamports),
        destination: params.treasuryWallet,
      };
    }

    // Add start date guard if provided
    if (params.goLiveDate) {
      guards.startDate = {
        date: toDateTime(params.goLiveDate),
      };
    }

    // Add end date guard if provided
    if (params.endDate) {
      guards.endDate = {
        date: toDateTime(params.endDate),
      };
    }

    // Step 3: Create the Candy Machine
    const { candyMachine, response } = await metaplex
      .candyMachines()
      .create({
        itemsAvailable: toBigNumber(params.items.length),
        sellerFeeBasisPoints: params.sellerFeeBasisPoints || 500,
        collection: {
          address: collectionNft.address,
          updateAuthority: metaplex.identity(),
        },
        symbol: params.symbol || 'DROP',
        guards,
        // Config line settings - items will be added via insertItems
        itemSettings: {
          type: 'configLines',
          prefixName: '',
          nameLength: 32,
          prefixUri: '',
          uriLength: 200,
          isSequential: false,
        },
      });

    // Get the update authority from the collection NFT
    // The update authority is the identity that created it (metaplex.identity())
    const updateAuthority = metaplex.identity().publicKey;

    return {
      candyMachineAddress: candyMachine.address.toString(),
      collectionAddress: collectionNft.address.toString(),
      collectionUpdateAuthority: updateAuthority.toString(),
      signature: response.signature,
    };
  } catch (error) {
    throw new Error(
      `Failed to create Candy Machine: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Add items to an existing Candy Machine
 */
export async function addItemsToCandyMachine(
  metaplex: Metaplex,
  candyMachineAddress: PublicKey,
  items: UploadedAsset[]
): Promise<string> {
  try {
    // Fetch the Candy Machine
    const candyMachine = await metaplex
      .candyMachines()
      .findByAddress({ address: candyMachineAddress });

    // Prepare items for insertion
    const itemsToInsert = items.map((item) => ({
      name: item.name,
      uri: item.metadataUri,
    }));

    // Insert items in batches (if needed)
    // Candy Machine can accept items in batches
    const batchSize = 10; // Insert 10 items at a time
    
    for (let i = 0; i < itemsToInsert.length; i += batchSize) {
      const batch = itemsToInsert.slice(i, i + batchSize);
      
      const { response } = await metaplex
        .candyMachines()
        .insertItems({
          candyMachine,
          items: batch,
          index: i, // Starting index for this batch
        });

      // Wait a bit between batches to avoid rate limiting
      if (i + batchSize < itemsToInsert.length) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    return 'success';
  } catch (error) {
    throw new Error(
      `Failed to add items to Candy Machine: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Check if Candy Machine creation is supported
 */
export function isCandyMachineCreationSupported(metaplex: Metaplex): boolean {
  return typeof metaplex.candyMachines === 'function';
}

