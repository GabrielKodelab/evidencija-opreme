export default function Loading() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="w-full space-y-6">
          {/* Header Skeleton */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 animate-pulse">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <div className="h-8 bg-slate-200 rounded w-64 mb-2"></div>
                <div className="h-4 bg-slate-200 rounded w-48"></div>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-8 bg-slate-200 rounded w-32"></div>
                <div className="h-8 bg-slate-200 rounded w-24"></div>
                <div className="h-8 bg-slate-200 rounded w-32"></div>
              </div>
            </div>
          </div>

          {/* Search Bar Skeleton */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 animate-pulse">
            <div className="flex gap-4 items-center">
              <div className="flex-1 h-10 bg-slate-200 rounded-lg"></div>
              <div className="h-10 bg-slate-200 rounded-lg w-32"></div>
            </div>
          </div>

          {/* Table Skeleton */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-pulse">
            <div className="overflow-x-auto">
              <div className="w-full">
                <div className="bg-slate-50 border-b-2 border-slate-300">
                  <div className="flex">
                    <div className="px-8 py-6 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider w-1/4 h-16 bg-slate-100 rounded-tl-xl"></div>
                    <div className="px-8 py-6 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider w-1/4 h-16 bg-slate-100"></div>
                    <div className="px-8 py-6 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider w-1/4 h-16 bg-slate-100"></div>
                    <div className="px-8 py-6 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider w-1/4 h-16 bg-slate-100 rounded-tr-xl"></div>
                  </div>
                </div>
                <div className="divide-y divide-slate-200">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex">
                      <div className="px-8 py-6 text-sm text-slate-700 w-1/4 h-20 bg-slate-50"></div>
                      <div className="px-8 py-6 text-sm text-slate-700 w-1/4 h-20 bg-slate-50"></div>
                      <div className="px-8 py-6 text-sm text-slate-700 w-1/4 h-20 bg-slate-50"></div>
                      <div className="px-8 py-6 text-sm text-slate-700 w-1/4 h-20 bg-slate-50"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Pagination Skeleton */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 animate-pulse">
            <div className="flex justify-between items-center">
              <div className="h-8 bg-slate-200 rounded w-32"></div>
              <div className="h-8 bg-slate-200 rounded w-24"></div>
              <div className="h-8 bg-slate-200 rounded w-32"></div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

