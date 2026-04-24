export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-10 gap-8">
      <header className="text-center max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight">Asset Forge</h1>
        <p className="text-muted mt-2 text-sm">
          Type a prompt. Get a 3D asset. Powered by ERNIE-Image → Hunyuan3D.
        </p>
      </header>

      <section className="w-full max-w-3xl flex flex-col gap-6">
        <div className="panel p-4 min-h-[120px]">{/* prompt input */}</div>
        <div className="panel p-4 min-h-[80px]">{/* status */}</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="panel p-4 aspect-square">{/* image preview */}</div>
          <div className="panel p-4 aspect-square">{/* 3D preview */}</div>
        </div>
      </section>
    </main>
  );
}
