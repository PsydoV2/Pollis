"use client";
import { useAccount, useSwitchChain } from "wagmi";
import { TARGET_CHAIN } from "@/lib/chain";
import { formatTxError } from "@/lib/errors";
import styles from "../styles/NetworkBanner.module.css";

/** Warns when the connected wallet is on a different chain than Pollis. */
export default function NetworkBanner() {
  const { isConnected, chainId } = useAccount();
  const { switchChain, isPending, error } = useSwitchChain();

  if (!isConnected || chainId === TARGET_CHAIN.id) return null;

  return (
    <div className={styles.banner} role="alert">
      <div className={styles.inner}>
        <span>
          Your wallet is connected to another network. Pollis runs on{" "}
          <strong>{TARGET_CHAIN.name}</strong>.
          {error && <> ({formatTxError(error)})</>}
        </span>
        <button
          type="button"
          className={styles.switchBtn}
          onClick={() => switchChain({ chainId: TARGET_CHAIN.id })}
          disabled={isPending}
          aria-busy={isPending}
        >
          {isPending ? "Switching…" : `Switch to ${TARGET_CHAIN.name}`}
        </button>
      </div>
    </div>
  );
}
