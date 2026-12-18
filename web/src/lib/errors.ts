type ErrorLike = {
  name?: string;
  code?: number;
  shortMessage?: string;
  message?: string;
  reason?: string;
  cause?: unknown;
};

function walk(err: unknown, fn: (e: ErrorLike) => boolean): ErrorLike | null {
  let current = err as ErrorLike | undefined;
  for (let depth = 0; current && depth < 10; depth++) {
    if (fn(current)) return current;
    current = current.cause as ErrorLike | undefined;
  }
  return null;
}

/** Turns wagmi/viem errors into a short, human-readable sentence. */
export function formatTxError(err: unknown): string {
  if (
    walk(err, (e) => e.code === 4001 || e.name === "UserRejectedRequestError")
  ) {
    return "Transaction cancelled in wallet.";
  }
  if (walk(err, (e) => e.name === "ConnectorNotConnectedError")) {
    return "Connect your wallet first.";
  }
  const revert = walk(err, (e) => e.name === "ContractFunctionRevertedError");
  if (revert?.reason) return revert.reason;

  const withShort = walk(err, (e) => typeof e.shortMessage === "string");
  if (withShort?.shortMessage) return withShort.shortMessage;

  if (err instanceof Error) return err.message.split("\n")[0];
  return "Something went wrong. Please try again.";
}

/** True if a read failed because the contract reverted (e.g. unknown poll). */
export function isRevertError(err: unknown): boolean {
  return !!walk(err, (e) => e.name === "ContractFunctionRevertedError");
}
