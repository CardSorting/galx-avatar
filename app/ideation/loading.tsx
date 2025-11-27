import { ServerPageLoading } from '@/components/ui/ServerLoadingSpinner';
import { Stepper } from '@/components/ui/Stepper';

/**
 * Server Component - Loading state for ideation page
 * Automatically shown by Next.js while the page is loading
 */
export default function IdeationLoading() {
  return (
    <>
      <Stepper />
      <ServerPageLoading message="Loading ideation..." />
    </>
  );
}

