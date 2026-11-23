"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJson } from "@/lib/client";
import type { FormResult } from "@/lib/types";

export default function GalleryAdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setStatus(null);

    const result = await postJson<FormResult>("/api/gallery/admin/login", {
      password: data.get("password"),
    });
    setPending(false);

    if (result.ok && result.data.ok) {
      setStatus({ type: "success", message: result.data.message });
      form.reset();
      router.refresh();
      return;
    }
    setStatus({ type: "error", message: result.data.message });
  }

  return (
    <div className="admin-login-wrap">
      <div className="form-card admin-login-card">
        <span className="eyebrow">PRIVATE AREA</span>
        <h2>Gallery admin sign in</h2>
        <p className="form-intro">
          Sign in to publish training photos to the public academy gallery.
        </p>
        {!configured ? (
          <div className="form-status is-error">
            Gallery admin access is not configured yet. Add <code>GALLERY_ADMIN_PASSWORD</code> and{" "}
            <code>GALLERY_SESSION_SECRET</code> to the environment, then reload this page.
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="gallery-admin-password">Admin password</label>
              <input
                id="gallery-admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your gallery admin password"
                required
              />
            </div>
            <button type="submit" className="auth-submit" disabled={pending}>
              {pending ? "Signing in…" : "Sign in"}
            </button>
            {status ? (
              <p className={`form-status is-${status.type}`} role={status.type === "error" ? "alert" : "status"}>
                {status.message}
              </p>
            ) : null}
            <p className="auth-note">
              This area is separate from learner accounts. Contact the site owner if you need access.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
