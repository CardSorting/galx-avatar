import { PageLoading } from '@/components/ui/LoadingSpinner';
import { Stepper } from '@/components/ui/Stepper';

export default function EditorLoading() {
  return (
    <>
      <Stepper />
      <PageLoading message="Loading editor..." />
    </>
  );
}

