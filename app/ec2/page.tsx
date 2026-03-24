"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type EC2Instance = {
  id: string;
  name: string;
  state: string;
  ipAddress: string;
  type: string;
  launchTime: string;
};

function formatUptime(launchTimeStr: string | undefined, state: string) {
  if (state !== "running" || !launchTimeStr) return "Offline";
  const launchTime = new Date(launchTimeStr);
  const now = new Date();
  const diffMs = now.getTime() - launchTime.getTime();

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days > 0) {
    return `${days} days, ${hours} hrs`;
  }
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) {
    return `${hours} hrs, ${mins} mins`;
  }
  return `${mins} mins`;
}

export default function EC2Dashboard() {
  const router = useRouter();
  const [instances, setInstances] = useState<EC2Instance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  const getCredentials = () => {
    if (typeof window === "undefined") return {};
    return {
      accessKeyId: localStorage.getItem("aws_access_key_id"),
      secretAccessKey: localStorage.getItem("aws_secret_access_key"),
      region: localStorage.getItem("aws_region"),
    };
  };

  const fetchInstances = async () => {
    const creds = getCredentials();
    if (!creds.accessKeyId || !creds.secretAccessKey) {
      router.push("/");
      return;
    }

    try {
      const response = await fetch("/api/ec2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(creds),
      });



      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          router.push("/");
        }
        throw new Error("Failed to fetch instances");
      }

      const data = await response.json();

      console.log("Data :", data)
      setInstances(data.instances);
      setError(null);
    } catch (error: unknown) {
      const err = error as Error;
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInstances();
    const interval = setInterval(fetchInstances, 15000); // 15s refresh
    return () => clearInterval(interval);
  }, []);

  const handleDisconnect = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("aws_access_key_id");
      localStorage.removeItem("aws_secret_access_key");
      localStorage.removeItem("aws_region");
    }
    router.push("/");
  };

  const handleStateChange = async (instanceId: string, action: "start" | "stop") => {
    setActionLoading((prev) => ({ ...prev, [instanceId]: true }));
    try {
      const response = await fetch("/api/ec2/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...getCredentials(), instanceId, action }),
      });

      if (!response.ok) throw new Error(`Failed to ${action} instance`);

      await fetchInstances();
    } catch (error: unknown) {
      const err = error as Error;
      alert(err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [instanceId]: false }));
    }
  };

  const runningCount = instances.filter(i => i.state === 'running').length;
  const stoppedCount = instances.length - runningCount;

  if (loading && instances.length === 0) {
    return (
      <div className="flex justify-center items-center h-screen bg-surface">
        <span className="material-symbols-outlined animate-spin-slow text-4xl text-primary">progress_activity</span>
      </div>
    );
  }

  return (
    <div className="bg-surface font-body text-on-background min-h-screen">
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 w-full z-50 bg-surface/80 glass-header shadow-sm border-b border-outline-variant/10">
        <div className="flex items-center justify-between px-6 h-16 w-full max-w-7xl mx-auto">
          <div className="flex items-center gap-8">
            <span className="text-lg font-bold tracking-tighter text-on-background">EC2 Instances</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleDisconnect}
              className="text-sm font-medium text-on-background hover:text-primary transition-colors px-4 py-2"
            >
              Disconnect
            </button>
            <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center ring-2 ring-surface-container-lowest overflow-hidden">
              <span className="material-symbols-outlined text-on-surface-variant text-base">person</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="pt-24 px-6 pb-24 max-w-7xl mx-auto">
        {/* Dashboard Header */}
        <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-on-background mb-2">Instance Overview</h1>
            <p className="text-on-surface-variant max-w-lg leading-relaxed text-sm">
              Manage your cloud infrastructure with precision. Showing active deployments. {error && <span className="text-error font-medium block mt-1">Error: {error}</span>}
            </p>
          </div>
          <div className="flex gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-surface-container-low rounded-full text-sm font-medium">
              <span className="w-2 h-2 bg-tertiary rounded-full pulse-dot"></span>
              <span className="text-on-surface">{runningCount} Running</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-surface-container-low rounded-full text-sm font-medium">
              <span className="w-2 h-2 bg-outline rounded-full"></span>
              <span className="text-on-surface">{stoppedCount} Stopped</span>
            </div>
          </div>
        </header>

        {/* Instance Cards Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {instances.map((instance) => {
            const isRunning = instance.state === 'running';
            const isPending = instance.state === 'pending' || instance.state === 'stopping';
            const isStopped = instance.state === 'stopped';
            const isActionLoading = actionLoading[instance.id];

            return (
              <div
                key={instance.id}
                className={`bg-surface-container-lowest rounded-lg p-6 shadow-sm border border-outline-variant/15 hover:shadow-md transition-shadow group ${!isRunning && !isPending ? 'opacity-60 hover:opacity-100' : ''}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-surface-container flex items-center justify-center rounded-xl">
                      <span className="material-symbols-outlined text-on-surface-variant">
                        {isRunning ? 'dns' : isStopped ? 'settings_backup_restore' : 'sync'}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-bold text-on-background truncate max-w-[200px]" title={instance.name}>
                        {instance.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-tertiary pulse-dot' : isPending ? 'bg-primary animate-pulse' : 'bg-outline'}`}></span>
                        <span className={`text-xs font-medium ${isRunning ? 'text-tertiary' : 'text-on-surface-variant'}`}>
                          {instance.state.charAt(0).toUpperCase() + instance.state.slice(1)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-outline-variant opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">more_vert</span>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-on-surface-variant">IP Address</span>
                    <code className="text-xs font-mono bg-surface-container px-2 py-0.5 rounded text-on-surface">
                      {instance.ipAddress}
                    </code>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-on-surface-variant">Config</span>
                    <span className="text-xs font-medium text-on-surface">{instance.type}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-on-surface-variant">Uptime</span>
                    <span className="text-xs font-medium text-on-surface">
                      {formatUptime(instance.launchTime, instance.state)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-outline-variant/10 mt-2">
                  {isRunning ? (
                    <button
                      onClick={() => handleStateChange(instance.id, "stop")}
                      disabled={isActionLoading || isPending}
                      className="w-full text-sm font-bold cursor-pointer text-error bg-error/10 border border-error/20 py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-error/20 transition-all disabled:opacity-50"
                    >
                      {isActionLoading ? (
                        <span className="material-symbols-outlined animate-spin-slow text-lg">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined text-lg">stop_circle</span>
                      )}
                      Stop Instance
                    </button>
                  ) : isStopped ? (
                    <button
                      onClick={() => handleStateChange(instance.id, "start")}
                      disabled={isActionLoading || isPending}
                      className="w-full text-sm font-bold cursor-pointer text-on-tertiary bg-tertiary border border-tertiary-dim shadow-sm py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-tertiary-dim transition-all disabled:opacity-50"
                    >
                      {isActionLoading ? (
                        <span className="material-symbols-outlined animate-spin-slow text-lg">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined text-lg">play_circle</span>
                      )}
                      Start Instance
                    </button>
                  ) : (
                    <div className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-primary bg-primary/5 border border-primary/10 text-sm font-bold opacity-80">
                      <span className="material-symbols-outlined animate-spin-slow text-lg">sync</span>
                      Transitioning...
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {instances.length === 0 && !loading && !error && (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-outline-variant/20 rounded-xl">
              <span className="material-symbols-outlined text-4xl text-outline-variant mb-2">cloud_off</span>
              <h3 className="text-lg font-medium text-on-background">No instances found</h3>
              <p className="text-sm text-on-surface-variant mt-1">Check your region or launch a new EC2 instance.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
