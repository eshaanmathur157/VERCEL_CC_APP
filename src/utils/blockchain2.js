import { ethers } from "ethers";
import { 
    getFirmContract, 
    getContracts, 
    FIRM_MGMT_ADDRESS,
    BCT_MGMT_ADDRESS,
    TIER_POOL_MGMT_ADDRESS,
    FCT_ADDRESS, 
    MUSDT_ADDRESS,
    UNI_ROUTER_ADDRESS,
    V2_POOL_ADDRESS
  } from "./contracts";
// --- GLOBAL STATE (Can be moved to React Context later) ---
let provider;
let signer;
let userAddress;

export const LIQUIDITY_POOL_ADDRESS = V2_POOL_ADDRESS; 

// NEW: Generic ABI for Uniswap V2 Pair (Just what we need)
export const PAIR_ABI = [
  "function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function token0() external view returns (address)",
  "function token1() external view returns (address)"
];

// 1. CONNECT FUNCTION (Replaces connectTo)
export async function connectWallet() {
  // Check if MetaMask is installed
  if (!window.ethereum) {
    return { success: false, error: "Please install MetaMask!" };
  }

  try {
    // A. Connect to MetaMask (Request Access)
    // Ethers v6 syntax:
    provider = new ethers.BrowserProvider(window.ethereum);
    // If using Ethers v5, use: new ethers.providers.Web3Provider(window.ethereum)
    
    signer = await provider.getSigner();
    userAddress = await signer.getAddress();

    // B. Check Network (Ensure user is on Sepolia)
    const network = await provider.getNetwork();
    // Sepolia Chain ID is 11155111 (0xaa36a7)
    if (network.chainId !== 11155111n) { // Note the 'n' for BigInt in v6
      return { success: false, error: "Please switch MetaMask to Sepolia Network" };
    }

    return { 
      success: true, 
      address: userAddress, 
      message: `Connected: ${userAddress.slice(0,6)}...${userAddress.slice(-4)}` 
    };

  } catch (error) {
    console.error("Connection failed:", error);
    return { success: false, error: error.message };
  }
}

// 2. REGISTER FUNCTION (Replaces registerFirm)
export async function registerFirm() {
  if (!signer) {
    return { success: false, error: "Wallet not connected" };
  }

  try {
    // A. Get Contract Instance
    const contract = getFirmContract(signer);

    // B. Logic Check: Is already registered?
    // Note: We don't need to pass 'from' explicitly in ethers; it uses the signer
    const isRegistered = await contract.isFirmRegistered(userAddress);
    
    if (isRegistered) {
      return { success: false, error: "Firm already registered!" };
    }

    // C. Send Transaction
    // MetaMask handles the gas estimation automatically, no need to calc manual buffer
    const tx = await contract.registerFirm();

    console.log("Transaction sent:", tx.hash);
    
    // D. Wait for Block Confirmation (The "Loading" state)
    const receipt = await tx.wait(); 

    if (receipt.status === 1) {
      return { success: true, hash: tx.hash };
    } else {
      return { success: false, error: "Transaction failed on-chain" };
    }

  } catch (error) {
    // Handle "User rejected transaction" specifically
    if (error.code === 4001 || error.code === "ACTION_REJECTED") {
      return { success: false, error: "User rejected the transaction" };
    }
    console.error("Registration Error:", error);
    return { success: false, error: error.message || "Unknown error" };
  }
}

