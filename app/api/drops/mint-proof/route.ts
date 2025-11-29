import { NextRequest, NextResponse } from 'next/server';
import { PublicKey, VersionedTransactionResponse } from '@solana/web3.js';
import { createAdminClient } from '@/lib/supabase/server';
import { fetchCandyMachineMintedCount } from '@/lib/candy-machine';
import { createSolanaConnection } from '@/lib/nft/metaplex-helpers';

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

export async function POST(request: NextRequest) {
  try {
    const { dropId, signature } = await request.json();

    if (!dropId || !signature) {
      return NextResponse.json(
        { error: 'dropId and signature are required' },
        { status: 400 }
      );
    }

    const admin = await createAdminClient();
    const { data: drop, error: dropError } = await admin
      .from('nft_drops')
      .select('*')
      .eq('id', dropId)
      .single();

    if (dropError || !drop) {
      return NextResponse.json({ error: 'Drop not found' }, { status: 404 });
    }

    if (!drop.candy_machine_address) {
      return NextResponse.json(
        { error: 'Drop is missing candy machine address' },
        { status: 400 }
      );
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

    const { data: updatedDrop, error: updateError } = await admin
      .from('nft_drops')
      .update({
        minted_count: safeMinted,
        updated_at: new Date().toISOString(),
      })
      .eq('id', dropId)
      .select()
      .single();

    if (updateError || !updatedDrop) {
      console.error('Failed to update minted_count', updateError);
      return NextResponse.json(
        { error: 'Unable to record mint' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      minted_count: safeMinted,
      drop: updatedDrop,
    });
  } catch (error) {
    console.error('mint-proof error', error);
    return NextResponse.json(
      { error: 'Failed to record mint' },
      { status: 500 }
    );
  }
}
