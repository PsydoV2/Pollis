#!/usr/bin/env node
// Auto-deploy script: deploys Pollis, exports the ABI to the web app and
// updates web/.env.local with the contract address and chain ID.
// Usage:
//   node scripts/deploy.mjs                    (deploys to a running `npx hardhat node`)
//   node scripts/deploy.mjs --network sepolia  (deploys to Sepolia)
//   node scripts/deploy.mjs --network mainnet  (deploys to mainnet)

import { execSync } from "child_process";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
  statSync,
} from "fs";
import { resolve, join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

// Parse --network argument
const networkArgIdx = process.argv.indexOf("--network");
const network =
  networkArgIdx !== -1 ? process.argv[networkArgIdx + 1] : "localhost";

console.log(`\n Deploying Pollis to network: ${network}\n`);

// Run Hardhat Ignition deployment
execSync(
  `npx hardhat ignition deploy ignition/modules/Pollis.ts --network ${network} --reset`,
  { stdio: "inherit", cwd: ROOT },
);

// Find the deployed_addresses.json — pick the most recently modified chain-* folder
const deploymentsDir = join(ROOT, "ignition", "deployments");

if (!existsSync(deploymentsDir) || readdirSync(deploymentsDir).length === 0) {
  console.error("No deployment found in ignition/deployments/");
  process.exit(1);
}

// Sort by modification time, not by name: "chain-31337" sorts after
// "chain-11155111" alphabetically and would hide a fresh Sepolia deployment.
const chainDir = readdirSync(deploymentsDir)
  .filter((d) => d.startsWith("chain-"))
  .map((d) => ({ d, mtime: statSync(join(deploymentsDir, d)).mtimeMs }))
  .sort((a, b) => a.mtime - b.mtime)
  .at(-1)?.d;

if (!chainDir) {
  console.error("No chain-* folder found in ignition/deployments/");
  process.exit(1);
}

const chainId = chainDir.slice("chain-".length);

const addressesFile = join(deploymentsDir, chainDir, "deployed_addresses.json");

if (!existsSync(addressesFile)) {
  console.error(`deployed_addresses.json not found at: ${addressesFile}`);
  process.exit(1);
}

const addresses = JSON.parse(readFileSync(addressesFile, "utf-8"));
const contractAddress = addresses["PollisModule#Pollis"];

if (!contractAddress) {
  console.error("PollisModule#Pollis not found in deployed_addresses.json");
  console.error("Keys found:", Object.keys(addresses).join(", "));
  process.exit(1);
}

// Keep the frontend's ABI in sync with the deployed contract
execSync("node scripts/export-abi.mjs", { stdio: "inherit", cwd: ROOT });

// Update web/.env.local
const envPath = join(ROOT, "web", ".env.local");
let envContent = existsSync(envPath) ? readFileSync(envPath, "utf-8") : "";

function setEnv(key, value) {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, "m");
  envContent = re.test(envContent)
    ? envContent.replace(re, line)
    : `${envContent.trimEnd()}\n${line}\n`.trimStart();
}

setEnv("NEXT_PUBLIC_CONTRACT_ADDRESS", contractAddress);
setEnv("NEXT_PUBLIC_CHAIN_ID", chainId);

writeFileSync(envPath, envContent, "utf-8");

console.log(`\n Contract deployed at:  ${contractAddress} (chain ${chainId})`);
console.log(` Updated web/.env.local\n`);
