import { PageLoading } from '@/components/ui/LoadingSpinner';
import { Stepper } from '@/components/ui/Stepper';

export default function IdeationLoading() {
  return (
    <>
      <Stepper />
      <PageLoading message="Loading ideation..." />
    </>
  );
}

