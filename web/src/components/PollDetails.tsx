"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { useAccount, useReadContract, useWriteContract } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import { pollisContract, type Poll } from "@/lib/contract";
import { invalidatePollisQueries } from "@/lib/queries";
import { usePollTiming } from "@/hooks/usePollTiming";
import { useContractTx } from "@/hooks/useContractTx";
import styles from "../styles/PollDetails.module.css";

type Props = {
  poll: Poll;
  /** "card" = compact entry in the feed, "page" = standalone poll page. */
  variant?: "card" | "page";
};

export default function PollDetails({ poll, variant = "card" }: Props) {
  const headingId = useId();
  const isPage = variant === "page";
  const pollId = BigInt(poll.pollID);

  const { address } = useAccount();
  const queryClient = useQueryClient();
  const { writeContractAsync } = useWriteContract();
  const tx = useContractTx();
  const { isEnded, timeLeft } = usePollTiming(poll.endsAt);

  const { data: hasVoted } = useReadContract({
    ...pollisContract,
    functionName: "hasVoted",
    args: address ? [pollId, address] : undefined,
    query: { enabled: !!address },
  });

  // Remember which button was pressed so only that one shows progress.
  const [choice, setChoice] = useState<boolean | null>(null);
  const pendingChoice = tx.isBusy ? choice : null;

  const handleVote = (voteYes: boolean) => {
    setChoice(voteYes);
    void tx.run(
      () =>
        writeContractAsync({
          ...pollisContract,
          functionName: "vote",
          args: [pollId, voteYes],
        }),
      () => invalidatePollisQueries(queryClient),
    );
  };

  const total = poll.votesYes + poll.votesNo;
  const yesPercent =
    total > 0n ? Math.round((Number(poll.votesYes) / Number(total)) * 100) : 0;
  const noPercent = 100 - yesPercent;
  const Heading = isPage ? "h1" : "h2";
  const progressLabel =
    tx.status === "signing" ? "Confirm in wallet…" : "Confirming…";

  return (
    <article
      className={`${styles.poll} ${isPage ? styles.large : styles.card}`}
      aria-labelledby={headingId}
    >
      <div className={styles.meta}>
        <span
          className={`${styles.status} ${
            isEnded ? styles.statusEnded : styles.statusActive
          }`}
        >
          {isEnded ? "Ended" : `Ends ${timeLeft}`}
        </span>
        {poll.isUnlisted && (
          <span className={styles.unlistedBadge}>🔒 Unlisted</span>
        )}
        {isPage ? (
          <span className={styles.pollId}>#{poll.pollID}</span>
        ) : (
          <Link
            href={`/?poll=${poll.pollID}`}
            className={styles.pollId}
            aria-label={`Open poll #${poll.pollID} on its own page`}
          >
            #{poll.pollID}
          </Link>
        )}
      </div>

      <Heading id={headingId} className={styles.question}>
        {poll.question}
      </Heading>

      <div
        className={styles.bar}
        role="img"
        aria-label={
          total > 0n ? `${yesPercent}% Yes, ${noPercent}% No` : "No votes yet"
        }
      >
        {total > 0n && (
          <>
            <div
              className={styles.barYes}
              style={{ width: `${yesPercent}%` }}
            />
            <div className={styles.barNo} style={{ width: `${noPercent}%` }} />
          </>
        )}
      </div>

      <div className={styles.stats} aria-live="polite">
        <span className={styles.statYes}>
          {poll.votesYes.toString()} Yes{total > 0n && ` (${yesPercent}%)`}
        </span>
        <span className={styles.statNo}>
          {poll.votesNo.toString()} No{total > 0n && ` (${noPercent}%)`}
        </span>
      </div>

      {!isEnded && !hasVoted && (
        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.voteBtn} ${styles.voteBtnYes}`}
            onClick={() => handleVote(true)}
            disabled={tx.isBusy}
            aria-busy={tx.isBusy && pendingChoice === true}
          >
            {pendingChoice === true ? progressLabel : "Vote Yes"}
          </button>
          <button
            type="button"
            className={`${styles.voteBtn} ${styles.voteBtnNo}`}
            onClick={() => handleVote(false)}
            disabled={tx.isBusy}
            aria-busy={tx.isBusy && pendingChoice === false}
          >
            {pendingChoice === false ? progressLabel : "Vote No"}
          </button>
        </div>
      )}

      {tx.error && (
        <p className={styles.errorMsg} role="alert">
          {tx.error}
        </p>
      )}

      {hasVoted && <p className={styles.votedMsg}>✓ You voted on this poll</p>}
      {isEnded && <p className={styles.endedMsg}>This poll has ended</p>}
    </article>
  );
}
