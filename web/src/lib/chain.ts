import type { Chain } from "viem";
import { hardhat, mainnet, sepolia } from "wagmi/chains";

const SUPPORTED_CHAINS: Record<number, Chain> = {
  [hardhat.id]: hardhat,
  [sepolia.id]: sepolia,
  [mainnet.id]: mainnet,
};

// The app talks to exactly one chain. Defaults: local Hardhat node in dev,
// Sepolia in production builds. Override with NEXT_PUBLIC_CHAIN_ID.
const chainId = Number(
  process.env.NEXT_PUBLIC_CHAIN_ID ??
    (process.env.NODE_ENV === "production" ? sepolia.id : hardhat.id),
);

const chain = SUPPORTED_CHAINS[chainId];
if (!chain) {
  throw new Error(
    `NEXT_PUBLIC_CHAIN_ID=${chainId} is not supported. Use one of: ${Object.keys(
      SUPPORTED_CHAINS,
    ).join(", ")}`,
  );
}

export const TARGET_CHAIN: Chain = chain;
export const IS_LOCAL_CHAIN = chain.id === hardhat.id;