export async function checkFirm(addr) {
    // 1. Validation
    if (!ethers.isAddress(addr)) {
      return { success: false, error: "Invalid address format" };
    }
  
    try {
      // 2. Get Contract
      // We need a provider (read-only is fine) to check data
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { firmMgmt } = await getContracts(provider);
  
      console.log(`Checking firm status for ${addr}...`);
  
      // 3. Check Registration
      const isReg = await firmMgmt.isFirmRegistered(addr);
      console.log(`isFirmRegistered(${addr}): ${isReg}`);
  
      if (!isReg) {
        return { success: true, address: addr, registered: false };
      }
  
      // 4. Fetch Details
      // Ethers v6 returns a Result object (array-like)
      // Solidity: (id, reputation, bctBalance, contributionRatio, avgTier, totalDeposited, ownedCredits[])
      const details = await firmMgmt.getFirmDetails(addr);
      
      console.log("Firm details:", details);
  
      return {
        success: true,
        address: addr,
        registered: true,
        // Note: Ethers returns BigInts, so we must use .toString()
        reputation: details[1].toString(), 
        bctBalance: details[2].toString(),
        contributionRatio: details[3].toString(),
        // Manual decimal formatting for tier (e.g. 150 -> 1.50)
        averageContributionTier: (Number(details[4]) / 100).toFixed(2),
        // index 5 = ownedCredits (array), index 6 = totalTCO2Deposited
        ownedCredits: details[5].length > 0 ? details[5].map(id => id.toString()).join(", ") : "None",
        totalTCO2Deposited: details[6].toString(),
      };
  
    } catch (error) {
      console.error("Firm check error:", error);
      return { success: false, error: error.message || "Failed to fetch firm details" };
    }
  }

  export async function analyzeCredits(addr) {
    if (!ethers.isAddress(addr)) {
      return { success: false, error: "Invalid address" };
    }
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { firmMgmt, tierPoolMgmt } = await getContracts(provider);
  
      // 1. Check Registration (Gatekeeper)
      const isReg = await firmMgmt.isFirmRegistered(addr);
      if (!isReg) {
        return { success: false, error: `Firm at ${addr} is not registered.` };
      }
  
      // 2. Define Tiers (Hardcoded is faster/safer than fetching string arrays)
      const tiers = ["Platinum", "Gold", "Silver", "Bronze", "Grey"];
      const analysis = [];
  
      // 3. Loop through Tiers
      for (const tier of tiers) {
        // Parallel calls for speed
        const [num, available] = await Promise.all([
          tierPoolMgmt.getFirmCreditsPerTier(addr, tier),       // Total History
          firmMgmt.getFirmAvailableTCO2PerTier(addr, tier)      // Current Active
        ]);
  
        console.log(`Tier ${tier}: History: ${num}, Available: ${available}`);
  
        analysis.push({
          tier,
          num: num.toString(),
          available: available.toString(),
          ids: "View in Console" // IDs are heavy data, usually fetched separately
        });
      }
  
      return { success: true, data: analysis };
  
    } catch (error) {
      console.error("Credits analysis error:", error);
      return { success: false, error: error.message };
    }
  }

  export async function getPoolStatus(tier) {
    if (!tier) {
      return { success: false, error: "Please select a tier" };
    }
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { tierPoolMgmt } = await getContracts(provider);
  
      console.log(`Fetching pool status for ${tier}...`);
  
      // 1. Fetch Data
      // Solidity returns: (generalPoolCount, priorityReserveCount, totalCapacity, totalSoFar, conversionRate)
      const status = await tierPoolMgmt.getTierPoolStatus(tier);
      
      console.log("Pool status raw:", status);
  
      return {
        success: true,
        tier,
        // Accessing by index based on return order in Solidity
        generalPoolCount: status[0].toString(),
        priorityReserveCount: status[1].toString(),
        totalCapacity: status[2].toString(),
        // totalSoFar is status[3]
        conversionRate: (Number(status[4]) / 100).toFixed(2),
        generalIds: "Hidden", // Optimization
        priorityIds: "Hidden",
      };
  
    } catch (error) {
      console.error("Pool status error:", error);
      return { success: false, error: error.message };
    }
  }

  export async function getAvailableTCO2(firmAddress) {
    if (!ethers.isAddress(firmAddress)) return { success: false, error: "Invalid address" };
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { firmMgmt } = await getContracts(provider);
  
      const tiers = ['Platinum', 'Gold', 'Silver', 'Bronze', 'Grey'];
      const availableTCO2 = {};
  
      // Parallel fetching for speed
      const promises = tiers.map(tier => 
        firmMgmt.getFirmAvailableTCO2PerTier(firmAddress, tier)
      );
      const results = await Promise.all(promises);
  
      tiers.forEach((tier, index) => {
        availableTCO2[tier] = results[index].toString();
      });
  
      return { success: true, data: availableTCO2 };
    } catch (error) {
      console.error("Available TCO2 Error:", error);
      return { success: false, error: error.message };
    }
  }

  export async function showMarketInfo() {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { getPairContract } = await getContracts(provider);
  
      // Use direct pool address instead of factory lookup
      const pairAddress = V2_POOL_ADDRESS;
      console.log("Using V2 Pool Address:", pairAddress);
      
      if (!pairAddress || pairAddress === ethers.ZeroAddress) {
        return { success: false, error: "Pool address not configured" };
      }
  
      // Connect to the Pair Contract directly
      const pairContract = getPairContract(pairAddress);
  
      // Get Reserves (Liquidity)
      const reserves = await pairContract.getReserves();
      const token0 = await pairContract.token0();
  
      console.log("Token0:", token0);
      console.log("FCT_ADDRESS:", FCT_ADDRESS);
      console.log("Reserves:", reserves[0].toString(), reserves[1].toString());
  
      // Sort reserves based on address to know which is FCT and which is mUSDC
      let fctReserve, usdtReserve;
      
      if (token0.toLowerCase() === FCT_ADDRESS.toLowerCase()) {
        fctReserve = reserves[0];
        usdtReserve = reserves[1];
      } else {
        fctReserve = reserves[1];
        usdtReserve = reserves[0];
      }
  
      // Calculate Prices (both tokens have 18 decimals)
      const fctLiquidity = ethers.formatUnits(fctReserve, 18);
      const usdtLiquidity = ethers.formatUnits(usdtReserve, 18);
  
      const bctPrice = Number(fctLiquidity) > 0 ? Number(usdtLiquidity) / Number(fctLiquidity) : 0;
      const usdcPrice = Number(usdtLiquidity) > 0 ? Number(fctLiquidity) / Number(usdtLiquidity) : 0;
  
      console.log("=== MARKET INFO (V2 Pool) ===");
      console.log(`Pool: ${pairAddress}`);
      console.log(`Liquidity: ${usdtLiquidity} mUSDC, ${fctLiquidity} FCT`);
      console.log(`1 FCT = ${bctPrice.toFixed(4)} mUSDC`);
  
      return {
        success: true,
        poolAddress: pairAddress,
        liquidity: {
          usdcPool: usdtLiquidity,
          bctPool: fctLiquidity,
        },
        prices: {
          bctToUsdc: bctPrice.toFixed(4),
          usdcToBct: usdcPrice.toFixed(4),
        },
      };
  
    } catch (error) {
      console.error("Market Info Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  export async function calculateTradePreview(isSellingBCT, amount) {
    if (amount <= 0 || isNaN(amount)) return { success: false, error: "Invalid amount" };
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { getPairContract } = await getContracts(provider);
      
      // Verify pool is configured
      if (!V2_POOL_ADDRESS) {
        return { success: false, error: "Pool not configured" };
      }
  
      // Get pool reserves directly
      const pairContract = getPairContract(V2_POOL_ADDRESS);
      const reserves = await pairContract.getReserves();
      const token0 = await pairContract.token0();
      
      let fctReserve, usdcReserve;
      if (token0.toLowerCase() === FCT_ADDRESS.toLowerCase()) {
        fctReserve = reserves[0];
        usdcReserve = reserves[1];
      } else {
        fctReserve = reserves[1];
        usdcReserve = reserves[0];
      }

      // Calculate output using constant product formula (x * y = k)
      // With 0.3% fee: amountOut = (amountIn * 997 * reserveOut) / (reserveIn * 1000 + amountIn * 997)
      const amountInWei = ethers.parseUnits(amount.toString(), 18);
  
      let reserveIn, reserveOut;
      if (isSellingBCT) {
        reserveIn = fctReserve;
        reserveOut = usdcReserve;
      } else {
        reserveIn = usdcReserve;
        reserveOut = fctReserve;
      }
      
      // Calculate with fee (0.3%)
      const amountInWithFee = amountInWei * 997n;
      const numerator = amountInWithFee * reserveOut;
      const denominator = reserveIn * 1000n + amountInWithFee;
      const amountOutWei = numerator / denominator;
      
      const amountOutFormatted = ethers.formatUnits(amountOutWei, 18);
  
      console.log(`Trade Preview: ${amount} ${isSellingBCT ? 'FCT' : 'mUSDC'} -> ${amountOutFormatted} ${isSellingBCT ? 'mUSDC' : 'FCT'}`);
  
      return { 
        success: true, 
        output: amountOutFormatted, 
        unit: isSellingBCT ? "mUSDC" : "FCT" 
      };
  
    } catch (error) {
      console.error("Trade Preview Error:", error);
      return { success: false, error: "Unable to calculate preview: " + error.message };
    }
  }

  export async function mintBCT(firmAddress, tiers) {
    if (!ethers.isAddress(firmAddress)) {
      return { success: false, error: "Invalid firm address" };
    }
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      // We need multiple contracts: Firm (checks), BCT (mints), TierPool (checks balance)
      const { firmMgmt, bctMgmt, tierPoolMgmt } = await getContracts(signer);
  
      // 1. Check Registration
      const isRegistered = await firmMgmt.isFirmRegistered(firmAddress);
      if (!isRegistered) return { success: false, error: "Firm not registered" };
  
      const tierNames = Object.keys(tiers);
      let totalInput = 0;
      const results = [];
      let totalBCTMinted = 0n; // BigInt accumulator
  
      // 2. Loop through Tiers
      // We process sequentially to ensure correct nonce ordering
      for (const tier of tierNames) {
        const amount = Number(tiers[tier]);
        if (amount <= 0) continue;
        
        totalInput += amount;
        console.log(`Processing ${amount} credits of ${tier}...`);
  
        // 3. Check Available Credits
        // Using TierPoolManagement as the source of truth for credit balances
        const availableBig = await tierPoolMgmt.getFirmCreditsPerTier(firmAddress, tier);
        const available = Number(availableBig);
  
        if (amount > available) {
          return { success: false, error: `Insufficient ${tier} credits. Available: ${available}` };
        }
  
        // 4. Execute Minting
        // Use mintBCTForFirm to mint for a specific firm address
        console.log(`Sending tx: mintBCTForFirm(${firmAddress}, ${tier}, ${amount})`);
        
        // No manual gas limit needed; MetaMask handles estimation best
        const tx = await bctMgmt.mintBCTForFirm(firmAddress, tier, amount);
        const receipt = await tx.wait();
  
        if (receipt.status === 1) {
          // 5. Calculate Minted Amount (since event parsing is complex in v6)
          // We use the helper function to know exactly how much we just created
          const tokensBig = await bctMgmt.calculateBCTFromTCO2(tier, amount);
          totalBCTMinted += tokensBig;
          
          results.push(`Minted ${ethers.formatUnits(tokensBig, 18)} BCT from ${amount} ${tier}`);
        } else {
          results.push(`Failed to mint ${tier}`);
        }
      }
  
      if (totalInput === 0) return { success: false, error: "No amounts entered" };
  
      return {
        success: true,
        message: `Minting Complete. Total: ${ethers.formatUnits(totalBCTMinted, 18)} BCT`,
        data: results
      };
  
    } catch (error) {
      console.error("Mint BCT Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  // --- 9. STAKE BCT ---
  export async function stakeBCT(firmAddress, amount) {
    if (amount <= 0 || isNaN(amount)) return { success: false, error: "Invalid amount" };
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      // We need FCT Token for approval and BCTMgmt for staking
      const { firmMgmt, bctMgmt, fctToken } = await getContracts(signer);
  
      // 1. Check Registration
      const isRegistered = await firmMgmt.isFirmRegistered(firmAddress);
      if (!isRegistered) return { success: false, error: "Firm not registered" };
  
      // 2. Check Balance
      const amountWei = ethers.parseUnits(amount.toString(), 18);
      const balance = await fctToken.balanceOf(firmAddress);
      
      if (balance < amountWei) {
        return { success: false, error: "Insufficient BCT Balance" };
      }
  
      // 3. APPROVAL (Crucial Step!)
      // The contract cannot take your tokens unless you approve it first.
      // Note: Approve BCTManagement contract, not FirmManagement
      const currentAllowance = await fctToken.allowance(firmAddress, BCT_MGMT_ADDRESS);
      
      if (currentAllowance < amountWei) {
        console.log("Requesting Approval...");
        const approveTx = await fctToken.approve(BCT_MGMT_ADDRESS, amountWei);
        await approveTx.wait();
        console.log("Approved!");
      }
  
      // 4. Stake - use bctMgmt, not firmMgmt
      console.log(`Staking ${amount} BCT...`);
      const tx = await bctMgmt.stakeBCT(firmAddress, amountWei);
      await tx.wait();
  
      return { success: true, message: `Successfully staked ${amount} BCT` };
  
    } catch (error) {
      console.error("Stake Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  // --- 10. GET STAKING INFO ---
  export async function getStakingInfo(firmAddress) {
    if (!ethers.isAddress(firmAddress)) return { success: false, error: "Invalid address" };
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { firmMgmt, bctMgmt, fctToken } = await getContracts(provider);
  
      // 1. Fetch Data
      // We use Promise.all to fetch everything in parallel
      // Note: getFirmBCTStaked is in FirmManagement, getTotalBCTstaked is in BCTManagement
      const [isRegistered, bctBalance, stakedBCT, totalStaked] = await Promise.all([
        firmMgmt.isFirmRegistered(firmAddress),
        fctToken.balanceOf(firmAddress),        // Actual wallet balance
        firmMgmt.getFirmBCTStaked(firmAddress), // Staked amount - correct function name
        bctMgmt.getTotalBCTstaked()             // Global staking pool - note lowercase 's'
      ]);
  
      if (!isRegistered) return { success: false, error: "Not a registered firm" };
  
      // 2. Format Data
      return {
        success: true,
        data: {
          address: firmAddress,
          bctBalance: ethers.formatUnits(bctBalance, 18), // Convert Wei to readable string
          stakedBCT: ethers.formatUnits(stakedBCT, 18),
          totalStaked: ethers.formatUnits(totalStaked, 18),
        },
      };
  
    } catch (error) {
      console.error("Staking Info Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  export async function getAllFirmsStakingInfo() {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { firmMgmt, fctToken } = await getContracts(provider);
  
      console.log("Fetching all firms staking info...");
  
      // Strategy: On public chains, we can't "get all accounts". 
      // We must find registered firms by looking at past "FirmRegistered" events.
      
      // 1. Get Logs of all registered firms
      const filter = firmMgmt.filters.FirmRegistered(); 
      // Query logs from block 0 (or deployment block) to now
      const events = await firmMgmt.queryFilter(filter); 
      
      // Extract unique addresses
      const firmAddresses = [...new Set(events.map(e => e.args[0]))];
  
      if (firmAddresses.length === 0) {
        return { success: true, data: { firms: [] } };
      }
  
      const firmsStats = [];
      let globalTotalStaked = 0n;
  
      // 2. Loop through each firm found
      for (const firmAddr of firmAddresses) {
        // Parallel fetch for speed
        // Note: Correct function name is getFirmBCTStaked (not getFirmStakedBCT)
        const [bctBalance, stakedBCT] = await Promise.all([
          fctToken.balanceOf(firmAddr),
          firmMgmt.getFirmBCTStaked(firmAddr)
        ]);
        
        globalTotalStaked += stakedBCT;
  
        firmsStats.push({
          address: firmAddr,
          bctBalance: ethers.formatUnits(bctBalance, 18),
          stakedBCT: ethers.formatUnits(stakedBCT, 18),
          // We'll calculate share later once we have the true total
          rawStaked: stakedBCT 
        });
      }
  
      // 3. Calculate Market Share
      const finalStats = firmsStats.map(stat => ({
        ...stat,
        stakeShare: globalTotalStaked > 0n 
          ? ((Number(stat.rawStaked) / Number(globalTotalStaked)) * 100).toFixed(2) 
          : "0.00"
      }));
  
      return { success: true, data: { firms: finalStats } };
  
    } catch (error) {
      console.error("Get All Firms Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  // --- 12. BUY BCT (Swap mUSDT -> FCT via Uniswap) ---
  export async function buyBCT(firmAddr, usdcAmount) {
    if (usdcAmount <= 0) return { success: false, error: "Invalid Amount" };
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const { getPairContract } = await getContracts(signer);
      
      // Verify pool is configured
      if (!V2_POOL_ADDRESS) {
        return { success: false, error: "Pool not configured" };
      }
      
      // Create mUSDC contract instance with transfer function
      const usdcContract = new ethers.Contract(
        MUSDT_ADDRESS, 
        ["function approve(address spender, uint256 amount) public returns (bool)", "function balanceOf(address account) view returns (uint256)", "function transfer(address to, uint256 amount) public returns (bool)"], 
        signer
      );
  
      // Get pair contract
      const pairContract = getPairContract(V2_POOL_ADDRESS);
  
      const amountInWei = ethers.parseUnits(usdcAmount.toString(), 18);
  
      // 1. Check Balance
      const balance = await usdcContract.balanceOf(firmAddr);
      console.log("mUSDC Balance:", ethers.formatUnits(balance, 18));
      if (balance < amountInWei) return { success: false, error: "Insufficient mUSDC Balance" };
  
      // 2. Get reserves and calculate output
      const reserves = await pairContract.getReserves();
      const token0 = await pairContract.token0();
      
      let fctReserve, usdcReserve;
      let isFctToken0 = token0.toLowerCase() === FCT_ADDRESS.toLowerCase();
      
      if (isFctToken0) {
        fctReserve = reserves[0];
        usdcReserve = reserves[1];
      } else {
        fctReserve = reserves[1];
        usdcReserve = reserves[0];
      }
      
      // Calculate output with 0.3% fee
      const amountInWithFee = amountInWei * 997n;
      const numerator = amountInWithFee * fctReserve;
      const denominator = usdcReserve * 1000n + amountInWithFee;
      const amountOut = numerator / denominator;
      
      // Apply 1% slippage tolerance
      const minAmountOut = amountOut * 99n / 100n;
      
      console.log(`Expected FCT output: ${ethers.formatUnits(amountOut, 18)}`);
  
      // 3. Transfer mUSDC to the pair
      console.log("Transferring mUSDC to pair...");
      const transferTx = await usdcContract.transfer(V2_POOL_ADDRESS, amountInWei);
      await transferTx.wait();
      console.log("Transfer complete!");
  
      // 4. Execute swap on pair directly
      console.log(`Swapping for FCT...`);
      
      // Determine amount0Out and amount1Out based on token order
      let amount0Out, amount1Out;
      if (isFctToken0) {
        amount0Out = minAmountOut; // FCT out
        amount1Out = 0n;
      } else {
        amount0Out = 0n;
        amount1Out = minAmountOut; // FCT out
      }
      
      const swapTx = await pairContract.swap(amount0Out, amount1Out, firmAddr, "0x");
      const receipt = await swapTx.wait();
      console.log("Swap successful!", receipt.hash);
      
      return { 
        success: true, 
        hash: receipt.hash, 
        message: `Successfully swapped ${usdcAmount} mUSDC for ~${ethers.formatUnits(amountOut, 18)} FCT!` 
      };
  
    } catch (error) {
      console.error("Buy BCT Error:", error);
      if (error.message.includes("user rejected")) {
        return { success: false, error: "Transaction rejected by user" };
      }
      return { success: false, error: error.message };
    }
  }
  
  // --- 13. SELL BCT (Swap FCT -> mUSDT via Uniswap) ---
  export async function sellBCT(firmAddr, bctAmount) {
    if (bctAmount <= 0) return { success: false, error: "Invalid Amount" };
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const { fctToken, getPairContract } = await getContracts(signer);
      
      // Verify pool is configured
      if (!V2_POOL_ADDRESS) {
        return { success: false, error: "Pool not configured" };
      }
      
      // Get pair contract
      const pairContract = getPairContract(V2_POOL_ADDRESS);
  
      const amountInWei = ethers.parseUnits(bctAmount.toString(), 18);
  
      // 1. Check Balance
      const balance = await fctToken.balanceOf(firmAddr);
      console.log("FCT Balance:", ethers.formatUnits(balance, 18));
      if (balance < amountInWei) return { success: false, error: "Insufficient FCT Balance" };
  
      // 2. Get reserves and calculate output
      const reserves = await pairContract.getReserves();
      const token0 = await pairContract.token0();
      
      let fctReserve, usdcReserve;
      let isFctToken0 = token0.toLowerCase() === FCT_ADDRESS.toLowerCase();
      
      if (isFctToken0) {
        fctReserve = reserves[0];
        usdcReserve = reserves[1];
      } else {
        fctReserve = reserves[1];
        usdcReserve = reserves[0];
      }
      
      // Calculate output with 0.3% fee
      const amountInWithFee = amountInWei * 997n;
      const numerator = amountInWithFee * usdcReserve;
      const denominator = fctReserve * 1000n + amountInWithFee;
      const amountOut = numerator / denominator;
      
      // Apply 1% slippage tolerance
      const minAmountOut = amountOut * 99n / 100n;
      
      console.log(`Expected mUSDC output: ${ethers.formatUnits(amountOut, 18)}`);
  
      // 3. Transfer FCT to the pair
      console.log("Transferring FCT to pair...");
      const transferTx = await fctToken.transfer(V2_POOL_ADDRESS, amountInWei);
      await transferTx.wait();
      console.log("Transfer complete!");
  
      // 4. Execute swap on pair directly
      console.log(`Swapping for mUSDC...`);
      
      // Determine amount0Out and amount1Out based on token order
      let amount0Out, amount1Out;
      if (isFctToken0) {
        amount0Out = 0n;
        amount1Out = minAmountOut; // mUSDC out
      } else {
        amount0Out = minAmountOut; // mUSDC out
        amount1Out = 0n;
      }
      
      const swapTx = await pairContract.swap(amount0Out, amount1Out, firmAddr, "0x");
      const receipt = await swapTx.wait();
      console.log("Swap successful!", receipt.hash);
      
      return { 
        success: true, 
        hash: receipt.hash, 
        message: `Successfully swapped ${bctAmount} FCT for ~${ethers.formatUnits(amountOut, 18)} mUSDC!` 
      };
  
    } catch (error) {
      console.error("Sell BCT Error:", error);
      if (error.message.includes("user rejected")) {
        return { success: false, error: "Transaction rejected by user" };
      }
      return { success: false, error: error.message };
    }
  }
  
  // --- 14. UPDATE FIRM BALANCES ---
  export async function updateFirmBalances(firmAddr) {
    if (!ethers.isAddress(firmAddr)) return { success: false, error: "Invalid Address" };
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { fctToken } = await getContracts(provider);
      
      // Create mUSDT contract instance manually
      const usdcContract = new ethers.Contract(
        MUSDT_ADDRESS, 
        ["function balanceOf(address) view returns (uint256)"], 
        provider
      );
  
      const [bctBal, usdcBal] = await Promise.all([
        fctToken.balanceOf(firmAddr),
        usdcContract.balanceOf(firmAddr)
      ]);
  
      return {
        success: true,
        data: {
          bctBalance: ethers.formatUnits(bctBal, 18),
          usdcBalance: ethers.formatUnits(usdcBal, 18), // Check decimals!
        },
      };
    } catch (error) {
      console.error("Balance Update Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  // --- 15. GET TRANSACTION HISTORY (Scanning Logs) ---
  export async function getTransactionHistory() {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { firmMgmt, bctMgmt, getPairContract } = await getContracts(provider);
  
      console.log("Scanning blockchain for history...");
  
      const history = [];
  
      // 1. Try to fetch BCTMinted events
      try {
        const mintLogs = await bctMgmt.queryFilter(bctMgmt.filters.BCTMinted());
        
      for (const log of mintLogs) {
          try {
            const block = await log.getBlock();
            let amount = "0";
            for (const arg of log.args) {
              if (typeof arg === 'bigint' && arg > 0n) {
                amount = ethers.formatUnits(arg, 18);
                break;
              }
            }
            
          history.push({
              type: "Mint",
              firm: log.args[0]?.toString() || "Unknown",
              amount: amount,
              tier: typeof log.args[1] === 'string' ? log.args[1] : undefined,
              timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
              transactionHash: log.transactionHash
            });
          } catch (parseErr) {
            console.warn("Error parsing mint log:", parseErr);
          }
        }
      } catch (mintErr) {
        console.log("No BCTMinted events found or event doesn't exist");
      }
  
      // 2. Try to fetch BCTStaked events
      try {
        const stakeLogs = await firmMgmt.queryFilter(firmMgmt.filters.BCTStaked());
        
      for (const log of stakeLogs) {
          try {
          const block = await log.getBlock();
            let amount = "0";
            for (let i = 1; i < log.args.length; i++) {
              const arg = log.args[i];
              if (typeof arg === 'bigint' && arg > 0n) {
                amount = ethers.formatUnits(arg, 18);
                break;
              }
            }
            
          history.push({
              type: "Stake",
              firm: log.args[0]?.toString() || "Unknown",
              amount: amount,
              timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
              transactionHash: log.transactionHash
            });
          } catch (parseErr) {
            console.warn("Error parsing stake log:", parseErr);
          }
        }
      } catch (stakeErr) {
        console.log("No BCTStaked events found or event doesn't exist");
      }
      
      // 3. Fetch Swap events from Uniswap V2 pair
      if (V2_POOL_ADDRESS) {
        try {
          const pairContract = getPairContract(V2_POOL_ADDRESS);
          const token0 = await pairContract.token0();
          const isFctToken0 = token0.toLowerCase() === FCT_ADDRESS.toLowerCase();
          
          // Query all Swap events
          const swapFilter = pairContract.filters.Swap();
          const swapLogs = await pairContract.queryFilter(swapFilter);
          
          console.log(`Found ${swapLogs.length} swap events`);
          
          for (const log of swapLogs) {
            try {
              const block = await log.getBlock();
              
              // Swap event args: (sender, amount0In, amount1In, amount0Out, amount1Out, to)
              const sender = log.args[0];
              const amount0In = log.args[1];
              const amount1In = log.args[2];
              const amount0Out = log.args[3];
              const amount1Out = log.args[4];
              const to = log.args[5];
              
              // Determine if this is a Buy or Sell based on token flow
              let type, fctAmount, usdcAmount;
              
              if (isFctToken0) {
                // Token0 = FCT, Token1 = mUSDC
                if (amount0In > 0n) {
                  // FCT went in = Sell FCT
                  type = "Sell";
                  fctAmount = ethers.formatUnits(amount0In, 18);
                  usdcAmount = ethers.formatUnits(amount1Out, 18);
                } else {
                  // mUSDC went in = Buy FCT
                  type = "Buy";
                  fctAmount = ethers.formatUnits(amount0Out, 18);
                  usdcAmount = ethers.formatUnits(amount1In, 18);
                }
              } else {
                // Token0 = mUSDC, Token1 = FCT
                if (amount1In > 0n) {
                  // FCT went in = Sell FCT
                  type = "Sell";
                  fctAmount = ethers.formatUnits(amount1In, 18);
                  usdcAmount = ethers.formatUnits(amount0Out, 18);
                } else {
                  // mUSDC went in = Buy FCT
                  type = "Buy";
                  fctAmount = ethers.formatUnits(amount1Out, 18);
                  usdcAmount = ethers.formatUnits(amount0In, 18);
                }
              }
              
              // Calculate price
              const price = Number(fctAmount) > 0 ? (Number(usdcAmount) / Number(fctAmount)).toFixed(4) : "0";
              
              history.push({
                type: type,
                firm: to.toString(),
                amount: fctAmount,
                secondaryAmount: usdcAmount,
                price: price,
                timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
                transactionHash: log.transactionHash
              });
            } catch (parseErr) {
              console.warn("Error parsing swap log:", parseErr);
            }
          }
        } catch (swapErr) {
          console.log("Error fetching swap events:", swapErr.message);
        }
      }
  
      // Sort by Date Descending
      history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  
      return { success: true, data: history };
  
    } catch (error) {
      console.error("History Error:", error);
      return { success: false, error: error.message };
    }
  }

  export async function getPoolState() {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { getPairContract } = await getContracts(provider);
  
      // Use direct pool address
      const pairAddress = V2_POOL_ADDRESS;
      if (!pairAddress || pairAddress === ethers.ZeroAddress) {
        return { success: false, error: "Pool address not configured" };
      }
      
      console.log("Using V2 Pool:", pairAddress);
  
      // 2. Get Reserves
      const pairContract = getPairContract(pairAddress);
      const reserves = await pairContract.getReserves(); // [reserve0, reserve1, timestamp]
      const token0 = await pairContract.token0();
  
      let fctReserve, usdcReserve;
  
      // Identify which reserve is which
      if (token0.toLowerCase() === FCT_ADDRESS.toLowerCase()) {
        fctReserve = reserves[0];
        usdcReserve = reserves[1];
      } else {
        fctReserve = reserves[1];
        usdcReserve = reserves[0];
      }
  
      // 3. Format & Calculate Invariant (K = x * y)
      // Assuming 18 decimals for both. If mUSDT is 6, adjust formattedUsdc.
      const fctStr = ethers.formatUnits(fctReserve, 18);
      const usdcStr = ethers.formatUnits(usdcReserve, 18);
      
      // Calculate K (Invariant)
      const kValue = fctReserve * usdcReserve; 
  
      console.log(`Pool state - USDC: ${usdcStr}, BCT: ${fctStr}, K: ${kValue.toString()}`);
  
      return {
        success: true,
        data: {
          usdcPool: usdcStr,
          bctPool: fctStr,
          invariant: kValue.toString(),
        },
      };
    } catch (error) {
      console.error("Pool State Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  // --- 17. GET BCT PRICE (Calculated from Uniswap) ---
  export async function getBCTPrice() {
    try {
      const state = await getPoolState();
      if (!state.success) return state;
  
      const bctLiquidity = Number(state.data.bctPool);
      const usdcLiquidity = Number(state.data.usdcPool);
  
      if (bctLiquidity === 0) return { success: true, data: "0" };
  
      // Price of 1 BCT in USDC = (USDC / BCT)
      const price = usdcLiquidity / bctLiquidity;
      
      // Return raw number or string to match your old API
      return { success: true, data: price.toFixed(6) }; 
    } catch (error) {
      console.error("Get BCT Price Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  // --- 18. GET USDC PRICE (Calculated from Uniswap) ---
  export async function getUSDCPrice() {
    try {
      const state = await getPoolState();
      if (!state.success) return state;
  
      const bctLiquidity = Number(state.data.bctPool);
      const usdcLiquidity = Number(state.data.usdcPool);
  
      if (usdcLiquidity === 0) return { success: true, data: "0" };
  
      // Price of 1 USDC in BCT = (BCT / USDC)
      const price = bctLiquidity / usdcLiquidity;
  
      console.log(`USDC price: ${price.toFixed(6)} BCT per USDC`);
      return { success: true, data: price.toFixed(6) };
    } catch (error) {
      console.error("Get USDC Price Error:", error);
      return { success: false, error: error.message };
    }
  }
  
  // --- 19. GET CREDIT ASSIGNMENT HISTORY (CreditManagement) ---
  export async function getCreditAssignmentHistory(firmAddress) {
    if (!ethers.isAddress(firmAddress)) return { success: false, error: "Invalid Address" };
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      // Use CreditManagement (for creation events/details) and TierPool (for distribution)
      const { creditMgmt } = await getContracts(provider);
  
      console.log(`Fetching history for ${firmAddress}...`);
  
      // NOTE: We fetch ALL events and filter client-side because 'owner' may not be indexed
      // This is safer and avoids "cannot filter non-indexed parameters" error
      
      const allTransactions = [];
      const seenCreditIds = new Set();
      
      // 1. Fetch ALL TCO2CreditCreated events (no filter on non-indexed params)
      const creationFilter = creditMgmt.filters.TCO2CreditCreated();
      const allCreationEvents = await creditMgmt.queryFilter(creationFilter);
      
      // Filter client-side by owner address
      const creationEvents = allCreationEvents.filter(event => {
        const eventOwner = event.args[3]; // owner is 4th parameter
        return eventOwner && eventOwner.toLowerCase() === firmAddress.toLowerCase();
      });
      
      console.log(`Found ${creationEvents.length} creation events for ${firmAddress}`);

      // 2. Process Creation Events
      for (const event of creationEvents) {
        const block = await event.getBlock();
        const timestamp = new Date(Number(block.timestamp) * 1000).toISOString();
        
        // TCO2CreditCreated args: [creditId, tier, location, owner]
        const creditId = event.args[0]; 
        
        if (seenCreditIds.has(creditId.toString())) continue;
        seenCreditIds.add(creditId.toString());
        
        // 3. Fetch Details
        let details;
        try {
          // getTCO2Credit returns: (id, tier, location, coordinates[], owner, isRetired)
          const d = await creditMgmt.getTCO2Credit(creditId);
          
          details = {
            tier: d.tier || d[1],
            location: d.location || d[2],
            coordinates: d.coordinates || d[3],
            owner: d.owner || d[4],
            isRetired: d.isRetired || d[5],
          };
        } catch (err) {
          console.warn(`Could not fetch details for ID ${creditId}`);
          details = { tier: event.args[1], location: event.args[2], isRetired: false };
        }
  
        allTransactions.push({
          type: "Credit Creation",
          firm: firmAddress,
          amount: creditId.toString(),
          creditId: creditId.toString(),
          tier: details.tier,
          location: details.location,
          coordinates: details.coordinates,
          owner: details.owner,
          isRetired: details.isRetired,
          timestamp: timestamp,
          transactionHash: event.transactionHash,
          detail: `Tier: ${details.tier}, Loc: ${details.location}`
        });
      }
      
      // 4. Fetch ALL CreditAssignedToFirm events and filter client-side
      try {
        const assignmentFilter = creditMgmt.filters.CreditAssignedToFirm();
        const allAssignmentEvents = await creditMgmt.queryFilter(assignmentFilter);
        
        // Filter by firm address (2nd parameter)
        const assignmentEvents = allAssignmentEvents.filter(event => {
          const eventFirm = event.args[1];
          return eventFirm && eventFirm.toLowerCase() === firmAddress.toLowerCase();
        });
        
        // 5. Process Assignment Events
        for (const event of assignmentEvents) {
          const block = await event.getBlock();
          const timestamp = new Date(Number(block.timestamp) * 1000).toISOString();
          
          // CreditAssignedToFirm args: [creditId, firm, tier]
          const creditId = event.args[0];
          
          if (seenCreditIds.has(creditId.toString())) continue;
          seenCreditIds.add(creditId.toString());
          
          let details;
          try {
            const d = await creditMgmt.getTCO2Credit(creditId);
            details = {
              tier: d.tier || d[1],
              location: d.location || d[2],
              coordinates: d.coordinates || d[3],
              owner: d.owner || d[4],
              isRetired: d.isRetired || d[5],
            };
          } catch (err) {
            console.warn(`Could not fetch details for ID ${creditId}`);
            details = { tier: event.args[2], location: "Unknown", isRetired: false };
          }

          allTransactions.push({
            type: "Credit Assignment",
            firm: firmAddress,
            amount: creditId.toString(),
            creditId: creditId.toString(),
            tier: details.tier,
            location: details.location,
            coordinates: details.coordinates,
            owner: details.owner,
            isRetired: details.isRetired,
            timestamp: timestamp,
            transactionHash: event.transactionHash,
            detail: `Tier: ${details.tier}, Loc: ${details.location}`
          });
        }
      } catch (assignErr) {
        console.log("No CreditAssignedToFirm events found or event doesn't exist");
      }
  
      // Sort Newest First
      allTransactions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  
      return { success: true, data: allTransactions };
  
    } catch (error) {
      console.error("Credit History Error:", error);
      return { success: false, error: error.message };
    }
  }

// --- 20. GET BCT BALANCE (ERC20 Call) ---
export async function getFirmBCTBalance(firmAddress) {
  if (!ethers.isAddress(firmAddress)) return { success: false, error: "Invalid Address" };
  
  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const { fctToken } = await getContracts(provider);
    
    const balance = await fctToken.balanceOf(firmAddress);
    
    // Return formatted string for UI
    return { success: true, data: ethers.formatUnits(balance, 18) };
  } catch (error) {
    console.error("Get BCT Balance Error:", error);
    return { success: false, error: error.message };
  }
}

// --- 21. GET mUSDT BALANCE (ERC20 Call) ---
export async function getFirmUSDCBalance(firmAddress) {
  if (!ethers.isAddress(firmAddress)) return { success: false, error: "Invalid Address" };

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    // Create minimal Contract just for balanceOf
    const usdcContract = new ethers.Contract(
      MUSDT_ADDRESS, 
      ["function balanceOf(address) view returns (uint256)"], 
      provider
    );
    
    const balance = await usdcContract.balanceOf(firmAddress);
    return { success: true, data: ethers.formatUnits(balance, 18) }; // Assuming 18 decimals
  } catch (error) {
    console.error("Get mUSDT Balance Error:", error);
    return { success: false, error: error.message };
  }
}

// --- 22. CALCULATE BCT OUTPUT (Direct Pool Calculation) ---
export async function calculateBCTOutput(usdcInput) {
  if (usdcInput <= 0) return { success: true, data: 0 };
  
  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const { getPairContract } = await getContracts(provider);

    if (!V2_POOL_ADDRESS) {
      return { success: false, error: "Pool not configured" };
    }

    // Get pool reserves directly
    const pairContract = getPairContract(V2_POOL_ADDRESS);
    const reserves = await pairContract.getReserves();
    const token0 = await pairContract.token0();
    
    let fctReserve, usdcReserve;
    if (token0.toLowerCase() === FCT_ADDRESS.toLowerCase()) {
      fctReserve = reserves[0];
      usdcReserve = reserves[1];
    } else {
      fctReserve = reserves[1];
      usdcReserve = reserves[0];
    }

    // Calculate output: mUSDC -> FCT
    // Formula with 0.3% fee: amountOut = (amountIn * 997 * reserveOut) / (reserveIn * 1000 + amountIn * 997)
    const amountInWei = ethers.parseUnits(usdcInput.toString(), 18);
    const amountInWithFee = amountInWei * 997n;
    const numerator = amountInWithFee * fctReserve;
    const denominator = usdcReserve * 1000n + amountInWithFee;
    const amountOutWei = numerator / denominator;
    
    const output = ethers.formatUnits(amountOutWei, 18);
    return { success: true, data: Number(output) };
  } catch (error) {
    console.error("Calc BCT Out Error:", error);
    return { success: false, error: "Insufficient Liquidity or Error" };
  }
}

// --- 23. CALCULATE USDC OUTPUT (Direct Pool Calculation) ---
export async function calculateUSDCOutput(bctInput) {
  if (bctInput <= 0) return { success: true, data: 0 };

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const { getPairContract } = await getContracts(provider);

    if (!V2_POOL_ADDRESS) {
      return { success: false, error: "Pool not configured" };
    }

    // Get pool reserves directly
    const pairContract = getPairContract(V2_POOL_ADDRESS);
    const reserves = await pairContract.getReserves();
    const token0 = await pairContract.token0();
    
    let fctReserve, usdcReserve;
    if (token0.toLowerCase() === FCT_ADDRESS.toLowerCase()) {
      fctReserve = reserves[0];
      usdcReserve = reserves[1];
    } else {
      fctReserve = reserves[1];
      usdcReserve = reserves[0];
    }

    // Calculate output: FCT -> mUSDC
    // Formula with 0.3% fee: amountOut = (amountIn * 997 * reserveOut) / (reserveIn * 1000 + amountIn * 997)
    const amountInWei = ethers.parseUnits(bctInput.toString(), 18);
    const amountInWithFee = amountInWei * 997n;
    const numerator = amountInWithFee * usdcReserve;
    const denominator = fctReserve * 1000n + amountInWithFee;
    const amountOutWei = numerator / denominator;
    
    const output = ethers.formatUnits(amountOutWei, 18);
    return { success: true, data: Number(output) };
  } catch (error) {
    console.error("Calc USDC Out Error:", error);
    return { success: false, error: "Insufficient Liquidity or Error" };
  }
}

// --- 24. GET FIRM REPUTATION ---
export async function getFirmReputation(firmAddress) {
  if (!ethers.isAddress(firmAddress)) return { success: false, error: "Invalid Address" };

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const { firmMgmt } = await getContracts(provider);
    
    // Assuming getFirmDetails returns (id, reputation, ...)
    // Or if you added a specific getter:
    const details = await firmMgmt.getFirmDetails(firmAddress);
    // Reputation is usually index 1
    const reputation = details[1]; 
    
    return { success: true, data: Number(reputation) };
  } catch (error) {
    console.error("Get Reputation Error:", error);
    return { success: false, error: error.message };
  }
}

// --- 25. GET TIER POOL CREDITS (Global Stats) ---
export async function getTierPoolCredits() {
  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const { tierPoolMgmt } = await getContracts(provider);

    const tiers = ['Platinum', 'Gold', 'Silver', 'Bronze', 'Grey'];
    const credits = {};

    // Parallel Fetch
    const promises = tiers.map(tier => tierPoolMgmt.getTierPoolCounts(tier));
    const results = await Promise.all(promises);

    tiers.forEach((tier, index) => {
      // Result is [generalPoolCount, priorityReserveCount]
      credits[tier.toLowerCase()] = {
        generalPoolCount: Number(results[index][0]),
        priorityReserveCount: Number(results[index][1])
      };
    });

    return credits;
  } catch (error) {
    console.error("Get Tier Pool Error:", error);
    throw error;
  }
}

// --- 25b. GET FIRM-SPECIFIC AVAILABLE PRIORITY CREDITS ---
// This returns the firm's OWN unretired priority credits per tier (for Retire component)
// Uses the actual unretired IDs array to ensure accuracy

export async function retireBCT(addr, totalBCTAmount, platinum, gold, silver, bronze, grey) {
  // (Paste your existing retireBCT code here from previous messages)
  if (totalBCTAmount <= 0) return { success: false, error: "Invalid BCT Amount" };
  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const { tierPoolMgmt, fctToken } = await getContracts(signer);
    const amountWei = ethers.parseUnits(totalBCTAmount.toString(), 18);
    const balance = await fctToken.balanceOf(addr);
    if (balance < amountWei) return { success: false, error: "Insufficient BCT Balance" };
    const allowance = await fctToken.allowance(addr, TIER_POOL_MGMT_ADDRESS);
    if (allowance < amountWei) {
      const approveTx = await fctToken.approve(TIER_POOL_MGMT_ADDRESS, amountWei);
      await approveTx.wait();
    }
    const tx = await tierPoolMgmt.retireBCT(addr, amountWei, BigInt(platinum), BigInt(gold), BigInt(silver), BigInt(bronze), BigInt(grey));
    await tx.wait();
    return { success: true, message: "Retirement Successful!" };
  } catch (error) {
    let msg = error.message;
    if (msg.includes("Insufficient")) msg = "Insufficient Credits or Balance";
    return { success: false, error: msg };
  }
}
// export async function getFirmAvailablePriorityCredits(firmAddress) {
//   if (!ethers.isAddress(firmAddress)) throw new Error("Invalid address");
  
//   try {
//     const tiers = ['Platinum', 'Gold', 'Silver', 'Bronze', 'Grey'];
//     const credits = {};

//     // Parallel fetch for speed
//     const promises = tiers.map(tier => getTierPoolPriorityIdsByFirmUnretired(firmAddress, tier));
//     const results = await Promise.all(promises);

//     tiers.forEach((tier, index) => {
//       const unretiredIds = results[index];
//       const count = unretiredIds.length;
      
//       credits[tier.toLowerCase()] = {
//         priorityReserveCount: count,
//         creditIds: unretiredIds
//       };
      
//       if (count > 0) {
//         console.log(`✅ ${tier}: Found ${count} credits (IDs: ${unretiredIds.join(', ')})`);
//       }
//     });

//     return credits;
//   } catch (error) {
//     console.error("Get Firm Priority Credits Error:", error);
//     throw error;
//   }
// }
// --- 27. GET UNRETIRED PRIORITY IDS (Firm-Specific) ---
// This returns ONLY priority unretired credits for a firm (not general pool)
export async function getTierPoolPriorityIdsByFirmUnretired(firmAddress, tier) {
  if (!firmAddress) throw new Error("Invalid Address");
  
  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    
    // 1. EXACT ABI MATCH
    // This matches the function signature in your TierPoolManagement.sol:
    // function getTierPoolPriorityIdsByFirmUnretired(address firmAddress, string memory tier) external view returns (uint256[] memory)
    const customABI = [
      "function getTierPoolPriorityIdsByFirmUnretired(address firmAddress, string memory tier) external view returns (uint256[] memory)"
    ];
    
    const tierPoolContract = new ethers.Contract(
      TIER_POOL_MGMT_ADDRESS,
      customABI,
      provider
    );

    // 2. CALL THE FUNCTION
    console.log(`Fetching unretired priority IDs for ${tier} at ${firmAddress}...`);
    const ids = await tierPoolContract.getTierPoolPriorityIdsByFirmUnretired(firmAddress, tier);
    
    // 3. CONVERT RESULT
    // Ethers returns a ProxyArray of BigInts. We map them to standard Numbers.
    const numericIds = ids.map(id => Number(id));
    
    console.log(`Result for ${tier}:`, numericIds);
    return numericIds;

  } catch (error) {
    console.error(`Error in getTierPoolPriorityIdsByFirmUnretired for ${tier}:`, error);
    // Return empty array instead of throwing, so the UI doesn't crash
    return [];
  }
}

// --- 28. GET RETIRED IDS (Correct Solidity Name) ---
export async function getTierPoolPriorityIdsByFirmRetired(firmAddress, tier) {
  if (!firmAddress) throw new Error("Invalid Address");

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const { tierPoolMgmt } = await getContracts(provider);

    // Calling the exact Solidity function name: getRetiredCreditIds
    const ids = await tierPoolMgmt.getRetiredCreditIds(firmAddress, tier);
    
    return ids.map(id => Number(id));
  } catch (error) {
    console.error(`Error fetching retired IDs for ${tier}:`, error);
    throw error;
  }
}

export const getFirmRetiredGeneralCreditIdsByTier = async (firmAddress, tier) => {
    if (!firmAddress) throw new Error("Invalid Address");
  
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { tierPoolMgmt } = await getContracts(provider);
  
      // Call the contract
      const creditIds = await tierPoolMgmt.getFirmRetiredGeneralCreditIds(firmAddress, tier);
      
      // Convert BigInt array to Numbers
      return creditIds.map(id => Number(id)); 
    } catch (error) {
      console.error(`Error fetching retired general IDs for ${tier}:`, error);
      throw error;
    }
  };
  
  // --- 30. GET TCO2 CREDIT DETAILS (CreditMgmt) ---
  export const getTCO2Credit = async (creditId) => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { creditMgmt } = await getContracts(provider);
  
      const credit = await creditMgmt.getTCO2Credit(creditId);
      
      // Map struct array to object
      return {
        id: Number(credit.id), // or credit[0]
        tier: credit.tier,
        location: credit.location,
        coordinates: credit.coordinates,
        owner: credit.owner,
        isRetired: credit.isRetired,
        // Add extra fields if your struct has them
        carbonAmount: Number(credit.carbonAmount || 0), 
        verificationStandard: credit.verificationStandard || "Unknown",
        projectType: credit.projectType || "Unknown"
      };
    } catch (error) {
      console.error(`Error fetching Credit ${creditId}:`, error);
      throw error;
    }
  };
  
  // --- 31. CREATE TCO2 CREDIT (Write Function) ---
  export async function createTCO2Credit(addr, tier, location, coordinates) {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const { creditMgmt } = await getContracts(signer);
  
      console.log("Creating Credit...");
      
      // MetaMask handles gas estimation automatically. 
      // We only pass the arguments.
      const tx = await creditMgmt.createTCO2Credit(tier, location, coordinates);
      
      const receipt = await tx.wait();
      return { success: true, hash: receipt.hash, message: "Credit Created!" };
  
    } catch (error) {
      console.error("Error creating TCO2 credit:", error);
      throw error;
    }
  }
  
  // --- 32. GET ALL FIRMS HISTORY (The "Discovery" Function) ---
  export async function getAllFirmsCreditAssignmentHistory() {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const { firmMgmt, creditMgmt } = await getContracts(provider);
  
      console.log("Scanning network for registered firms...");
  
      // 1. Discovery Phase: Find all firms
      // We look for 'FirmRegistered' events to know who exists
      const filter = firmMgmt.filters.FirmRegistered();
      const logs = await firmMgmt.queryFilter(filter);
      
      // Extract unique addresses using a Set
      const uniqueFirms = new Set(logs.map(log => log.args[0])); // args[0] is firm address
      const firmAddresses = Array.from(uniqueFirms);
  
      console.log(`Found ${firmAddresses.length} registered firms on-chain.`);
  
      // 2. Fetch History Phase
      const allFirmsHistory = {};
      let totalTransactions = 0;
  
      // Fetch in parallel for speed
      const historyPromises = firmAddresses.map(async (firmAddr) => {
          // Reuse our existing single-firm history function
          const history = await getCreditAssignmentHistory(firmAddr);
          return { firmAddr, history };
      });
  
      const results = await Promise.all(historyPromises);
  
      const firmsWithHistory = {};
      const firmsWithoutHistory = [];
  
      // 3. Aggregate Results
      results.forEach(({ firmAddr, history }) => {
          if (history.success && history.data.length > 0) {
              firmsWithHistory[firmAddr] = history;
              totalTransactions += history.data.length;
          } else {
              firmsWithoutHistory.push(firmAddr);
          }
      });
  
      console.log(`=== SCAN COMPLETE ===`);
      console.log(`Total Tx Found: ${totalTransactions}`);
  
      return {
        success: true,
        data: {
          firmsWithHistory,
          summary: {
            totalFirmsChecked: firmAddresses.length,
            firmsWithHistory: Object.keys(firmsWithHistory).length,
            firmsWithoutHistory: firmsWithoutHistory.length,
            totalTransactions,
            firmsWithoutHistoryList: firmsWithoutHistory
          }
        }
      };
  
    } catch (error) {
      console.error("Error fetching global history:", error);
      return { success: false, error: error.message };
    }
  }
  
  // --- 33. SPECIFIC FIRMS HISTORY ---
  export async function getCreditHistoryForSpecificFirms(firmAddresses) {
    if (!Array.isArray(firmAddresses) || firmAddresses.length === 0) {
      return { success: false, error: "Firm addresses array required" };
    }
  
    const results = {};
  
    for (const firmAddr of firmAddresses) {
      try {
        // Reuse existing function
        // Note: We import it from this same file if using modules, 
        // or just call it directly since it's defined above.
        const result = await getCreditAssignmentHistory(firmAddr);
        results[firmAddr] = result;
      } catch (error) {
        results[firmAddr] = { success: false, error: error.message };
      }
    }
  
    return { success: true, data: results };
  }
  
