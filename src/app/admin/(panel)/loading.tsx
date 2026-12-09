/** Shown instantly while an admin page loads its data (automatic Suspense boundary from Next.js). */
export default function AdminPageLoading() {
  return (
    <div aria-busy="true" aria-label="Memuat" className="space-y-4">
      <div className="h-12 w-64 animate-pulse rounded-xl bg-paper-line" />
      <div className="h-40 animate-pulse rounded-2xl bg-white" />
      <div className="h-40 animate-pulse rounded-2xl bg-white" />
    </div>
  );
}
