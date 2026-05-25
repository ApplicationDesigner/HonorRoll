import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#f472b6";

const ABI = [
  { name: "nominate", type: "function", stateMutability: "nonpayable", inputs: [{ name: "nominee", type: "address" }, { name: "reason", type: "string" }, { name: "category", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getNomination", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "nominator", type: "address" }, { name: "nominee", type: "address" }, { name: "reason", type: "string" }, { name: "category", type: "string" }, { name: "votes", type: "uint256" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "nominator", type: "address" }, { name: "nominee", type: "address" }, { name: "reason", type: "string" }, { name: "category", type: "string" }, { name: "votes", type: "uint256" }, { name: "timestamp", type: "uint256" }] }] },
  { name: "getMyNominations", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "hasVoted", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "addr", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "totalVotesReceived", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "totalNominations", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Nom = { nominator: string; nominee: string; reason: string; category: string; votes: bigint };

function NomCard({ nom, idx }: { nom: Nom; idx: number }) {
  const { address } = useAccount();
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  const { data: voted } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasVoted", args: [BigInt(idx), address ?? "0x0000000000000000000000000000000000000000"] });
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <div>
          <span style={{ fontWeight: 700 }}>{nom.nominee.slice(0, 10)}...</span>
          <span style={{ marginLeft: 8, fontSize: 11, padding: "2px 8px", borderRadius: 12, background: "#1e2533", color: "#94a3b8" }}>{nom.category}</span>
        </div>
        <span style={{ color: ACCENT, fontWeight: 700 }}>🏅 {nom.votes.toString()} votes</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{nom.reason}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 10 }}>Nominated by {nom.nominator.slice(0, 10)}...</div>
      {!voted ? (
        <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [BigInt(idx)] })} disabled={isPending || isLoading}>
          {isPending || isLoading ? "Voting..." : "👍 Support"}
        </button>
      ) : <span style={{ fontSize: 12, color: "#4ade80" }}>✓ Supported</span>}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"feed" | "nominate">("feed");
  const [form, setForm] = useState({ nominee: "", reason: "", category: "Builder" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: recent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [20n] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalNominations" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🏅 HonorRoll</div><div style={{ fontSize: 13, color: "#64748b" }}>Nominate community heroes • {total?.toString() ?? 0} nominations</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to nominate or vote</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "feed")} onClick={() => setTab("feed")}>Nominations</button>
            <button style={s.tab(tab === "nominate")} onClick={() => setTab("nominate")}>Nominate</button>
          </div>
          {tab === "feed" && <div>{(recent as Nom[])?.length ? (recent as Nom[]).map((n, i) => <NomCard key={i} nom={n} idx={Number(total ?? 0) - 1 - i} />) : <div style={{ color: "#64748b", padding: 20 }}>No nominations yet</div>}</div>}
          {tab === "nominate" && (
            <div style={s.card}>
              <label style={s.label}>Nominee Address</label>
              <input style={s.input} value={form.nominee} onChange={e => setForm({ ...form, nominee: e.target.value })} placeholder="0x..." />
              <label style={s.label}>Reason</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Why do they deserve recognition?" />
              <label style={s.label}>Category</label>
              <select style={s.input} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {["Builder", "Artist", "Educator", "Helper", "Innovator", "Leader"].map(c => <option key={c}>{c}</option>)}
              </select>
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "nominate", args: [form.nominee as `0x${string}`, form.reason, form.category] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Nominating..." : "Nominate 🏅"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
