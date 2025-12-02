export default function ExploreLoading() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="h-12 w-64 bg-white/10 rounded-lg animate-pulse" />
        
        {/* Filters skeleton */}
        <div className="h-16 bg-white/5 rounded-xl animate-pulse" />
        
        {/* Grid skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(16)].map((_, i) => (
            <div key={i} className="aspect-square bg-white/5 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}

