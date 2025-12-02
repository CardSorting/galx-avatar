export default function CreateLoading() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="h-10 w-48 bg-white/10 rounded-lg animate-pulse" />
        
        {/* Form skeleton */}
        <div className="space-y-4">
          <div className="h-32 bg-white/5 rounded-xl animate-pulse" />
          <div className="h-12 bg-white/5 rounded-xl animate-pulse" />
          <div className="h-12 bg-white/5 rounded-xl animate-pulse" />
        </div>
      </div>
    </div>
  );
}

