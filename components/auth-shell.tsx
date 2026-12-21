// Centered card with the Collab Commons mark, for the signed-out pages reached from
// email links (confirm email, reset password).
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-moss text-sm font-bold text-white">CC</div>
        <div>
          <p className="text-sm font-semibold text-ink">Collab Commons</p>
          <p className="text-xs text-ink/60">Interdisciplinary project discovery</p>
        </div>
      </div>
      <section className="rounded-lg border border-ink/10 bg-white/90 p-6 shadow-soft">{children}</section>
    </main>
  );
}
