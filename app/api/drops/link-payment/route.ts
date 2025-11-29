/**
 * Link Payment to Drop API
 * Links pending payment transactions to newly created drops
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { linkPendingPaymentToDrop } from '@/lib/drops/payment-linker';

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { dropId, supply, collectionId } = await request.json();

    if (!dropId || !supply) {
      return NextResponse.json(
        { error: 'dropId and supply are required' },
        { status: 400 }
      );
    }

    // Link the payment
    const result = await linkPendingPaymentToDrop({
      dropId,
      userId: user.id,
      supply,
      collectionId,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to link payment' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      transactionId: result.transactionId,
    });
  } catch (error) {
    console.error('Error linking payment to drop:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

