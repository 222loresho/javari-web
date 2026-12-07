import { useState, useEffect } from "react";
import api from "./api";
import { fmtKsh } from "./format";
import { printBill as printBillReceipt } from "./print";
import { CheckCircle2, User, ChevronUp, ChevronDown, Printer } from "lucide-react";

export default function ClearedBills() {
  const [orders,   setOrders]   = useState([]);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => { api.get("/orders/completed").then(r => setOrders(r.data)).catch(()=>{}); }, []);

  const printBill = (o) => printBillReceipt(o);

  return (
    <div style={{padding:"14px"}}>
      <div className="section-title" style={{padding:0,marginBottom:"16px"}}><CheckCircle2 size={16}/> Cleared Bills</div>
      {orders.length===0 && <p className="text-muted">No cleared bills yet</p>}
      {orders.map(o => (
        <div key={o.id} className="bill-card">
          <div className="bill-header">
            <div className="bill-id">
              <span className="bill-num">{o.order_number}</span>
              <span className="bill-table">{o.table_name}</span>
              <span className="text-muted text-sm" style={{display:"inline-flex",alignItems:"center",gap:"4px"}}><User size={12}/> {o.waiter_name}</span>
            </div>
            <span className="text-green text-bold">{fmtKsh(o.total)}</span>
          </div>
          <div className="text-muted text-sm" style={{marginBottom:"10px"}}>{new Date(o.created_at).toLocaleString()}</div>
          <div style={{display:"flex",gap:"8px"}}>
            <button className="btn btn-ghost btn-sm" onClick={() => setExpanded(expanded===o.id?null:o.id)}>{expanded===o.id?<><ChevronUp size={12}/> Hide</>:<><ChevronDown size={12}/> Items</>}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => printBill(o)}><Printer size={13}/> Reprint</button>
          </div>
          {expanded===o.id && (
            <div style={{marginTop:"10px",borderTop:"1px solid var(--card)",paddingTop:"10px"}}>
              {o.items.map((i,idx) => (
                <div key={idx} className="flex-between text-sm" style={{marginBottom:"4px"}}>
                  <span>{i.product_name} ×{i.quantity}</span><span>{fmtKsh(i.subtotal)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
