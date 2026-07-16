import { NextResponse } from "next/server";

const RPC_URL =
  process.env.NEXT_PUBLIC_RHC_RPC_URL ??
  "https://rpc.mainnet.chain.robinhood.com";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.text();
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
  const data = await res.text();
  return new NextResponse(data, {
    status: res.status,
    headers: { "content-type": "application/json" },
  });
}
