/**
 * Blockscout client for Robinhood Chain (mainnet, chainId 4663).
 * Uses the Etherscan-compatible v1 API on the RHC explorer instance,
 * which supports token transfers without requiring Blockscout Pro.
 *
 * Base: https://robinhoodchain.blockscout.com/api
 * Docs: https://docs.blockscout.com/devs/apis/eth-rpc-api
 */

const RHC_EXPLORER_API = "https://robinhoodchain.blockscout.com/api";

export interface BlockscoutTokenTransfer {
  hash: string;           // transaction hash
  blockNumber: string;    // decimal string
  timeStamp: string;      // unix timestamp string
  from: string;           // address
  to: string;             // address
  value: string;          // token amount (raw)
  tokenName: string;
  tokenSymbol: string;
  tokenDecimal: string;
  contractAddress: string;
  confirmations: string;
}

export class BlockscoutClient {
  constructor(
    private readonly apiKey: string | undefined = process.env.BLOCKSCOUT_API_KEY,
    private readonly base: string = RHC_EXPLORER_API,
  ) {}

  private async get<T>(params: Record<string, string>, retries = 3): Promise<T> {
    const url = new URL(this.base);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    if (this.apiKey) url.searchParams.set("apikey", this.apiKey);

    for (let attempt = 0; attempt <= retries; attempt++) {
      const res = await fetch(url.toString(), { headers: { accept: "application/json" } });
      if (res.status === 429 || res.status >= 500) {
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }
        throw new Error(`Blockscout ${res.status} ${res.statusText}`);
      }
      if (!res.ok) throw new Error(`Blockscout ${res.status} ${res.statusText}`);

      const data = await res.json() as { status: string; message: string; result: T };
      if (data.status !== "1") {
        if (
          data.message === "No transactions found" ||
          data.message === "No token transfers found"
        ) {
          return [] as unknown as T;
        }
        throw new Error(`Blockscout API error: ${data.message}`);
      }
      return data.result;
    }
    throw new Error("Blockscout: max retries exceeded");
  }

  /** All ERC-20 token transfers touching `wallet` on RHC mainnet (paginated). */
  async tokenTransfers(wallet: string): Promise<BlockscoutTokenTransfer[]> {
    const out: BlockscoutTokenTransfer[] = [];
    let page = 1;
    const offset = 100;

    while (page <= 20) {
      const items = await this.get<BlockscoutTokenTransfer[]>({
        module: "account",
        action: "tokentx",
        address: wallet,
        page: String(page),
        offset: String(offset),
        sort: "asc",
      });
      out.push(...items);
      if (items.length < offset) break;
      page++;
    }
    return out;
  }
}
