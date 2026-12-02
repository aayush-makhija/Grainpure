import Image from "next/image";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="flex w-full max-w-xl flex-col items-center text-center">
        <Image
          className="mx-auto"
          src="/logo.jpg"
          alt="Grainpure"
          width={180}
          height={180}
          priority
        />
        <div className="mt-8 flex flex-col items-center gap-3">
          <h1 className="text-3xl font-semibold">Grainpure Order Portal</h1>
          <p className="max-w-md text-slate-600">
            Application setup is ready for feature implementation.
          </p>
        </div>
      </section>
    </main>
  );
}