// ============================================
// CLIENT-SIDE AMM UTILITIES (Reduce Blockchain Calls)
// ============================================
// Use these functions for local price/slippage calculations without calling the blockchain.
// They use the Uniswap V2 constant product formula: x * y = k

/**
 * Calculate the output amount for a swap using constant product formula
 * @param {number} amountIn - Input amount
 * @param {number} reserveIn - Reserve of input token
 * @param {number} reserveOut - Reserve of output token
 * @param {number} feePercent - Fee percentage (default 0.3% for Uniswap V2)
 * @returns {number} Output amount after swap
 */
export function calculateSwapOutput(amountIn, reserveIn, reserveOut, feePercent = 0.3) {
  if (amountIn <= 0 || reserveIn <= 0 || reserveOut <= 0) return 0;
  
  // Uniswap V2 uses 0.3% fee (factor = 997/1000)
  const amountInWithFee = amountIn * (1 - feePercent / 100);
  const numerator = amountInWithFee * reserveOut;
  const denominator = reserveIn + amountInWithFee;
  
  return numerator / denominator;
}

/**
 * Calculate the price of token A in terms of token B
 * @param {number} reserveA - Reserve of token A
 * @param {number} reserveB - Reserve of token B
 * @returns {number} Price of 1 unit of token A in token B
 */
