export default function Loading({ label = 'Sebentar ya...' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-sm font-bold text-slate-500" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
      {label}
    </div>
  );
}
