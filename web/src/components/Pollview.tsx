"use client";
import Link from "next/link";
import { useReadContract } from "wagmi";
import { pollisContract, type Poll } from "@/lib/contract";
import { isRevertError } from "@/lib/errors";
import { usePollisEvents } from "@/hooks/usePollisEvents";
import styles from "../styles/poll.module.css";
import PollDetails from "./PollDetails";

const MAX_POLL_ID = 2 ** 32 - 1; // pollID is a uint32 on-chain

/** Parses the `?poll=` query param; returns null for anything invalid. */
function parsePollId(raw: string): bigint | null {
  if (!/^\d{1,10}$/.test(raw)) return null;
  const id = Number(raw);
  return id <= MAX_POLL_ID ? BigInt(id) : null;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        {children}
        <Link href="/" className={styles.back}>
          ← All polls
        </Link>
      </div>
    </main>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return (
    <p className={styles.error} role="alert">
      {children}
    </p>
  );
}

export default function PollView({ id }: { id: string }) {
  const pollId = parsePollId(id);
  if (pollId === null) {
    return (
      <Shell>
        <Message>Poll not found.</Message>
      </Shell>
    );
  }
  return <PollLoader pollId={pollId} />;
}

function PollLoader({ pollId }: { pollId: bigint }) {
  usePollisEvents();
  const { data, isLoading, error, refetch } = useReadContract({
    ...pollisContract,
    functionName: "getPoll",
    args: [pollId],
    // A revert means "poll does not exist" — retrying won't change that.
    query: { retry: (count, err) => !isRevertError(err) && count < 3 },
  });

  if (isLoading) {
    return (
      <Shell>
        <div
          className={styles.skeletonPoll}
          aria-busy="true"
          aria-label="Loading poll"
        >
          <div className={styles.skeletonLine} />
          <div className={`${styles.skeletonLine} ${styles.skeletonTitle}`} />
          <div className={`${styles.skeletonLine} ${styles.skeletonBar}`} />
        </div>
      </Shell>
    );
  }

  if (error && !isRevertError(error)) {
    return (
      <Shell>
        <Message>
          Couldn&apos;t load this poll — the network didn&apos;t respond.{" "}
          <button
            type="button"
            className={styles.retryBtn}
            onClick={() => void refetch()}
          >
            Try again
          </button>
        </Message>
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell>
        <Message>Poll not found.</Message>
      </Shell>
    );
  }

  return (
    <Shell>
      <PollDetails poll={data as Poll} variant="page" />
    </Shell>
  );
}
