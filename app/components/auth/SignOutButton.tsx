"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => void signOut({ redirectTo: "/" })}
      className="rounded-lg border border-[#b7773e]/20 px-3 py-2 text-sm font-bold text-[#665f55] transition hover:border-[#bd2027]/30 hover:bg-[#bd2027]/5 hover:text-[#bd2027] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#147543]"
    >
      Sign out
    </button>
  );
}
