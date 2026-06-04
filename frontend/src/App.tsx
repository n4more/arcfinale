import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#e879f9";

const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "message", type: "string" }, { name: "beneficiaries", type: "address[]" }, { name: "shares", type: "uint256[]" }, { name: "releaseAfter", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "contribute", type: "function", stateMutability: "payable", inputs: [{ name: "legacyId", type: "uint256" }], outputs: [] },
  { name: "release", type: "function", stateMutability: "nonpayable", inputs: [{ name: "legacyId", type: "uint256" }], outputs: [] },
  { name: "getLegacy", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "message", type: "string" }, { name: "beneficiaries", type: "address[]" }, { name: "shares", type: "uint256[]" }, { name: "totalFunds", type: "uint256" }, { name: "releaseAfter", type: "uint256" }, { name: "released", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyLegacies", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMyTributes", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalLegacies", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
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

type Legacy = { creator: string; message: string; beneficiaries: string[]; shares: bigint[]; totalFunds: bigint; releaseAfter: bigint; released: boolean; createdAt: bigint };

function LegacyCard({ id }: { id: bigint }) {
  const [contribAmt, setContribAmt] = useState("0.01");
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLegacy", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const l = data as Legacy;
  const canRelease = !l.released && Date.now() / 1000 >= Number(l.releaseAfter);
  const totalShares = l.shares.reduce((sum, s) => sum + s, 0n);
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>Legacy #{id.toString()}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: l.released ? "#1e2533" : canRelease ? ACCENT + "22" : "#15803d22", color: l.released ? "#64748b" : canRelease ? ACCENT : "#4ade80" }}>
          {l.released ? "Released" : canRelease ? "Ready to Release" : "Locked"}
        </span>
      </div>
      <div style={{ fontSize: 14, color: "#94a3b8", marginBottom: 10, fontStyle: "italic" as const }}>"{l.message}"</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Total Funds: <span style={{ color: ACCENT, fontWeight: 700 }}>{formatEther(l.totalFunds)} ETH</span></div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>
        Releases: {new Date(Number(l.releaseAfter) * 1000).toLocaleDateString()}
      </div>
      <div style={{ marginBottom: 12 }}>
        {l.beneficiaries.map((addr, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8", padding: "4px 0", borderBottom: "1px solid #1e2533" }}>
            <span>{addr.slice(0, 14)}...</span>
            <span style={{ color: ACCENT }}>{totalShares > 0n ? Math.round(Number(l.shares[i] * 100n / totalShares)) : 0}%</span>
          </div>
        ))}
      </div>
      {!l.released && (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="number" style={{ ...s.input, marginBottom: 0, width: 110 }} value={contribAmt} onChange={e => setContribAmt(e.target.value)} step="0.01" />
          <button style={{ ...s.btn, fontSize: 12, padding: "8px 14px", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "contribute", args: [id], value: parseEther(contribAmt || "0") })} disabled={isPending || isLoading}>Contribute</button>
          {canRelease && <button style={{ ...s.btn, background: ACCENT, fontSize: 12, padding: "8px 14px", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "release", args: [id] })} disabled={isPending || isLoading}>Release Funds</button>}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"my" | "tributes" | "create">("my");
  const [form, setForm] = useState({ message: "", releaseDate: "", beneficiaries: [{ addr: "", share: "100" }] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myLegacies } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyLegacies" });
  const { data: myTributes } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyTributes" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalLegacies" });

  const handleCreate = () => {
    const beneficiaries = form.beneficiaries.map(b => b.addr) as `0x${string}`[];
    const shares = form.beneficiaries.map(b => BigInt(b.share));
    const releaseAfter = BigInt(Math.floor(new Date(form.releaseDate).getTime() / 1000));
    writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.message, beneficiaries, shares, releaseAfter] });
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🕊️ ArcFinale</div><div style={{ fontSize: 13, color: "#64748b" }}>On-chain legacy & tributes • {total?.toString() ?? 0} legacies</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to create your legacy</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "my")} onClick={() => setTab("my")}>My Legacies</button>
            <button style={s.tab(tab === "tributes")} onClick={() => setTab("tributes")}>I'm Beneficiary</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create Legacy</button>
          </div>
          {tab === "my" && <div>{(myLegacies as bigint[])?.length ? (myLegacies as bigint[]).map(id => <LegacyCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No legacies created yet</div>}</div>}
          {tab === "tributes" && <div>{(myTributes as bigint[])?.length ? (myTributes as bigint[]).map(id => <LegacyCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>Not added as beneficiary yet</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 8 }}>Create Your Legacy</div>
              <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 16 }}>Set up an on-chain fund that releases to your chosen beneficiaries after a date.</div>
              <label style={s.label}>Message to Leave</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Your final words, memories, or instructions..." />
              <label style={s.label}>Release Date</label>
              <input type="datetime-local" style={s.input} value={form.releaseDate} onChange={e => setForm({ ...form, releaseDate: e.target.value })} />
              <label style={s.label}>Beneficiaries & Shares</label>
              {form.beneficiaries.map((b, i) => (
                <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <input style={{ ...s.input, marginBottom: 0, flex: 3 }} value={b.addr} onChange={e => { const bs = [...form.beneficiaries]; bs[i].addr = e.target.value; setForm({ ...form, beneficiaries: bs }); }} placeholder="0x address..." />
                  <input type="number" style={{ ...s.input, marginBottom: 0, flex: 1 }} value={b.share} onChange={e => { const bs = [...form.beneficiaries]; bs[i].share = e.target.value; setForm({ ...form, beneficiaries: bs }); }} placeholder="Share" />
                </div>
              ))}
              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <button style={{ ...s.btn, background: "#1e2533", color: "#94a3b8", fontSize: 12, padding: "6px 12px" }} onClick={() => setForm({ ...form, beneficiaries: [...form.beneficiaries, { addr: "", share: "100" }] })}>+ Add Beneficiary</button>
                {form.beneficiaries.length > 1 && <button style={{ ...s.btn, background: "#1e2533", color: "#94a3b8", fontSize: 12, padding: "6px 12px" }} onClick={() => setForm({ ...form, beneficiaries: form.beneficiaries.slice(0, -1) })}>- Remove</button>}
              </div>
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={handleCreate} disabled={isPending || confirming}>
                {isPending || confirming ? "Creating..." : "Create Legacy 🕊️"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