export function calculateSpotPrice(reserveA, reserveB) {
  if (reserveA <= 0) return 0;
  return reserveB / reserveA;
}

/**
 * Calculate price impact percentage for a given trade
 * @param {number} amountIn - Input amount
 * @param {number} reserveIn - Reserve of input token
 * @param {number} reserveOut - Reserve of output token
 * @returns {number} Price impact as a percentage
 */
export function calculatePriceImpact(amountIn, reserveIn, reserveOut) {
  if (amountIn <= 0 || reserveIn <= 0 || reserveOut <= 0) return 0;
  
  // Spot price before trade
  const spotPriceBefore = reserveOut / reserveIn;
  
  // Get output amount
  const amountOut = calculateSwapOutput(amountIn, reserveIn, reserveOut);
  
  // Effective price
  const effectivePrice = amountOut / amountIn;
  
  // Price impact = (spotPrice - effectivePrice) / spotPrice * 100
  const priceImpact = ((spotPriceBefore - effectivePrice) / spotPriceBefore) * 100;
  
  return Math.abs(priceImpact);
}

/**
 * Calculate slippage between expected and actual output
 * @param {number} expectedOutput - Expected output (from spot price)
 * @param {number} actualOutput - Actual output (from AMM formula)
 * @returns {number} Slippage percentage
 */
