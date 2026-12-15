"use client";
import { useId, useState } from "react";
import { useWriteContract } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import { parseEventLogs } from "viem";
import { MAX_QUESTION_BYTES, POLLIS_ABI, pollisContract } from "@/lib/contract";
import { invalidatePollisQueries } from "@/lib/queries";
import { utf8Length } from "@/lib/utf8";
import { useContractTx } from "@/hooks/useContractTx";
import styles from "../styles/CreatePoll.module.css";

const DURATION_OPTIONS = [
  { label: "1 hour", value: 3600 },
  { label: "1 day", value: 86400 },
  { label: "3 days", value: 259200 },
  { label: "1 week", value: 604800 },
];

type CreatedPoll = { id: number | null; isUnlisted: boolean };

function pollUrl(id: number) {
  // Keep the current path so the link also works when hosted in a sub-folder.
  const { origin, pathname } = window.location;
  return `${origin}${pathname}?poll=${id}`;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API is unavailable on insecure origins / older browsers.
    return false;
  }
}

export default function CreatePoll() {
  const ids = { question: useId(), duration: useId(), counter: useId() };
  const [question, setQuestion] = useState("");
  const [duration, setDuration] = useState(86400);
  const [isUnlisted, setIsUnlisted] = useState(false);
  const [created, setCreated] = useState<CreatedPoll | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  const queryClient = useQueryClient();
  const { writeContractAsync } = useWriteContract();
  const tx = useContractTx();

  const trimmed = question.trim();
  const bytes = utf8Length(trimmed);
  const tooLong = bytes > MAX_QUESTION_BYTES;
  const canSubmit = trimmed.length > 0 && !tooLong && !tx.isBusy;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setCreated(null);
    setCopyState("idle");

    // Snapshot the settings so later toggling doesn't change the result box.
    const submittedUnlisted = isUnlisted;
    const receipt = await tx.run(
      () =>
        writeContractAsync({
          ...pollisContract,
          functionName: "createPoll",
          args: [trimmed, BigInt(duration), submittedUnlisted],
        }),
      () => invalidatePollisQueries(queryClient),
    );
    if (!receipt) return;

    const [event] = parseEventLogs({
      abi: POLLIS_ABI,
      eventName: "PollCreated",
      logs: receipt.logs,
    });
    setCreated({
      id: event ? Number(event.args.pollID) : null,
      isUnlisted: submittedUnlisted,
    });
    setQuestion("");
  };

  const shareUrl =
    created?.id != null && typeof window !== "undefined"
      ? pollUrl(created.id)
      : null;

  const handleCopy = async () => {
    if (!shareUrl) return;
    const ok = await copyText(shareUrl);
    setCopyState(ok ? "copied" : "failed");
    if (ok) setTimeout(() => setCopyState("idle"), 2000);
  };

  return (
    <form className={styles.container} onSubmit={handleCreate} noValidate>
      <h2 className={styles.sectionLabel}>New poll</h2>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={ids.question}>
          Question
        </label>
        <textarea
          id={ids.question}
          className={styles.textarea}
          placeholder="What do you want to ask?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={3}
          aria-describedby={ids.counter}
          aria-invalid={tooLong}
        />
        <span
          id={ids.counter}
          className={`${styles.charCount} ${
            tooLong ? styles.charCountOver : ""
          }`}
          aria-live="polite"
        >
          {bytes}/{MAX_QUESTION_BYTES}
          <span className={styles.srOnly}> bytes used</span>
        </span>
      </div>
      {tooLong && (
        <p className={styles.errorMsg} role="alert">
          Too long — the limit is {MAX_QUESTION_BYTES} bytes (umlauts and emoji
          count as 2–4).
        </p>
      )}

      <fieldset className={styles.field}>
        <legend className={styles.label} id={ids.duration}>
          Duration
        </legend>
        <div className={styles.durationGrid}>
          {DURATION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`${styles.durationBtn} ${
                duration === opt.value ? styles.durationActive : ""
              }`}
              onClick={() => setDuration(opt.value)}
              aria-pressed={duration === opt.value}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={styles.field}>
        <button
          type="button"
          className={`${styles.toggleBtn} ${
            isUnlisted ? styles.toggleActive : ""
          }`}
          onClick={() => setIsUnlisted(!isUnlisted)}
          aria-pressed={isUnlisted}
        >
          <span className={styles.toggleIcon} aria-hidden="true">
            {isUnlisted ? "🔒" : "🌐"}
          </span>
          <span className={styles.toggleText}>
            {isUnlisted
              ? "Unlisted — hidden from the feed, reachable by link. Not secret: all data is public on-chain."
              : "Public — shown in the feed"}
          </span>
        </button>
      </div>

      <button
        type="submit"
        className={styles.submitBtn}
        disabled={!canSubmit}
        aria-busy={tx.isBusy}
      >
        {tx.status === "signing"
          ? "Confirm in wallet…"
          : tx.status === "confirming"
            ? "Creating…"
            : "Create poll"}
      </button>

      {tx.error && (
        <p className={styles.errorMsg} role="alert">
          {tx.error}
        </p>
      )}

      {created && (
        <div className={styles.successBox} role="status">
          <p className={styles.successMsg}>✓ Poll created</p>
          {shareUrl && (
            <div className={styles.linkBox}>
              <p className={styles.linkLabel}>
                {created.isUnlisted ? "Share this link:" : "Direct link:"}
              </p>
              <div className={styles.linkRow}>
                <input
                  className={styles.linkCode}
                  value={shareUrl}
                  readOnly
                  aria-label="Poll link"
                  onFocus={(e) => e.currentTarget.select()}
                />
                <button
                  type="button"
                  className={`${styles.copyBtn} ${
                    copyState === "copied" ? styles.copyBtnSuccess : ""
                  }`}
                  onClick={handleCopy}
                >
                  {copyState === "copied" ? "✓ Copied" : "Copy"}
                </button>
              </div>
              {copyState === "failed" && (
                <p className={styles.linkHint} role="alert">
                  Couldn&apos;t copy automatically — select the link and copy it
                  manually.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </form>
  );
}
