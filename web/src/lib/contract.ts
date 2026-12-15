import { isAddress, type Address } from "viem";
import { IS_LOCAL_CHAIN, TARGET_CHAIN } from "./chain";
import { pollisAbi } from "./pollisAbi";

// First contract deployed by the default Hardhat account — only valid locally.
const LOCAL_DEFAULT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

const address =
  process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ||
  (IS_LOCAL_CHAIN ? LOCAL_DEFAULT_ADDRESS : undefined);

if (!address || !isAddress(address)) {
  throw new Error(
    `NEXT_PUBLIC_CONTRACT_ADDRESS must be set to the Pollis address on ${
      TARGET_CHAIN.name
    } (got "${address ?? ""}").`,
  );
}

export const POLLIS_ADDRESS: Address = address;
export const POLLIS_ABI = pollisAbi;
export const POLLIS_CHAIN_ID = TARGET_CHAIN.id;

/** Must match the `require` in Pollis.sol — the contract counts UTF-8 bytes. */
export const MAX_QUESTION_BYTES = 200;

export type Poll = {
  pollID: number;
  question: string;
  votesYes: bigint;
  votesNo: bigint;
  creator: Address;
  endsAt: bigint;
  isUnlisted: boolean;
};

/** Shared base for every read/write against the Pollis contract. */
export const pollisContract = {
  address: POLLIS_ADDRESS,
  abi: POLLIS_ABI,
  chainId: POLLIS_CHAIN_ID,
} as const;
