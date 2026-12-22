import Image from "next/image";
import { SignInForm } from "@/app/components/auth/SignInForm";

const features = [
  {
    label: "Secure access",
    description: "Role-based protection",
    icon: "M12 2 4 5v6c0 5.1 3.4 9.8 8 11 4.6-1.2 8-5.9 8-11V5l-8-3Zm0 2.2 6 2.2v4.4c0 4-2.5 7.8-6 9-3.5-1.2-6-5-6-9V6.4l6-2.2Zm-1 11.1-3-3 1.4-1.4 1.6 1.6 3.6-3.6L16 10l-5 5.3Z",
  },
  {
    label: "Clear approvals",
    description: "Every decision tracked",
    icon: "M9 2h6a2 2 0 0 1 2 2v1h2v17H5V5h2V4a2 2 0 0 1 2-2Zm1 2v2h4V4h-4Zm-3 3v13h10V7H7Zm2 9.2 2-2 1.4 1.4 3.6-3.7 1.4 1.4-5 5-3.4-3.1Z",
  },
  {
    label: "Live dispatch",
    description: "Progress at a glance",
    icon: "M3 5h11v10H3V5Zm2 2v6h7V7H5Zm9 2h3l4 4v2h-7V9Zm2.5 5.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Zm-10 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z",
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f4f7f5] text-[#28231f]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_12%,rgba(20,117,67,0.12),transparent_26%),radial-gradient(circle_at_78%_82%,rgba(189,32,39,0.05),transparent_28%),linear-gradient(135deg,rgba(183,119,62,0.04),transparent_55%)]" />

      <div className="relative grid min-h-screen lg:grid-cols-[1.08fr_0.92fr]">
        <section className="hidden flex-col justify-between px-12 py-10 lg:flex xl:px-20 xl:py-14">
          <div className="flex items-center gap-3">
            <Image
              className="rounded-2xl border border-[#b7773e]/20 bg-white p-1 shadow-[0_10px_30px_-12px_rgba(92,54,28,0.35)]"
              src="/logo.jpg"
              alt="Grainpure"
              width={58}
              height={58}
              priority
            />
            <div>
              <p className="text-lg font-bold tracking-tight">Grainpure</p>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#147543]">
                Order management
              </p>
            </div>
          </div>

          <div className="max-w-[580px] py-12">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#147543]/15 bg-white/75 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#147543] shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-[#bd2027] shadow-[0_0_0_4px_rgba(189,32,39,0.10)]" />
              Operational workspace
            </p>
            <h1 className="max-w-lg text-5xl font-semibold leading-[1.08] tracking-[-0.04em] xl:text-6xl">
              From order to delivery, clearly managed.
            </h1>
            <p className="mt-6 max-w-[500px] text-lg leading-8 text-[#665f55]">
              A focused portal for Grainpure teams to manage customers, approvals, dispatches, and
              operational history.
            </p>

            <div className="mt-9 grid max-w-[580px] grid-cols-3 gap-3">
              {features.map((feature, index) => (
                <div
                  key={feature.label}
                  className={`group min-h-[136px] rounded-2xl border p-4 shadow-[0_14px_35px_-22px_rgba(91,55,30,0.55)] backdrop-blur transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(91,55,30,0.42)] ${
                    index === 0
                      ? "border-[#147543]/15 bg-[#147543] text-white"
                      : index === 1
                        ? "border-[#bd2027]/15 bg-white/85 text-[#28231f]"
                        : "border-[#b7773e]/20 bg-[#d6a45d]/20 text-[#28231f]"
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      index === 0
                        ? "bg-white/15 text-white"
                        : index === 1
                          ? "bg-[#bd2027] text-white shadow-[0_8px_18px_-8px_rgba(189,32,39,0.55)]"
                          : "bg-[#a86b38] text-white shadow-[0_8px_18px_-8px_rgba(168,107,56,0.55)]"
                    }`}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
                      <path fill="currentColor" d={feature.icon} />
                    </svg>
                  </div>
                  <p className="mt-4 text-sm font-bold">{feature.label}</p>
                  <p className={`mt-1 text-xs ${index === 0 ? "text-white/75" : "text-[#756e63]"}`}>
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs font-medium text-[#81796d]">
            © 2026 Grainpure. Secure operations portal.
          </p>
        </section>

        <section className="flex min-h-screen items-center justify-center p-5 sm:p-8 lg:border-l lg:border-[#b7773e]/10 lg:bg-white/40 lg:backdrop-blur-sm">
          <div className="w-full max-w-[440px]">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <Image
                className="rounded-xl border border-[#b7773e]/15"
                src="/logo.jpg"
                alt="Grainpure"
                width={52}
                height={52}
                priority
              />
              <div>
                <p className="font-bold">Grainpure</p>
                <p className="text-xs text-[#81796d]">Order management</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#dce5df] bg-white/96 p-6 shadow-[0_24px_70px_-36px_rgba(31,44,37,0.45)] backdrop-blur sm:p-9">
              <div>
                <p className="text-sm font-bold text-[#147543]">Welcome back</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.035em]">
                  Sign in to your account
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#81796d]">
                  Continue to your role-specific Grainpure workspace.
                </p>
              </div>
              <SignInForm />
            </div>

            <p className="mt-5 text-center text-xs text-[#81796d]">
              Authorized personnel only · Protected by secure session authentication
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
