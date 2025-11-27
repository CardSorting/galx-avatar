import { ServerPageLoading } from '@/components/ui/ServerLoadingSpinner';
import { Stepper } from '@/components/ui/Stepper';

/**
 * Server Component - Loading state for editor page
 * Automatically shown by Next.js while the page is loading
 */
export default function EditorLoading() {
  return (
    <>
      <Stepper />
      <ServerPageLoading message="Loading editor..." />
    </>
  );
}

