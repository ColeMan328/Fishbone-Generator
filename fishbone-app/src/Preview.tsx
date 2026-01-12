import Fishbone from "./Fishbone";
import type { Cause } from "./types";

function loadData(): { problem: string; causes: Cause[] } {
  try {
    const raw = sessionStorage.getItem("fishbone-data");
    if (!raw) return { problem: "", causes: [] };
    const parsed = JSON.parse(raw);
    return {
      problem: parsed.problem || "",
      causes: parsed.causes || [],
    };
  } catch {
    return { problem: "", causes: [] };
  }
}

export default function Preview() {
  const { problem, causes } = loadData();
  return (
    <div style={{height:"100vh",display:"flex",flexDirection:"column"}}>
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",borderBottom:"1px solid #ddd",background:"#f5f5f5"}}>
        <button onClick={() => history.back()}>? Back</button>
        <h2 style={{margin:0}}>Preview</h2>
        <div style={{marginLeft:"auto",fontSize:12,color:"#666"}}>Read-only preview</div>
      </div>
      <div style={{flex:1,display:"flex",padding:12}}>
        <div style={{flex:1,background:"transparent"}}>
          <Fishbone problem={problem} causes={causes} />
        </div>
      </div>
    </div>
  );
}
