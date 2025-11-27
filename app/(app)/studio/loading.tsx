export default function StudioLoading() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-12 h-12 border-4 border-accent/30 border-t-accent rounded-full animate-spin mb-4" />
        <p className="text-slate-400 text-sm">Loading studio...</p>
      </div>
    </div>
  );
}

