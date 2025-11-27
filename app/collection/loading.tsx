import { ServerPageLoading } from '@/components/ui/ServerLoadingSpinner';
import { Stepper } from '@/components/ui/Stepper';

/**
 * Server Component - Loading state for collection page
 * Automatically shown by Next.js while the page is loading
 */
export default function CollectionLoading() {
  return (
    <>
      <Stepper />
      <ServerPageLoading message="Loading your collection..." />
    </>
  );
}

