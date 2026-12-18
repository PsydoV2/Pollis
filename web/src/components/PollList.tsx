"use client";
import { useMemo, useState } from "react";
import { useReadContract, useReadContracts } from "wagmi";
import { keepPreviousData } from "@tanstack/react-query";
import { pollisContract, type Poll } from "@/lib/contract";
import styles from "../styles/PollList.module.css";
import PollDetails from "./PollDetails";
import PollSkeleton from "./PollSkeleton";

const PAGE_SIZE = 10;
/** Polls fetched per eth_call. */
const FETCH_BATCH = 50;

export default function PollList() {
  const [page, setPage] = useState(0);

  const {
    data: pollCount,
    isError: countError,
    refetch: refetchCount,
  } = useReadContract({ ...pollisContract, functionName: "getPollCount" });

  const count = Number(pollCount ?? 0n);

  // The contract has no index of public polls, so unlisted polls can only be
  // filtered out client-side. Load all polls in batches, then paginate the
  // public ones — this keeps every page full and the page count correct.
  const batchCalls = useMemo(() => {
    const calls = [];
    for (let from = 0; from < count; from += FETCH_BATCH) {
      calls.push({
        ...pollisContract,
        functionName: "getPollsBatch",
        args: [BigInt(from), BigInt(Math.min(FETCH_BATCH, count - from))],
      } as const);
    }
    return calls;
  }, [count]);

  const {
    data: batches,
    isError: batchError,
    refetch: refetchBatches,
  } = useReadContracts({
    contracts: batchCalls,
    allowFailure: false,
    // Keep showing the old list while a newly created poll is loaded.
    query: { enabled: count > 0, placeholderData: keepPreviousData },
  });

  const publicPolls = useMemo(() => {
    const all = (batches ?? []).flat() as readonly Poll[];
    return all.filter((p) => !p.isUnlisted).reverse();
  }, [batches]);

  const totalPages = Math.max(1, Math.ceil(publicPolls.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const visible = publicPolls.slice(
    currentPage * PAGE_SIZE,
    (currentPage + 1) * PAGE_SIZE,
  );

  if (countError || batchError) {
    return (
      <div className={styles.empty} role="alert">
        <p className={styles.emptyTitle}>Couldn&apos;t load polls</p>
        <p className={styles.emptyText}>
          The network didn&apos;t respond.{" "}
          <button
            type="button"
            className={styles.retryBtn}
            onClick={() => {
              void refetchCount();
              void refetchBatches();
            }}
          >
            Try again
          </button>
        </p>
      </div>
    );
  }

  const isLoading = pollCount === undefined || (count > 0 && !batches);
  if (isLoading) {
    return (
      <div className={styles.list} aria-busy="true" aria-label="Loading polls">
        {[0, 1, 2].map((i) => (
          <PollSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (publicPolls.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyTitle}>No public polls yet</p>
        <p className={styles.emptyText}>
          Use the form to create the first one.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      <h2 className={styles.sectionLabel}>
        {publicPolls.length} public poll{publicPolls.length !== 1 ? "s" : ""}
      </h2>

      {visible.map((poll) => (
        <PollDetails key={poll.pollID} poll={poll} />
      ))}

      {totalPages > 1 && (
        <nav className={styles.pagination} aria-label="Poll pages">
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setPage(currentPage - 1)}
            disabled={currentPage === 0}
            aria-label="Previous page"
          >
            ← Prev
          </button>
          <span className={styles.pageInfo} aria-live="polite">
            Page {currentPage + 1} of {totalPages}
          </span>
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => setPage(currentPage + 1)}
            disabled={currentPage >= totalPages - 1}
            aria-label="Next page"
          >
            Next →
          </button>
        </nav>
      )}
    </div>
  );
}
