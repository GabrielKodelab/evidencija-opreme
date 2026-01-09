export default function Loading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-pulse">
          {/* Header skeleton */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-6">
            <div className="h-8 bg-blue-500/50 rounded w-64 mb-2"></div>
            <div className="h-4 bg-blue-500/50 rounded w-96"></div>
          </div>
          {/* Content skeleton */}
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4 border-b border-slate-200">
                <div className="h-5 bg-slate-200 rounded w-32"></div>
                <div className="md:col-span-2 h-5 bg-slate-200 rounded w-48"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

