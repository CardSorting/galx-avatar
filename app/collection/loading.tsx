import { PageLoading } from '@/components/ui/LoadingSpinner';
import { Stepper } from '@/components/ui/Stepper';

export default function CollectionLoading() {
  return (
    <>
      <Stepper />
      <PageLoading message="Loading your collection..." />
    </>
  );
}

