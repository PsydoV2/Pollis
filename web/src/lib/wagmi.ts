import { connectorsForWallets, getDefaultConfig } from "@rainbow-me/rainbowkit";
import { injectedWallet } from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http, webSocket } from "wagmi";
import { IS_LOCAL_CHAIN, TARGET_CHAIN } from "./chain";

const APP_NAME = "Pollis";
const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || undefined;
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;

const chains = [TARGET_CHAIN] as const;

// Local Hardhat node: WebSocket for instant event delivery.
// Public networks: HTTP (custom RPC if configured, else the chain's default).
const transports = {
  [TARGET_CHAIN.id]: IS_LOCAL_CHAIN
    ? webSocket(rpcUrl ?? "ws://127.0.0.1:8545")
    : http(rpcUrl),
};

const shared = {
  chains,
  transports,
  ssr: true,
  pollingInterval: 4_000,
} as const;

if (!projectId && process.env.NODE_ENV !== "production") {
  console.warn(
    "[Pollis] NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID is not set — only browser wallets (e.g. MetaMask) will be offered.",
  );
}

// Without a WalletConnect project ID, fall back to injected wallets only
// instead of shipping a WalletConnect setup that fails at runtime.
export const config = projectId
  ? getDefaultConfig({ appName: APP_NAME, projectId, ...shared })
  : createConfig({
      ...shared,
      connectors: connectorsForWallets(
        [{ groupName: "Installed", wallets: [injectedWallet] }],
        { appName: APP_NAME, projectId: "unused" },
      ),
    });
