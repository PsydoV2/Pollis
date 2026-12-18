"use client";
import { useState } from "react";
import { useAccount, useConfig, useSwitchChain } from "wagmi";
import { waitForTransactionReceipt } from "wagmi/actions";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import type { Hash, TransactionReceipt } from "viem";
import { POLLIS_CHAIN_ID } from "@/lib/contract";
import { formatTxError } from "@/lib/errors";

export type TxStatus = "idle" | "signing" | "confirming";

/**
 * Runs a contract write end to end: makes sure a wallet is connected and on
 * the right chain, sends the tx, waits for the receipt and reports a readable
 * error. `onConfirmed` runs (and is awaited) while the status is still busy.
 * Returns the receipt on success, null otherwise.
 */
export function useContractTx() {
  const config = useConfig();
  const { isConnected, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { openConnectModal } = useConnectModal();
  const [status, setStatus] = useState<TxStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const run = async (
    send: () => Promise<Hash>,
    onConfirmed?: (receipt: TransactionReceipt) => unknown,
  ): Promise<TransactionReceipt | null> => {
    if (status !== "idle") return null;
    setError(null);

    if (!isConnected) {
      openConnectModal?.();
      return null;
    }

    try {
      setStatus("signing");
      if (chainId !== POLLIS_CHAIN_ID) {
        await switchChainAsync({ chainId: POLLIS_CHAIN_ID });
      }
      const hash = await send();
      setStatus("confirming");
      const receipt = await waitForTransactionReceipt(config, {
        hash,
        chainId: POLLIS_CHAIN_ID,
      });
      if (receipt.status !== "success") {
        throw new Error("Transaction reverted.");
      }
      // Runs before status returns to idle, so the UI never flashes stale state.
      await onConfirmed?.(receipt);
      return receipt;
    } catch (err) {
      setError(formatTxError(err));
      return null;
    } finally {
      setStatus("idle");
    }
  };

  return { run, status, isBusy: status !== "idle", error };
}
