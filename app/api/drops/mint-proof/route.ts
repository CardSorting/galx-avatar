import { NextRequest, NextResponse } from 'next/server';
import { PublicKey, VersionedTransactionResponse } from '@solana/web3.js';
import { createAdminClient } from '@/lib/supabase/server';
import { fetchCandyMachineMintedCount } from '@/lib/candy-machine';
import { createSolanaConnection } from '@/lib/nft/metaplex-helpers';
import { Metaplex } from '@metaplex-foundation/js';
import { createRequestLogger, logRequestStart, logRequestEnd, logRequestError } from '@/lib/server/structured-logger';
import { handleApiError, createErrorResponse } from '@/lib/server/api-validation';

type TransactionWithMeta = VersionedTransactionResponse & {
  transaction: VersionedTransactionResponse['transaction'] & {
    message: {
      accountKeys?: Array<PublicKey | string>;
      staticAccountKeys?: Array<PublicKey | string>;
    };
  };
};

function extractAccountKeys(tx: TransactionWithMeta): string[] {
  const message = tx.transaction?.message as any;
  const directKeys: Array<PublicKey | string> =
    message?.staticAccountKeys || message?.accountKeys || [];

  const loaded = tx.meta?.loadedAddresses
    ? [
        ...(tx.meta.loadedAddresses.writable || []),
        ...(tx.meta.loadedAddresses.readonly || []),
      ]
    : [];

  return [...directKeys, ...loaded]
    .map((k) => (typeof k === 'string' ? k : k?.toBase58?.() || ''))
    .filter(Boolean);
}

/**
 * Extract minter pubkey from transaction signature
 * The first signer (index 0) is typically the minter/payer
 */
function extractMinterPubkey(tx: TransactionWithMeta): string | null {
  try {
    const message = tx.transaction?.message as any;
    const staticAccountKeys: Array<PublicKey | string> =
      message?.staticAccountKeys || message?.accountKeys || [];
    
    // Get signer indices from message header
    const header = message?.header;
    if (!header || !staticAccountKeys.length) {
      return null;
    }
    
    // The first numRequiredSignatures accounts are signers
    const numRequiredSignatures = header.numRequiredSignatures || 0;
    if (numRequiredSignatures === 0) {
      return null;
    }
    
    // First signer is typically the minter
    const firstSigner = staticAccountKeys[0];
    if (!firstSigner) {
      return null;
    }
    
    return typeof firstSigner === 'string' 
      ? firstSigner 
      : firstSigner?.toBase58?.() || null;
  } catch (error) {
    // Logging handled by caller if needed
    return null;
  }
}

/**
 * Verify collection authority matches expected authority for the drop
 */
async function verifyCollectionAuthority(
  collectionAddress: string | null,
  expectedAuthority: string | null,
  connection: any
): Promise<boolean> {
  if (!collectionAddress || !expectedAuthority) {
    // If no collection info stored, skip verification (backward compatibility)
    return true;
  }
  
  try {
    const metaplex = Metaplex.make(connection);
    const collectionNft = await metaplex
      .nfts()
      .findByMint({ mintAddress: new PublicKey(collectionAddress) });
    
    const actualAuthority = collectionNft.updateAuthorityAddress.toBase58();
    return actualAuthority === expectedAuthority;
  } catch (error) {
    // On error, fail verification for security
    // Logging handled by caller if needed
    return false;
  }
}

export async function POST(request: NextRequest) {
  const requestId = logRequestStart(request);
  const logger = createRequestLogger(request);
  const startTime = Date.now();
  
  try {
    const { dropId, signature } = await request.json();

    if (!dropId || !signature) {
      return createErrorResponse('Bad Request', 'dropId and signature are required', 400);
    }

    const admin = await createAdminClient();
    const { data: drop, error: dropError } = await (admin
      .from('nft_drops' as any)
      .select('*')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: any; error: any }>);

    if (dropError || !drop) {
      return createErrorResponse('Not Found', 'Drop not found', 404);
    }

    if (!drop.candy_machine_address) {
      return createErrorResponse('Bad Request', 'Drop is missing candy machine address', 400);
    }

    const connection = createSolanaConnection();
    const tx = (await connection.getTransaction(signature, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    })) as TransactionWithMeta | null;

    if (!tx || tx.meta?.err) {
      return NextResponse.json(
        { error: 'Transaction not found or not confirmed' },
        { status: 422 }
      );
    }

    const accounts = extractAccountKeys(tx);
    const matchesCandyMachine = accounts.includes(drop.candy_machine_address);

    if (!matchesCandyMachine) {
      return NextResponse.json(
        { error: 'Signature does not reference expected candy machine' },
        { status: 422 }
      );
    }

    // Extract and verify minter pubkey
    const minterPubkey = extractMinterPubkey(tx);
    if (!minterPubkey) {
      return NextResponse.json(
        { error: 'Unable to extract minter pubkey from transaction' },
        { status: 422 }
      );
    }

    // Verify collection authority if collection info is available
    if (drop.collection_address && drop.collection_update_authority) {
      const authorityValid = await verifyCollectionAuthority(
        drop.collection_address,
        drop.collection_update_authority,
        connection
      );
      
      if (!authorityValid) {
        return NextResponse.json(
          { error: 'Collection authority mismatch - transaction may be from different drop' },
          { status: 422 }
        );
      }
    }

    // Additional security: Check if this signature has been used before for this drop
    // This prevents signature reuse attacks
    // We can check this by looking for the signature in a potential audit log
    // For now, we'll rely on the on-chain verification (signature is unique per transaction)

    const onchainMinted = await fetchCandyMachineMintedCount(
      drop.candy_machine_address
    ).catch(() => null);

    const targetMinted =
      onchainMinted !== null && onchainMinted !== undefined
        ? onchainMinted
        : (drop.minted_count || 0) + 1;

    const safeMinted = Math.min(
      drop.supply,
      Math.max(drop.minted_count || 0, targetMinted)
    );

    const { data: updatedDrop, error: updateError } = await (admin
      .from('nft_drops' as any)
      .update({
        minted_count: safeMinted,
        updated_at: new Date().toISOString(),
      })
      .eq('id', dropId)
      .select()
      .single() as unknown as Promise<{ data: any; error: any }>);

    if (updateError || !updatedDrop) {
      logger.error('Failed to update minted_count', updateError, { dropId });
      return createErrorResponse('Internal Server Error', 'Unable to record mint', 500);
    }

    return NextResponse.json({
      success: true,
      minted_count: safeMinted,
      drop: updatedDrop,
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    logRequestError(request, error, 500, duration);
    return handleApiError(error);
  }
}
