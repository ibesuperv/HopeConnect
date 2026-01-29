import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const abiPath = path.join(__dirname, "abi", "DonationWorkflowABI.json");
const artifact = JSON.parse(fs.readFileSync(abiPath, "utf8"));

const provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL);

const wallet = new ethers.Wallet(
  process.env.BLOCKCHAIN_PRIVATE_KEY,
  provider
);

const donationContract = new ethers.Contract(
  process.env.DONATION_CONTRACT_ADDRESS,
  artifact.abi,
  wallet
);

export async function createDonationOnChain(donationId, amount) {
  const tx = await donationContract.createDonation(donationId, amount);
  await tx.wait();
  return tx;
}

export async function approveDonationOnChain(donationId) {
  const tx = await donationContract.approveDonation(donationId);
  await tx.wait();
  return tx;
}

export async function disburseDonationOnChain(donationId) {
  const tx = await donationContract.disburseDonation(donationId);
  await tx.wait();
  return tx;
}

export async function getDonationStatusOnChain(donationId) {
  return donationContract.getStatus(donationId);
}

export async function anchorReceiptHashOnChain(disbursementId, hashRoot) {
  const tx = await donationContract.anchorReceiptHash(disbursementId, hashRoot);
  const receipt = await tx.wait();
  return receipt;
}

export async function getReceiptHashOnChain(disbursementId) {
  const [hashRoot, timestamp] =
    await donationContract.getReceiptHash(disbursementId);
  return { hashRoot, timestamp };
}
