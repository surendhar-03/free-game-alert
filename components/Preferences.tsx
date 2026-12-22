"use client";
import { celebrate, SymbolArt } from "./Effects";
import { motion } from "motion/react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, pushDevice, useData } from "@/lib/client";
import {
  demo,
  stores,
  platforms,
  settings,
  regions,
  channels,
  type Prefs,
} from "@/lib/model";
export default function Preferences({ setup = false }: { setup?: boolean }) {
  const query = useData<Prefs>("settings");
  return query.data ? (
    <Form initial={query.data} setup={setup} />
  ) : query.isError ? (
    <button onClick={() => query.refetch()}>Retry settings</button>
  ) : (
    <p>Loading settings…</p>
  );
}
function Form({ initial, setup }: { initial: Prefs; setup: boolean }) {
  const [p, set] = useState(initial),
    [step, next] = useState(0),
    [busy, wait] = useState(false);
  const client = useQueryClient();
  async function act(fn: () => Promise<void>) {
    wait(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Request failed");
    } finally {
      wait(false);
    }
  }
  async function save() {
    if (!settings.safeParse(p).success)
      throw Error(
        "Enter a numeric Telegram chat ID and a valid discord.com webhook, or leave them empty.",
      );
    const saved = await api<Prefs>("settings", "PATCH", p);
    client.setQueryData(["settings"], saved);
  }
  function toggle(
    key: "email_enabled" | "expiry_reminders" | "digest_enabled",
    name: string,
  ) {
    return (
      <label>
        {name}
        <input
          type="checkbox"
          checked={p[key]}
          onChange={() => set({ ...p, [key]: !p[key] })}
        />
      </label>
    );
  }
  function test(c: (typeof channels.options)[number]) {
    return (
      <button
        key={c}
        disabled={demo}
        onClick={() =>
          act(async () => {
            await save();
            await api("test", "POST", { channel: c });
            toast.success("Test sent");
          })
        }
      >
        Test {c}
      </button>
    );
  }
  return (
    <section className="panel">
      <h1>
        {setup
          ? ["Choose platforms", "Choose channels", "Browser alerts"][step]
          : "Settings"}
      </h1>
      {setup && (
        <>
          <p>Step {step + 1} of 3</p>
          <div className="track">
            <motion.div animate={{ scaleX: (step + 1) / 3 }} />
          </div>
        </>
      )}
      {demo && (
        <p>
          Local demo · Changes stay in this browser. Live delivery is disabled.
          Leave secrets out of demo fields.
        </p>
      )}
      <fieldset disabled={busy}>
        {(!setup || step === 0) && (
          <>
            <h3>Stores</h3>
            {platforms.options.map((k) => (
              <label key={k}>
                {stores[k]}
                <input
                  type="checkbox"
                  checked={p.platforms.includes(k)}
                  onChange={(e) =>
                    set({
                      ...p,
                      platforms: e.target.checked
                        ? [...p.platforms, k]
                        : p.platforms.filter((t) => t !== k),
                    })
                  }
                />
              </label>
            ))}
            <p>Prime Gaming · Coming soon</p>
            <label>
              Region
              <select
                value={p.region}
                onChange={(e) =>
                  set({
                    ...p,
                    region: regions.parse(e.target.value),
                    currency: e.target.value === "US" ? "USD" : "INR",
                  })
                }
              >
                {regions.options
                  .filter((r) => ["US", "IN"].includes(r))
                  .map((r) => (
                    <option key={r}>{r}</option>
                  ))}
              </select>
            </label>
            <label>
              Currency
              <select
                value={p.currency}
                onChange={(e) =>
                  set({
                    ...p,
                    currency: e.target.value === "USD" ? "USD" : "INR",
                  })
                }
              >
                <option>USD</option>
                <option>INR</option>
              </select>
            </label>
            <p>
              Only exact market matches are shown. Demo listings use US / USD.
            </p>
          </>
        )}
        {(!setup || step === 1) && (
          <>
            <h3>Notifications</h3>
            {toggle("email_enabled", "Email alerts")}
            {toggle("expiry_reminders", "Remind me within 48 hours")}
            {toggle("digest_enabled", "Weekly digest")}
            <label>
              Telegram chat ID
              <input
                disabled={demo}
                value={p.telegram_chat_id || ""}
                onChange={(e) =>
                  set({ ...p, telegram_chat_id: e.target.value || null })
                }
              />
            </label>
            <label>
              Discord webhook
              <input
                disabled={demo}
                type="password"
                autoComplete="off"
                value={p.discord_webhook_url || ""}
                onChange={(e) =>
                  set({ ...p, discord_webhook_url: e.target.value || null })
                }
              />
            </label>
            <p>
              Start the Telegram bot first. Clear a destination to stop that
              channel. Tests save these preferences.
            </p>
            <div className="row">
              {test("email")}
              {test("telegram")}
              {test("discord")}
            </div>
            <h3>Quiet hours · UTC</h3>
            <p>Matching hours disable quiet time.</p>
            {(["quiet_start", "quiet_end"] as const).map((k, i) => (
              <label key={k}>
                {i ? "Until" : "From"}
                <select
                  value={p[k]}
                  onChange={(e) => set({ ...p, [k]: Number(e.target.value) })}
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {h}:00
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </>
        )}
        {(!setup || step === 2) && (
          <>
            <h3>Push notifications</h3>
            <div className="row">
              {[true, false].map((enable) => (
                <button
                  disabled={demo}
                  key={String(enable)}
                  onClick={() =>
                    act(async () => {
                      await pushDevice(enable);
                      const saved = await api<Prefs>(
                        "settings",
                        "PATCH",
                        enable ? { push_enabled: true } : {},
                      );
                      set({ ...p, push_enabled: saved.push_enabled });
                      toast.success("Device updated");
                    })
                  }
                >
                  {enable ? "Enable this device" : "Remove device"}
                </button>
              ))}
              {test("push")}
            </div>
            <label>
              Push across devices
              <input
                type="checkbox"
                disabled={demo}
                checked={p.push_enabled}
                onChange={() => set({ ...p, push_enabled: !p.push_enabled })}
              />
            </label>
          </>
        )}
        <div className="row actions">
          {setup && step > 0 && (
            <button onClick={() => next(step - 1)}>Back</button>
          )}
          <button
            className="primary"
            onClick={() =>
              act(async () => {
                if (setup && step < 2) {
                  next(step + 1);
                  return;
                }
                await save();
                toast.success("Preferences saved", {
                  icon: <SymbolArt success />,
                });
                if (setup) {
                  await celebrate();
                  setTimeout(
                    () => location.assign(location.origin + "/deals"),
                    900,
                  );
                }
              })
            }
          >
            {setup ? (step === 2 ? "Finish" : "Continue") : "Save settings"}
          </button>
        </div>
        {!setup && (
          <>
            <h3>Account</h3>
            <div className="row">
              <button
                onClick={() =>
                  act(async () => {
                    if (!demo)
                      return location.assign(location.origin + "/api/export");
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(
                      new Blob([JSON.stringify(await api("export"))]),
                    );
                    a.download = "demo.json";
                    a.click();
                    URL.revokeObjectURL(a.href);
                  })
                }
              >
                Export my data
              </button>
              <button
                className="danger"
                onClick={() => {
                  if (confirm("Permanently delete your data?"))
                    act(async () => {
                      await api("account", "DELETE");
                      location.assign(location.origin + "/");
                    });
                }}
              >
                {demo ? "Reset demo" : "Delete account"}
              </button>
            </div>
          </>
        )}
      </fieldset>
    </section>
  );
}
