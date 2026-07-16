import { BLOCKSCOUT_PRO_API_BASE } from "@assay/shared";

/**
 * Thin client over the Blockscout Pro API for Robinhood Chain (mainnet, chainId 4663).
 * Docs: https://docs.blockscout.com/devs/apis  (Pro API scopes by chainId in the path)
 *
 * NOTE: the Pro API is mainnet-only for RHC — testnet is not supported yet.
 */
export interface BlockscoutTokenTransfer {
  transaction_hash: string;
  block_number: number;
  timestamp: string;
  from: { hash: string };
  to: { hash: string };
  total: { value: string; decimals: string };
  token: { address: string; symbol: string; decimals: string };
}

export interface BlockscoutTx {
  hash: string;
  block_number: number;
  timestamp: string;
  method?: string;
  status: string;
}

export class BlockscoutClient {
  constructor(
    private readonly apiKey: string | undefined = process.env.BLOCKSCOUT_API_KEY,
    private readonly base: string = BLOCKSCOUT_PRO_API_BASE,
  ) {}

  private async get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
    const url = new URL(`${this.base}${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    if (this.apiKey) url.searchParams.set("apikey", this.apiKey);
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) {
      throw new Error(`Blockscout ${res.status} ${res.statusText} for ${url.pathname}`);
    }
    return (await res.json()) as T;
  }

  /** All token transfers touching `wallet` (paginated; follows next_page_params). */
  async tokenTransfers(wallet: string): Promise<BlockscoutTokenTransfer[]> {
    const out: BlockscoutTokenTransfer[] = [];
    let params: Record<string, string> = {};
    // Guard against runaway pagination in v1.
    for (let page = 0; page < 20; page++) {
      const data = await this.get<{
        items: BlockscoutTokenTransfer[];
        next_page_params: Record<string, string> | null;
      }>(`/api/v2/addresses/${wallet}/token-transfers`, params);
      out.push(...(data.items ?? []));
      if (!data.next_page_params) break;
      params = Object.fromEntries(
        Object.entries(data.next_page_params).map(([k, v]) => [k, String(v)]),
      );
    }
    return out;
  }
}
