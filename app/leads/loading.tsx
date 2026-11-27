export default function LeadsLoading() {
  return (
    <div className="space-y-3 animate-pulse font-sans">
      {/* Action Bar Skeleton */}
      <div className="bg-white rounded border border-slate-200 px-4 py-2.5 h-12 flex items-center justify-between">
        <div className="h-4 w-32 bg-slate-200 rounded" />
        <div className="flex items-center gap-2">
          <div className="h-7 w-36 bg-slate-200 rounded" />
          <div className="h-7 w-24 bg-slate-200 rounded" />
        </div>
      </div>

      {/* Table Skeleton */}
      <div className="bg-white rounded border border-slate-200 h-96 p-4 space-y-3">
        <div className="h-8 w-full bg-[#f8f9fb] border-b border-slate-200 rounded" />
        <div className="h-10 w-full bg-slate-50 rounded" />
        <div className="h-10 w-full bg-slate-50 rounded" />
        <div className="h-10 w-full bg-slate-50 rounded" />
        <div className="h-10 w-full bg-slate-50 rounded" />
      </div>
    </div>
  );
}