export function calculateSlippage(expectedOutput, actualOutput) {
  if (expectedOutput <= 0) return 0;
  return ((expectedOutput - actualOutput) / expectedOutput) * 100;
}

/**
 * Generate price curve data for visualization (local calculation)
 * @param {number} usdcReserve - Current USDC reserve in pool
 * @param {number} bctReserve - Current BCT reserve in pool
 * @param {number} maxTradeAmount - Maximum trade amount for the chart
 * @param {number} steps - Number of data points
 * @param {boolean} isSelling - True if selling BCT, false if buying
 * @returns {Array} Array of {amount, price, output, priceImpact}
 */
export function generatePriceCurveData(usdcReserve, bctReserve, maxTradeAmount, steps = 20, isSelling = true) {
  const data = [];
  
  for (let i = 0; i <= steps; i++) {
    const amount = (maxTradeAmount / steps) * i;
    
    if (amount === 0) {
      data.push({
        amount: 0,
        price: isSelling ? (usdcReserve / bctReserve) : (bctReserve / usdcReserve),
        output: 0,
        priceImpact: 0
      });
      continue;
    }
    
    let output, priceImpact;
    
    if (isSelling) {
      // Selling BCT for USDC
      output = calculateSwapOutput(amount, bctReserve, usdcReserve);
      priceImpact = calculatePriceImpact(amount, bctReserve, usdcReserve);
    } else {
      // Buying BCT with USDC
      output = calculateSwapOutput(amount, usdcReserve, bctReserve);
      priceImpact = calculatePriceImpact(amount, usdcReserve, bctReserve);
    }
    
    const effectivePrice = output / amount;
    
    data.push({
      amount: Number(amount.toFixed(4)),
      price: Number(effectivePrice.toFixed(6)),
      output: Number(output.toFixed(4)),
      priceImpact: Number(priceImpact.toFixed(2))
    });
  }
  
  return data;
}

