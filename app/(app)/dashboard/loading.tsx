export default function DashboardLoading() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="space-y-8">
        {/* Hero skeleton */}
        <div className="relative overflow-hidden mb-10 rounded-3xl border border-white/[0.08] glass-strong px-6 py-8 md:px-10 md:py-10">
          <div className="space-y-4">
            <div className="h-8 w-48 bg-white/10 rounded-lg animate-pulse" />
            <div className="h-12 w-96 bg-white/10 rounded-lg animate-pulse" />
            <div className="h-6 w-64 bg-white/10 rounded-lg animate-pulse" />
          </div>
        </div>

        {/* Quick actions skeleton */}
        <div className="grid lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-white/5 rounded-2xl animate-pulse" />
          ))}
        </div>

        {/* Stats skeleton */}
        <div className="grid md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-48 bg-white/5 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}

