"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { loginAction } from "@/server/actions/auth";
import { FormAlert, FormField } from "@/components/ui/FormField";

type Challenge = { token: string; nonce: string };

async function solve(token: string, bits: number, signal: { cancelled: boolean }): Promise<string | null> {
  // The challenge string is inside the signed token; read it without verifying (the server verifies).
  const c = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).c as string;
  const enc = new TextEncoder();
  for (let nonce = 0; ; nonce++) {
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(`${c}:${nonce}`)));
    let n = 0;
    for (const byte of h) { if (byte === 0) { n += 8; continue; } n += Math.clz32(byte) - 24; break; }
    if (n >= bits) return String(nonce);
    if (nonce % 2000 === 0) { await new Promise((r) => setTimeout(r)); if (signal.cancelled) return null; }
  }
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [failed, setFailed] = useState(false);
  const run = useRef({ cancelled: false });

  const prepare = useCallback(async () => {
    run.current.cancelled = true;
    const mine = (run.current = { cancelled: false });
    setChallenge(null); setFailed(false);
    try {
      const r = await fetch("/api/auth/challenge", { cache: "no-store" });
      if (!r.ok) throw new Error();
      const { token, bits } = await r.json();
      const nonce = await solve(token, bits, mine);
      if (nonce !== null && !mine.cancelled) setChallenge({ token, nonce });
    } catch { if (!mine.cancelled) setFailed(true); }
  }, []);

  useEffect(() => { void prepare(); return () => { run.current.cancelled = true; }; }, [prepare]);
  // Each attempt needs a fresh puzzle.
  useEffect(() => { if (state) void prepare(); }, [state, prepare]);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate autoComplete="on">
      <input type="hidden" name="next" value={next ?? ""} />
      <input type="hidden" name="pow_token" value={challenge?.token ?? ""} />
      <input type="hidden" name="pow_nonce" value={challenge?.nonce ?? ""} />
      {/* Honeypot: invisible to people and assistive tech; bots that fill every field give themselves away. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <FormAlert message={state?.error} />
      <FormField id="email" label="Official email address" error={state?.fieldErrors?.email}>
        <input id="email" name="email" type="email" autoComplete="username" required className="field"
          aria-describedby={state?.fieldErrors?.email ? "email-error" : undefined} />
      </FormField>
      <FormField id="password" label="Password" error={state?.fieldErrors?.password}>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field"
          aria-describedby={state?.fieldErrors?.password ? "password-error" : undefined} />
      </FormField>
      <button type="submit" disabled={pending || !challenge} className="btn-primary mt-1 w-full py-2.5">
        {pending ? "Signing in…" : challenge ? "Sign in" : failed ? "Reload the page to sign in" : "Preparing secure sign-in…"}
      </button>
    </form>
  );
}
