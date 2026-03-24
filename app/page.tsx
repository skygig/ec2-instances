"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ConnectAWS() {
  const router = useRouter();
  const [accessKeyId, setAccessKeyId] = useState("");
  const [secretAccessKey, setSecretAccessKey] = useState("");
  const [region, setRegion] = useState("us-east-1");
  const [showSecret, setShowSecret] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessKeyId || !secretAccessKey) {
      setError("Please provide both Access Key ID and Secret Access Key.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/ec2", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ accessKeyId, secretAccessKey, region }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to connect to AWS");
      }

      // Connectivity successful, store in localStorage
      localStorage.setItem("aws_access_key_id", accessKeyId);
      localStorage.setItem("aws_secret_access_key", secretAccessKey);
      localStorage.setItem("aws_region", region);

      router.push("/ec2");
    } catch (error: unknown) {
      const err = error as Error;
      setError(err.message || "An unexpected error occurred");
      setIsLoading(false);
    }
  };

  return (
    <main className="w-full min-h-screen flex flex-col items-center justify-center p-6 selection:bg-tertiary/10 selection:text-tertiary bg-surface relative z-10">
      <div className="w-full max-w-[440px] flex flex-col items-center">
        {/* Branding Icon (Subtle) */}
        <div className="mb-8 p-3 rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-center">
          <span
            className="material-symbols-outlined text-4xl text-on-background"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            cloud_sync
          </span>
        </div>

        {/* Connection Card */}
        <div className="w-full bg-surface-container-lowest rounded-lg p-10 shadow-[0_20px_50px_rgba(0,0,0,0.06)] border border-outline-variant/10">
          <header className="mb-10 text-center">
            <h1 className="text-[28px] font-bold tracking-tight text-on-background mb-2">
              Connect to AWS
            </h1>
            <p className="text-on-surface-variant text-sm leading-relaxed">
              Enter your IAM credentials to manage your EC2 infrastructure securely.
            </p>
          </header>

          <form className="space-y-6" onSubmit={handleConnect}>
            {error && (
              <div className="p-3 bg-error/10 border border-error/20 text-error text-sm rounded-lg">
                {error}
              </div>
            )}

            {/* Access Key Field */}
            <div className="space-y-2">
              <label
                className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant ml-1"
                htmlFor="access-key"
              >
                Access Key ID
              </label>
              <div className="relative group">
                <input
                  className="w-full h-12 px-4 bg-surface-container-low border border-outline-variant/20 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-on-background/5 focus:border-on-background focus:bg-surface-container-lowest transition-all duration-300 placeholder:text-outline-variant/60"
                  id="access-key"
                  placeholder="AKIA..."
                  type="text"
                  value={accessKeyId}
                  onChange={(e) => setAccessKeyId(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Secret Access Key Field */}
            <div className="space-y-2">
              <label
                className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant ml-1"
                htmlFor="secret-key"
              >
                Secret Access Key
              </label>
              <div className="relative group">
                <input
                  className="w-full h-12 px-4 bg-surface-container-low border border-outline-variant/20 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-on-background/5 focus:border-on-background focus:bg-surface-container-lowest transition-all duration-300 placeholder:text-outline-variant/60 pr-12"
                  id="secret-key"
                  placeholder="••••••••••••••••"
                  type={showSecret ? "text" : "password"}
                  value={secretAccessKey}
                  onChange={(e) => setSecretAccessKey(e.target.value)}
                  disabled={isLoading}
                />
                <button
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  disabled={isLoading}
                >
                  <span className="material-symbols-outlined text-xl">
                    {showSecret ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            {/* Region Selector (Additional UX) */}
            <div className="pt-2">
              <div className="relative">
                <select
                  className="w-full appearance-none px-4 py-3 bg-surface-container-low rounded-xl border border-outline-variant/10 hover:bg-surface-container-high focus:bg-surface-container-lowest focus:ring-2 focus:ring-on-background/5 focus:border-on-background transition-all text-sm font-medium text-on-surface"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  disabled={isLoading}
                >
                  <option value="us-east-1">US East (N. Virginia)</option>
                  <option value="us-east-2">US East (Ohio)</option>
                  <option value="us-west-1">US West (N. California)</option>
                  <option value="us-west-2">US West (Oregon)</option>
                  <option value="eu-central-1">Europe (Frankfurt)</option>
                  <option value="eu-west-1">Europe (Ireland)</option>
                  <option value="eu-west-2">Europe (London)</option>
                  <option value="eu-west-3">Europe (Paris)</option>
                  <option value="sa-east-1">South America (São Paulo)</option>
                  <option value="ap-south-1">Asia Pacific (Mumbai)</option>
                  <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
                  <option value="ap-southeast-2">Asia Pacific (Sydney)</option>
                  <option value="ap-northeast-1">Asia Pacific (Tokyo)</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">
                  <span className="material-symbols-outlined text-lg">unfold_more</span>
                </div>
              </div>
            </div>

            {/* Connect Button */}
            <div className="pt-6">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-14 bg-on-tertiary-fixed text-on-tertiary rounded-full font-bold text-base flex items-center justify-center gap-3 active:scale-[0.98] hover:scale-[1.02] hover:bg-primary-dim disabled:opacity-70 disabled:hover:scale-100 disabled:active:scale-100 transition-all duration-300 shadow-md"
              >
                {isLoading ? (
                  <span className="material-symbols-outlined animate-spin-slow text-xl">
                    progress_activity
                  </span>
                ) : null}
                {isLoading ? "Connecting..." : "Connect"}
              </button>
            </div>
          </form>

          {/* Bottom Actions */}
          <footer className="mt-8 flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 pt-2">
              <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
              <span className="text-[10px] font-bold tracking-widest uppercase text-on-surface-variant/60">
                System Operational
              </span>
            </div>
          </footer>
        </div>

        {/* Minimalist Footer Credits */}
        <p className="mt-12 text-[11px] font-medium text-on-surface-variant/40 tracking-tight text-center">
          © 2026 Cloud Management Console.
        </p>
      </div>

      {/* Background Decoration (Subtle Glass Circles) */}
      <div className="absolute -z-10 top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-tertiary/5 rounded-full blur-[100px]"></div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-primary/5 rounded-full blur-[100px]"></div>
      </div>
    </main>
  );
}