/**
 * Calculate the invariant K from pool reserves
 * @param {number} reserveA - Reserve A
 * @param {number} reserveB - Reserve B
 * @returns {number} The K invariant
 */
export function calculateInvariant(reserveA, reserveB) {
  return reserveA * reserveB;
}

/**
 * Simulate multiple trades to generate historical-like price data
 * Useful for generating demo/simulated charts when actual history isn't available
 * @param {number} basePrice - Starting price
 * @param {number} volatility - Price volatility (0.01 = 1%)
 * @param {number} dataPoints - Number of data points to generate
 * @returns {Array} Array of {timestamp, price}
 */
export function generateSimulatedPriceHistory(basePrice, volatility = 0.05, dataPoints = 30) {
  const history = [];
  let currentPrice = basePrice;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  
  for (let i = dataPoints; i >= 0; i--) {
    // Random walk with mean reversion
    const change = (Math.random() - 0.5) * 2 * volatility * currentPrice;
    currentPrice = Math.max(0.001, currentPrice + change);
    
    history.push({
      timestamp: new Date(now - (i * dayMs)).toISOString(),
      price: Number(currentPrice.toFixed(6))
    });
  }
  
  return history;
}


export async function getFirmComprehensiveStats(firmAddress) {
  if (!ethers.isAddress(firmAddress)) throw new Error("Invalid address");

  try {
    const provider = new ethers.BrowserProvider(window.ethereum);
    
    // ABI for the Pointer Strategy
    const customABI = [
      // 1. Get ALL Priority IDs (History)
      "function getFirmCreditIds(address firm, string tier) external view returns (uint256[])",
      // 2. Get The Pointer (Split point between Retired/Unretired)
      "function getRetiredPointer(address firm, string tier) external view returns (uint256)",
      // 3. Get Retired General IDs (Firm Specific)
      "function getFirmRetiredGeneralCreditIds(address firm, string tier) external view returns (uint256[])"
    ];

    const contract = new ethers.Contract(TIER_POOL_MGMT_ADDRESS, customABI, provider);
    const tiers = ['Platinum', 'Gold', 'Silver', 'Bronze', 'Grey'];
    
    const stats = {};

    console.log("Fetching comprehensive firm stats (Pointer Strategy)...");

    const promises = tiers.map(async (tier) => {
      try {
        // Parallel Fetch
        const [allPriorityIdsBig, pointerBig, retiredGeneralIdsBig] = await Promise.all([
          contract.getFirmCreditIds(firmAddress, tier),
          contract.getRetiredPointer(firmAddress, tier),
          contract.getFirmRetiredGeneralCreditIds(firmAddress, tier)
        ]);

        // Convert BigInts to Numbers
        const allPriorityIds = allPriorityIdsBig.map(id => Number(id));
        const retiredGeneralIds = retiredGeneralIdsBig.map(id => Number(id));
        const pointer = Number(pointerBig);

        // --- THE POINTER LOGIC ---
        // As per your request:
        // Retired = Index 0 to pointer-1
        // Unretired = Index pointer to end
        
        const retiredPriorityIds = allPriorityIds.slice(0, pointer);
        const unretiredPriorityIds = allPriorityIds.slice(pointer);

        return {
          tier: tier.toLowerCase(),
          data: {
            // 1. Unretired Priority (For Allocation/Spending)
            unretiredPriorityIds, 
            
            // 2. Retired Priority (Burned History)
            retiredPriorityIds,   
            
            // 3. Retired General (Community Contribution)
            retiredGeneralIds,    

            // Helper stats
            totalPriorityHistory: allPriorityIds.length,
            pointerLocation: pointer
          }
        };

      } catch (err) {
        console.warn(`Error fetching ${tier}:`, err);
        return { 
          tier: tier.toLowerCase(), 
          data: { 
            unretiredPriorityIds: [], 
            retiredPriorityIds: [], 
            retiredGeneralIds: [] 
          } 
        };
      }
    });

    const results = await Promise.all(promises);

    results.forEach(res => {
      stats[res.tier] = res.data;
    });

    return stats;

  } catch (error) {
    console.error("Comprehensive Stats Error:", error);
    throw error;
  }
}

// Helper for the Retire.jsx specific "Available" count
export async function getFirmAvailablePriorityCredits(firmAddress) {
  const stats = await getFirmComprehensiveStats(firmAddress);
  const credits = {};
  
  Object.keys(stats).forEach(tier => {
    credits[tier] = {
      priorityReserveCount: stats[tier].unretiredPriorityIds.length,
      creditIds: stats[tier].unretiredPriorityIds
    };
  });
  
  return credits;
}

