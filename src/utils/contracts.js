import { ethers } from "ethers";

export const FIRM_MGMT_ADDRESS = "0x738b4157fe4f8406432fE818E80526705d2dD8c5";
export const CREDIT_MGMT_ADDRESS = "0x3CF3d191AA2602231f5bf08E3816a21fA2723014";
export const TIER_POOL_MGMT_ADDRESS = "0x0b284D8C4ca87944d5Aede0F9AA03915D00b68Fb";
export const BCT_MGMT_ADDRESS = "0x91D3bC4f6969E0c4f265F2D50cb8E40dd314Ed3E";
export const FCT_TOKEN_ADDRESS = "0x80E8b7Eb8B3f754024D449D139dc8308f55E55Ac";


// --- Token & Dex Addresses ---
export const FCT_ADDRESS = "0x80E8b7Eb8B3f754024D449D139dc8308f55E55Ac";
export const MUSDT_ADDRESS = "0xE530a032DB0c1b2Abccea2Cd677dde6eB04e7459"; // mUSDC token

// Uniswap V2 Addresses (Sepolia)
export const UNI_ROUTER_ADDRESS = "0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008"; 
export const UNI_FACTORY_ADDRESS = "0x7E0987E5b3a30e3f2828572Bb659A548460a3003"; 

// Direct V2 Pool Address (FCT/mUSDC) - bypasses factory lookup
export const V2_POOL_ADDRESS = "0x8f60dEF17CcC720266380BC3eb6C0646F6302c2c"; 

// --- NEW: Minimal ABIs for Uniswap ---
// We don't need the full JSON files, just these specific functions
const ROUTER_ABI = [
  "function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)",
  "function getFactory() external view returns (address)",
  "function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)"
];

const FACTORY_ABI = [
  "function getPair(address tokenA, address tokenB) external view returns (address pair)"
];

const PAIR_ABI = [
  "function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function token0() external view returns (address)",
  "function token1() external view returns (address)",
  "function swap(uint amount0Out, uint amount1Out, address to, bytes calldata data) external",
  "event Swap(address indexed sender, uint amount0In, uint amount1In, uint amount0Out, uint amount1Out, address indexed to)"
];

import FirmMgmtABI from "./abis/FirmManagementABI.json";
import CreditMgmtABI from "./abis/CreditManagementABI.json";
import TierPoolMgmtABI from "./abis/TierManagementABI.json";
import BctMgmtABI from "./abis/BCTManagementABI.json";
import FctTokenABI from "./abis/FCTABI.json";

// Helper function for getting FirmManagement contract directly
export const getFirmContract = (signerOrProvider) => {
  return new ethers.Contract(FIRM_MGMT_ADDRESS, FirmMgmtABI, signerOrProvider);
};

// 3. Helper to Create Contract Instances
export const getContracts = async (providerOrSigner) => {
  return {
    firmMgmt: new ethers.Contract(FIRM_MGMT_ADDRESS, FirmMgmtABI, providerOrSigner),
    creditMgmt: new ethers.Contract(CREDIT_MGMT_ADDRESS, CreditMgmtABI, providerOrSigner),
    tierPoolMgmt: new ethers.Contract(TIER_POOL_MGMT_ADDRESS, TierPoolMgmtABI, providerOrSigner),
    bctMgmt: new ethers.Contract(BCT_MGMT_ADDRESS, BctMgmtABI, providerOrSigner),
    fctToken: new ethers.Contract(FCT_TOKEN_ADDRESS, FctTokenABI, providerOrSigner),
    router: new ethers.Contract(UNI_ROUTER_ADDRESS, ROUTER_ABI, providerOrSigner),
    factory: new ethers.Contract(UNI_FACTORY_ADDRESS, FACTORY_ABI, providerOrSigner),
    // Helper to get a Pair Contract dynamically later
    getPairContract: (address) => new ethers.Contract(address, PAIR_ABI, providerOrSigner)
  };
};