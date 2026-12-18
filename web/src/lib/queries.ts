import type { Query, QueryClient } from "@tanstack/react-query";
import { POLLIS_ADDRESS } from "./contract";

const target = POLLIS_ADDRESS.toLowerCase();
const isTarget = (addr: unknown) =>
  typeof addr === "string" && addr.toLowerCase() === target;

/** True for wagmi read queries that hit the Pollis contract. */
function isPollisQuery(query: Query): boolean {
  const [kind, params] = query.queryKey as [
    unknown,
    { address?: unknown; contracts?: { address?: unknown }[] } | undefined,
  ];
  if (kind === "readContract") return isTarget(params?.address);
  if (kind === "readContracts")
    return !!params?.contracts?.some((c) => isTarget(c.address));
  return false;
}

/** Refetch Pollis data only — leaves wallet, balance and ENS queries alone. */
export function invalidatePollisQueries(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ predicate: isPollisQuery });
}
