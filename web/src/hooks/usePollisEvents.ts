"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useWatchContractEvent } from "wagmi";
import { pollisContract } from "@/lib/contract";
import { invalidatePollisQueries } from "@/lib/queries";

/**
 * Refreshes Pollis reads when someone else creates a poll or votes.
 * WebSocket subscription on Hardhat, log polling on HTTP transports.
 */
export function usePollisEvents() {
  const queryClient = useQueryClient();
  const onLogs = () => void invalidatePollisQueries(queryClient);

  useWatchContractEvent({
    ...pollisContract,
    eventName: "PollCreated",
    onLogs,
  });
  useWatchContractEvent({ ...pollisContract, eventName: "Vote", onLogs });
}
