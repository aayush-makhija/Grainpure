"use client";

import { FailureState } from "@/app/components/feedback/States";

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="mx-auto grid min-h-screen max-w-3xl content-center gap-5 px-4 py-10 sm:px-8">
      <FailureState
        title="This page could not be loaded"
        description="Your work has not been changed. Try loading the page again."
      />
      <button
        type="button"
        onClick={() => retry()}
        className="w-fit rounded-lg bg-[#176b47] px-5 py-3 font-bold text-white hover:bg-[#105536] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b47]"
      >
        Try again
      </button>
    </main>
  );
}
