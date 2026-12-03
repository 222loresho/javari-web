import { useState, useEffect, useRef } from "react";
import api from "./api";
import { fmtKsh } from "./format";
import { productImage, monogram } from "./menuImages";
import { ShoppingCart, Armchair, ReceiptText, LogOut, Users, User, Clock, Printer, CreditCard, Save, RefreshCw, BadgeCheck, ClipboardList, StickyNote, X, Pencil, Inbox, CheckCircle2, Lock, AlertTriangle, XCircle, Search, LayoutDashboard, MousePointerClick, ScanLine, Trash2 } from "lucide-react";


/* ── SplitFields — standalone to prevent re-render keypad loss ─────────── */
function tenderOptions(total) {
  if (!(total > 0)) return [];
  const roundUp = (step) => Math.ceil(total / step) * step;
  const values = [total, roundUp(50), roundUp(100), roundUp(500), roundUp(1000)];
  return [...new Set(values.map(v => Math.round(v)))].slice(0, 5);
}

function SplitFields({ splits, setSplits, orderTotal }) {
  const paid   = splits.reduce((a,s) => a+(parseFloat(s.amount)||0), 0);
  const change = paid - orderTotal;
  const short  = orderTotal - paid;
  return (
    <div className="split-wrap">
      <div className="split-label-row">
        <span className="split-label">Payment Method(s)</span>
        <button className="btn-link-add"
          onClick={() => setSplits([...splits,{method:"cash",amount:"",ref:""}])}>+ Add method</button>
      </div>
      {splits.map((split, idx) => (
        <div key={idx} className="split-row">
          <div className="split-top">
            <select className="input" style={{margin:0,flex:1}} value={split.method}
              onChange={e => setSplits(splits.map((s,i) => i===idx?{...s,method:e.target.value,ref:""}:s))}>
              <option value="cash">Cash</option>
              <option value="mpesa">M-Pesa</option>
              <option value="card">Card</option>
              <option value="billout">Billout</option>
            </select>
            <input className="input" type="number" placeholder="Amount" style={{margin:0,flex:1}}
              value={split.amount}
              onChange={e => setSplits(splits.map((s,i) => i===idx?{...s,amount:e.target.value}:s))}/>
            {splits.length > 1 && (
              <button className="btn-icon-sm" onClick={() => setSplits(splits.filter((_,i)=>i!==idx))}><X size={15}/></button>
            )}
          </div>
          {split.method==="mpesa" && (
            <input className="input" style={{margin:0,marginTop:"6px"}}
              placeholder="Mpesa transaction code"
              value={split.ref}
              onChange={e => setSplits(splits.map((s,i) => i===idx?{...s,ref:e.target.value.toUpperCase()}:s))}/>
          )}
          {split.method==="card" && (
            <input className="input" style={{margin:0,marginTop:"6px"}}
              placeholder="Card auth number"
              value={split.ref}
              onChange={e => setSplits(splits.map((s,i) => i===idx?{...s,ref:e.target.value.toUpperCase()}:s))}/>
          )}
          {split.method==="billout" && (
            <input className="input" style={{margin:0,marginTop:"6px"}}
              placeholder="Billout reference"
              value={split.ref}
              onChange={e => setSplits(splits.map((s,i) => i===idx?{...s,ref:e.target.value.toUpperCase()}:s))}/>
          )}
        </div>
      ))}
      {splits.length === 1 && splits[0].method === "cash" && orderTotal > 0 && (
        <div className="tender-chips">
          {tenderOptions(orderTotal).map((value, i) => (
            <button key={value} type="button"
              className={`tender-chip ${parseFloat(splits[0].amount) === value ? "tender-chip-active" : ""}`}
              onClick={() => setSplits([{ ...splits[0], method: "cash", amount: String(value) }])}>
              {i === 0 ? "Exact" : `KSh ${value.toLocaleString("en-KE")}`}
            </button>
          ))}
        </div>
      )}
      <div className="split-total">
        Paid: <strong style={{color:paid>=orderTotal?"var(--green)":"var(--red)"}}>{fmtKsh(paid)}</strong> / {fmtKsh(orderTotal)}
        {change > 0 && <span style={{marginLeft:"10px",color:"var(--green)",fontWeight:"700"}}>Change: {fmtKsh(change.toFixed(0))}</span>}
        {paid > 0 && change < 0 && <span style={{marginLeft:"10px",color:"var(--red)",fontWeight:"700",display:"inline-flex",alignItems:"center",gap:"4px"}}><AlertTriangle size={12}/> Short: {fmtKsh(short.toFixed(0))}</span>}
      </div>
    </div>
  );
}

export default function POS({ user, onLogout, showBills = false, onSwitchToBills, onExit, exitLabel = "Dashboard" }) {
  const [products,        setProducts]        = useState([]);
  const [categories,      setCategories]      = useState([]);
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("vendaura_cart") || "[]"); }
    catch { return []; }
  });
  const [splits, setSplits] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("vendaura_splits") || JSON.stringify([{ method: "cash", amount: "", ref: "" }])); }
    catch { return [{ method: "cash", amount: "", ref: "" }]; }
  });
  const [showPinModal,    setShowPinModal]    = useState(false);
  const [pinInput,        setPinInput]        = useState("");
  const [pinError,        setPinError]        = useState("");
  const [pinLength] = useState(() => Number(localStorage.getItem("pinlen")) || 4);
  const [pendingAction,   setPendingAction]   = useState("save");
  const [message,         setMessage]         = useState("");
  const [search,          setSearch]          = useState("");
  const [selectedCat,     setSelectedCat]     = useState("");
  const [imgErrors,       setImgErrors]       = useState({});
  const [clicks,          setClicks]          = useState(() => {
    try { return JSON.parse(localStorage.getItem("product_clicks")) || {}; } catch { return {}; }
  });
  const [pendingOrders,   setPendingOrders]   = useState([]);
  const [submittedOrders, setSubmittedOrders] = useState([]);
  const [activeOrder,     setActiveOrder]     = useState(null);
  const [showPayModal,    setShowPayModal]    = useState(false);
  const [receipt,         setReceipt]         = useState(null);
  const [view,            setView]            = useState("sales");
  const [cartOpen,        setCartOpen]        = useState(false);
  const [nowTs,           setNowTs]           = useState(Date.now());
  const [showTableEdit,        setShowTableEdit]        = useState(false);
  const [showSubmittedPin,     setShowSubmittedPin]     = useState(false);
  const [submittedPinInput,    setSubmittedPinInput]    = useState("");
  const [submittedPinError,    setSubmittedPinError]    = useState("");
  const [pendingSubmittedOrder,setPendingSubmittedOrder] = useState(null);
  const [selectedWaiter,  setSelectedWaiter]  = useState("all");
  const [noteModal,       setNoteModal]       = useState(null);
  const [noteText,        setNoteText]        = useState("");
  const [scanValue,       setScanValue]       = useState("");
  const [writeBusy,       setWriteBusy]       = useState(false);
  const writeBusyRef = useRef(false);
  const receiptRef = useRef();
  const scanRef    = useRef(null);
  const searchRef  = useRef(null);
  const canTakePayment = ["admin", "manager", "cashier"].includes(user.role);

  useEffect(() => {
    sessionStorage.setItem("vendaura_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const syncProductClicks = (event) => {
      if (event.key !== "product_clicks" && event.key !== null) return;
      try { setClicks(JSON.parse(event.newValue || "{}")); }
      catch { setClicks({}); }
    };
    window.addEventListener("storage", syncProductClicks);
    return () => window.removeEventListener("storage", syncProductClicks);
  }, []);

  useEffect(() => {
    sessionStorage.setItem("vendaura_splits", JSON.stringify(splits));
  }, [splits]);

  const fetchProducts   = () => api.get("/products/").then(r => setProducts(r.data));
  const fetchCategories = () => api.get("/categories/").then(r => setCategories(r.data));

  const fetchOrders = async () => {
    try {
      const [pend, sub, conf] = await Promise.all([
        api.get("/orders/"),
        api.get("/orders/submitted").catch(() => ({ data: [] })),
        api.get("/orders/confirmed").catch(() => ({ data: [] }))
      ]);
      const submitted_in_tables = sub.data.filter(o => o.status === "submitted");
      setPendingOrders([
        ...pend.data.filter(o => o.status === "pending"),
        ...submitted_in_tables
      ]);
      const seen = new Set();
      const all  = [];
      [...sub.data, ...conf.data].forEach(o => {
        if (!seen.has(o.id)) { seen.add(o.id); all.push(o); }
      });
      all.sort((a, b) =>
        new Date(b.submitted_at || b.created_at) - new Date(a.submitted_at || a.created_at)
      );
      setSubmittedOrders(all);
    } catch {}
  };

  useEffect(() => {
    fetchProducts(); fetchCategories(); fetchOrders();
    const iv = setInterval(fetchOrders, 15000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  useEffect(() => {
    if (!cartOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [cartOpen]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const onChange = (e) => { if (!e.matches) setCartOpen(false); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (view !== "tables") return;
    setNowTs(Date.now());
    const t = setInterval(() => setNowTs(Date.now()), 30000);
    return () => clearInterval(t);
  }, [view]);

  useEffect(() => {
    const modalOpen = showPinModal || showSubmittedPin || showPayModal || !!receipt || !!noteModal;
    if (!modalOpen) return;
    if (document.activeElement === scanRef.current) scanRef.current?.blur();
    if (document.activeElement === searchRef.current) searchRef.current?.blur();
  }, [showPinModal, showSubmittedPin, showPayModal, receipt, noteModal]);

  useEffect(() => {
    if (view !== "sales") return;
    if (showPinModal || showSubmittedPin || showPayModal || receipt || noteModal) return;
    if (!window.matchMedia("(min-width: 901px) and (pointer: fine)").matches) return;
    scanRef.current?.focus();
  }, [view, showPinModal, showSubmittedPin, showPayModal, receipt, noteModal]);

  useEffect(() => {
    if (view !== "sales") return;
    const onKey = (e) => {
      if (showPinModal || showSubmittedPin || showPayModal || receipt || noteModal) return;
      if (e.key === "F2") {
        e.preventDefault();
        scanRef.current?.focus();
        scanRef.current?.select();
      } else if (e.key === "F3") {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, showPinModal, showSubmittedPin, showPayModal, receipt, noteModal]);

  const filteredProducts = products.filter(p => {
    const q  = search.trim().toLowerCase();
    const ms = !q || p.name.toLowerCase().includes(q) || (p.barcode || "").toLowerCase().includes(q);
    const mc = !selectedCat || p.category_id === parseInt(selectedCat);
    return ms && mc;
  });

  const catCounts = products.reduce((m, p) => {
    if (p.category_id != null) m[p.category_id] = (m[p.category_id] || 0) + 1;
    return m;
  }, {});

  const submitScan = (e) => {
    if (e) e.preventDefault();
    const code = scanValue.trim();
    if (!code) return;
    setScanValue("");
    const product = products.find(p => (p.barcode || "").toLowerCase() === code.toLowerCase());
    if (!product) {
      setMessage(`No product uses barcode ${code}`);
      scanRef.current?.focus();
      return;
    }
    addToCart(product);
    setMessage(`${product.name} added`);
    scanRef.current?.focus();
  };

  const addToCart = (product) => {
    setCart(prev => {
      const ex = prev.find(i => i.product_id === product.id);
      if (ex) return prev.map(i => i.product_id === product.id
        ? { ...i, quantity: i.quantity + 1, subtotal: (i.quantity + 1) * i.price } : i);
      return [...prev, { product_id: product.id, product_name: product.name, price: product.price, quantity: 1, subtotal: product.price, unit: product.unit || "pc" }];
    });
    setClicks(prev => {
      const next = { ...prev, [product.id]: (prev[product.id] || 0) + 1 };
      localStorage.setItem("product_clicks", JSON.stringify(next));
      return next;
    });
  };

  const resetClicks = () => {
    setClicks({});
    localStorage.removeItem("product_clicks");
  };

  useEffect(() => {
    if (cart.length === 0) resetClicks();
  }, [cart.length]);

  const clearCartItems = () => {
    setCart([]);
    resetClicks();
  };

  const removeFromCart = (id) => {
    const remaining = cart.filter(i => i.product_id !== id);
    setCart(remaining);
    if (!remaining.length) resetClicks();
  };
  const updateQty = (id, delta) => {
    const removesLastItem = cart.length === 1 && cart[0].product_id === id && cart[0].quantity + delta <= 0;
    setCart(c => c.map(i => {
    if (i.product_id !== id) return i;
    const q = i.quantity + delta;
    return q <= 0 ? null : { ...i, quantity: q, subtotal: q * i.price };
    }).filter(Boolean));
    if (removesLastItem) resetClicks();
  };

  const total        = cart.reduce((s, i) => s + i.subtotal, 0);
  const tableAgeMin  = (iso) => Math.max(0, Math.floor((nowTs - new Date(iso).getTime()) / 60000));
  const fmtAge       = (m) => m < 1 ? "new" : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m/60)}h ${String(m%60).padStart(2,"0")}m` : `${Math.floor(m/1440)}d`;
  const ageTone      = (m) => m >= 60 ? "age-hot" : m >= 30 ? "age-warn" : "";
  const initialsOf   = (n) => (n || "?").trim().split(/\s+/).map(s => s[0]).slice(0, 2).join("").toUpperCase();
  const tablesValue  = pendingOrders.reduce((s, o) => s + (o.total || 0), 0);
  const oldestMin    = pendingOrders.reduce((m, o) => Math.max(m, tableAgeMin(o.created_at)), 0);
  const resetPayment = () => setSplits([{ method: "cash", amount: "", ref: "" }]);

  const beginWrite = () => {
    if (writeBusyRef.current) return false;
    writeBusyRef.current = true;
    setWriteBusy(true);
    return true;
  };

  const endWrite = () => {
    writeBusyRef.current = false;
    setWriteBusy(false);
  };

  const clearCart = () => {
    if (!window.confirm("Clear the cart?")) return;
    clearCartItems();
    resetPayment();
  };

  const getNextTableNumber = () => {
    if (!pendingOrders.length) return 1;
    const nums = pendingOrders.map(o => {
      const m = o.table_name.match(/Table (\d+)/);
      return m ? parseInt(m[1]) : 0;
    });
    return Math.max(...nums) + 1;
  };

  const loadOrder = (o) => {
    setPendingSubmittedOrder(o);
    setPendingAction("loadOrder");
    setPinInput("");
    setPinError("");
    setShowPinModal(true);
  };

  const doLoadOrder = (o) => {
    setActiveOrder(o);
    setShowTableEdit(true);
    setCart(o.items.map(i => ({ product_id: i.product_id, product_name: i.product_name, price: i.price, quantity: i.quantity, subtotal: i.subtotal })));
    setMessage(`Editing ${o.table_name}`);
  };

  const verifyPin = async (pinValue) => {
    try {
      const res = await api.post("/auth/verify-pin", { pin: pinValue });
      return !!res.data.valid;
    } catch { return false; }
  };

  const handleSubmittedPinKey = async (k) => {
    if (k === "back") { setSubmittedPinInput(p => p.slice(0,-1)); return; }
    if (k === "C")    { setSubmittedPinInput(""); return; }
    if (submittedPinInput.length >= pinLength) return;
    const next = submittedPinInput + k;
    setSubmittedPinInput(next);
    if (next.length !== pinLength) return;
    const ok = await verifyPin(next);
    if (!ok) {
      setSubmittedPinError("Wrong PIN — try again");
      setSubmittedPinInput("");
      return;
    }
    setShowSubmittedPin(false);
    setSubmittedPinError("");
    const o = pendingSubmittedOrder;
    setActiveOrder(o);
    setShowTableEdit(true);
    setCart(o.items.map(i => ({ product_id: i.product_id, product_name: i.product_name, price: i.price, quantity: i.quantity, subtotal: i.subtotal })));
    setMessage(`Editing ${o.table_name}`);
    setPendingSubmittedOrder(null);
  };

  const clearActiveOrder = () => {
    setActiveOrder(null); clearCartItems(); resetPayment(); setMessage(""); setShowTableEdit(false);
  };

  const saveTable = () => {
    if (!cart.length) return setMessage("Cart is empty!");
    setPendingAction("save"); setPinInput(""); setPinError(""); setShowPinModal(true);
  };

  const confirmSaveTable = async () => {
    if (!beginWrite()) return;
    const name = `Table ${getNextTableNumber()}`;
    try {
      const res = await api.post("/orders/", {
        table_name:  name,
        waiter_name: user.name,
        items: cart.map(i => ({ product_id: i.product_id, product_name: i.product_name, quantity: i.quantity, price: i.price, subtotal: i.subtotal, note: i.note||"" })),
        total
      });
      printOrder({ order_number: res.data.order_number, table_name: name, waiter_name: user.name, created_at: new Date().toISOString(), items: cart, total });
      setMessage(`Saved as ${name}!`);
      clearCartItems(); setActiveOrder(null); setShowPinModal(false); fetchOrders();
    } catch { setMessage("Failed to save table. Check the connection and try again."); }
    finally { endWrite(); }
  };

  const updateTable = async () => {
    if (!cart.length) return setMessage("Cart is empty!");
    if (!beginWrite()) return;
    const wasSubmitted = activeOrder.status === "submitted";
    try {
      await api.put(`/orders/${activeOrder.id}`, {
        items: cart.map(i => ({ product_id: i.product_id, product_name: i.product_name, quantity: i.quantity, price: i.price, subtotal: i.subtotal, note: i.note||"" })),
        total
      });
      printOrder({ order_number: activeOrder.order_number, table_name: activeOrder.table_name, waiter_name: user.name, created_at: new Date().toISOString(), items: cart, total });
      if (wasSubmitted) {
        clearCartItems(); setActiveOrder(null); setShowTableEdit(false);
        setMessage(`${activeOrder.table_name} updated — logging out`);
        setTimeout(() => onLogout(), 1500);
      } else {
        setMessage(`${activeOrder.table_name} updated!`);
        clearCartItems(); setActiveOrder(null); setShowTableEdit(false); fetchOrders();
      }
    } catch { setMessage("Failed to update the table. Check the connection and try again."); }
    finally { endWrite(); }
  };

  const validatePayment = (orderTotal) => {
    const paid = splits.reduce((a, s) => a + (parseFloat(s.amount) || 0), 0);
    if (paid < orderTotal) return `Paid KSh ${paid} is less than KSh ${orderTotal}`;
    for (const s of splits) {
      if (!s.amount || parseFloat(s.amount) <= 0) return "Enter amount for all methods";
      if (s.method === "mpesa" && !s.ref.trim()) return "Enter Mpesa code";
      if (s.method === "card"  && !s.ref.trim()) return "Enter card auth number";
    }
    return null;
  };

  const submitPayment = () => {
    const err = validatePayment(activeOrder.total);
    if (err) return setMessage(err);
    setPendingAction("submit"); setPinInput(""); setPinError(""); setShowPinModal(true);
  };

  const confirmSubmitPayment = async () => {
    if (!beginWrite()) return;
    try {
      const method = splits.length === 1 ? splits[0].method : "split";
      await api.post(`/orders/${activeOrder.id}/submit`, { payment_method: method, splits });
      setMessage("Payment submitted! Awaiting cashier confirmation.");
      const sid = activeOrder.id;
      setPendingOrders(prev => prev.filter(o => o.id !== sid));
      resetPayment(); setActiveOrder(null); setShowPayModal(false); clearCartItems(); setCartOpen(false); setShowTableEdit(false);
      fetchProducts();
      setTimeout(() => fetchOrders(), 1500);
    } catch { setMessage("Payment submission failed. Check the connection before retrying."); }
    finally { endWrite(); }
  };

  const handleCheckout = async () => {
    if (!cart.length) return setMessage("Cart is empty!");
    const err = validatePayment(total);
    if (err) return setMessage(err);
    if (!beginWrite()) return;
    try {
      const paid   = splits.reduce((a, s) => a + (parseFloat(s.amount) || 0), 0);
      const method = splits.length === 1 ? splits[0].method : "split";
      const res    = await api.post("/sales/", { items: cart, amount_paid: paid, payment_method: method, splits });
      const r      = { items: cart, total, amountPaid: paid, change: res.data.change_due, cashier: user.name, paymentMethod: method, splits, date: new Date().toLocaleString() };
      setReceipt(r);
      clearCartItems(); setCartOpen(false); resetPayment(); fetchProducts();
      import("./print").then(m => m.printReceipt(r));
    } catch { setMessage("Sale could not be confirmed. Check Bills or sales history before retrying."); }
    finally { endWrite(); }
  };

  const handlePinEntry = async (k) => {
    if (k === "back") { setPinInput(p => p.slice(0,-1)); return; }
    if (k === "C")    { setPinInput(""); return; }
    if (pinInput.length >= pinLength) return;
    const next = pinInput + k;
    setPinInput(next);
    if (next.length !== pinLength) return;
    const ok = await verifyPin(next);
    if (!ok) {
      setPinError("Wrong PIN — try again");
      setPinInput("");
      return;
    }
    setPinError(""); setShowPinModal(false);
    if (pendingAction === "submit") confirmSubmitPayment();
    else if (pendingAction === "loadOrder") {
      const o = pendingSubmittedOrder;
      setPendingSubmittedOrder(null);
      setActiveOrder(o);
      setShowTableEdit(true);
      setCart(o.items.map(i => ({ product_id: i.product_id, product_name: i.product_name, price: i.price, quantity: i.quantity, subtotal: i.subtotal })));
      setMessage(`Editing ${o.table_name}`);
    }
    else confirmSaveTable();
  };

  useEffect(() => {
    if (!showPinModal && !showSubmittedPin) return;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const press = (k) => {
        if (showPinModal) handlePinEntry(k);
        else handleSubmittedPinKey(k);
      };
      if (e.key >= "0" && e.key <= "9") { e.preventDefault(); press(e.key); }
      else if (e.key === "Backspace")   { e.preventDefault(); press("back"); }
      else if (e.key === "Escape") {
        if (showPinModal) setShowPinModal(false);
        else { setShowSubmittedPin(false); setPendingSubmittedOrder(null); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showPinModal, showSubmittedPin, pinInput, submittedPinInput]);

  const saveNote = () => {
    setCart(c => c.map(i =>
      i.product_id === noteModal
        ? { ...i, note: noteText }
        : i
    ));
    setNoteModal(null);
    setNoteText("");
  };

  const printBill    = (o) => import("./print").then(m => m.printBill(o));
  const printOrder   = (o) => import("./print").then(m => m.printOrder(o));
  const printReceipt = ()  => import("./print").then(m => m.printReceipt(receipt));

  return (
    <div className="page pos-page">
      <div className="header">
        <h2><span className="brand-lockup"><span className="brand-mark" aria-hidden="true"/> <span className="brand-name">Vendaura</span>{user.market_name && <span className="header-venue">{user.market_name}</span>}</span></h2>
        <div className="header-right">
          <span className="header-user"><User size={12}/> {user.name}</span>
          <button className="btn btn-ghost btn-sm" aria-label="Printer setup" title="Printer setup"
            onClick={() => window.dispatchEvent(new Event("vendaura:till-setup"))}><Printer size={13}/></button>
          {onExit && <button className="btn btn-ghost btn-sm" onClick={onExit}><LayoutDashboard size={13}/> {exitLabel}</button>}
          {onSwitchToBills && <button className="btn btn-ghost btn-sm" onClick={onSwitchToBills}><ReceiptText size={13}/> Bills</button>}
          <button className="btn btn-danger btn-sm" onClick={onLogout}><LogOut size={13}/> Logout</button>
        </div>
      </div>

      <div className="nav-tabs">
        <button className={`nav-tab ${view==="sales"?"active":""}`} onClick={() => setView("sales")}><ShoppingCart size={14}/> Sales</button>
        <button className={`nav-tab ${view==="tables"?"active":""}`} onClick={() => { setView("tables"); fetchOrders(); }}>
          <Armchair size={14}/> Tables {pendingOrders.length > 0 && <span className="nav-badge">{pendingOrders.length}</span>}
        </button>
        <button className={`nav-tab ${view==="bills"?"active":""}`} onClick={() => { setView("bills"); fetchOrders(); }}>
          <ReceiptText size={14}/> Bills {submittedOrders.length > 0 && <span className="nav-badge">{submittedOrders.length}</span>}
        </button>
      </div>

      {message && (
        <div className={`toast ${message.includes("saved")||message.includes("updated")||message.includes("submitted")||message.includes("Editing")||message.includes("added") ? "toast-success" : "toast-error"}`}>
          {message}
        </div>
      )}

      {view === "tables" && (
        <div className="tables-view">
          {pendingOrders.length === 0 && !showTableEdit ? (
            <div className="empty-state table-empty">
              <div className="empty-emblem" aria-hidden="true" />
              <div className="empty-icon"><Armchair size={38} strokeWidth={1.3}/></div>
              <div className="empty-text">No active tables</div>
              <div className="empty-sub">Every tab is settled. Start a new order from Sales.</div>
              <button className="btn btn-primary empty-cta" onClick={() => setView("sales")}><ShoppingCart size={14}/> Open Sales</button>
            </div>
          ) : (
            <>
              {pendingOrders.length > 0 && (
                <>
                  <div className="tables-summary">
                    <div className="stat-tile">
                      <span className="stat-label">Open tabs</span>
                      <span className="stat-value">{pendingOrders.length}</span>
                    </div>
                    <div className="stat-tile">
                      <span className="stat-label">Value on tables</span>
                      <span className="stat-value">{fmtKsh(tablesValue)}</span>
                    </div>
                    <div className="stat-tile">
                      <span className="stat-label">Oldest tab</span>
                      <span className={`stat-value ${ageTone(oldestMin)}`}>{oldestMin < 1 ? "—" : fmtAge(oldestMin)}</span>
                    </div>
                  </div>

                  <div className="section-head">
                    <span className="section-title">Awaiting Payment</span>
                    <span className="laurel-rule" aria-hidden="true" />
                    <span className="section-count">{pendingOrders.length} tables</span>
                  </div>

                  <div className="filter-bubbles">
                    <button className={`bubble ${selectedWaiter==="all"?"bubble-active":""}`} onClick={() => setSelectedWaiter("all")}>
                      <Users size={13}/> All <span className="bubble-count">{pendingOrders.length}</span>
                    </button>
                    {[...new Set(pendingOrders.map(o => o.waiter_name))].map(w => (
                      <button key={w} className={`bubble ${selectedWaiter===w?"bubble-active":""}`} onClick={() => setSelectedWaiter(w)}>
                        <span className="waiter-avatar sm">{initialsOf(w)}</span>
                        <span className="bubble-name">{w}</span>
                        <span className="bubble-count">{pendingOrders.filter(o => o.waiter_name===w).length}</span>
                      </button>
                    ))}
                  </div>
                  <div className="table-grid">
                    {pendingOrders.filter(o => selectedWaiter==="all" || o.waiter_name===selectedWaiter).map(o => {
                      const mins = tableAgeMin(o.created_at);
                      return (
                      <div key={o.id} className={`table-card ${activeOrder?.id===o.id?"table-card-active":""}`}>
                        <div className="table-card-body" onClick={() => loadOrder(o)}>
                          <div className="table-top">
                            <div className="table-id">
                              <span className="table-number">{o.table_name}</span>
                              <span className="table-order">{o.order_number}</span>
                            </div>
                            <span className={`table-age ${ageTone(mins)}`}><Clock size={11}/> {fmtAge(mins)}</span>
                          </div>
                          <div className="table-waiter">
                            <span className="waiter-avatar">{initialsOf(o.waiter_name)}</span>
                            <span className="waiter-name">{o.waiter_name}</span>
                            {o.status==="submitted" && <span className="table-flag">Submitted</span>}
                          </div>
                          <div className="table-total-row">
                            <span className="table-items"><ClipboardList size={12}/> {o.items?.length||0} items</span>
                            <span className="table-total">{fmtKsh(o.total)}</span>
                          </div>
                        </div>
                        <div className="table-actions">
                          <button className="tbl-btn tbl-btn-bill"   onClick={e => { e.stopPropagation(); printBill(o); }}><Printer size={13}/> Bill</button>
                          <button className="tbl-btn tbl-btn-submit" onClick={e => { e.stopPropagation(); loadOrder(o); setShowPayModal(true); }}><CreditCard size={13}/> Submit</button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </>
              )}
              {showTableEdit && activeOrder && (
                <div className="edit-panel">
                  <div className="edit-panel-header">
                    <span style={{display:"inline-flex",alignItems:"center",gap:"6px"}}><Pencil size={14}/> {activeOrder.table_name} — {activeOrder.order_number}</span>
                    <button className="btn-icon" aria-label="Clear active table" onClick={clearActiveOrder}><X size={15}/></button>
                  </div>
                  {cart.map(item => (
                    <div key={item.product_id} className="cart-item">
                      <div className="cart-item-row">
                        <span className="cart-item-name">{item.product_name}</span>
                        <span className="cart-item-price">{fmtKsh(item.subtotal)}</span>
                      </div>
                      <div className="cart-qty-row">
                        <button className="qty-btn" onClick={() => updateQty(item.product_id,-1)}>−</button>
                        <span className="qty-val">{item.quantity}</span>
                        {item.unit && item.unit !== "pc" && <span className="qty-unit">{item.unit}</span>}
                        <button className="qty-btn" onClick={() => updateQty(item.product_id,+1)}>+</button>
                        <button className="btn-icon text-sm" style={{marginLeft:"auto"}} onClick={() => removeFromCart(item.product_id)}>remove</button>
                      </div>
                    </div>
                  ))}
                  <div className="total-row"><span>Total</span><span className="total-amount">{fmtKsh(total)}</span></div>
                  <div className="edit-actions">
                    <button className="btn btn-success" style={{flex:1}} onClick={updateTable} disabled={writeBusy}><RefreshCw size={14}/> {writeBusy ? "Saving…" : "Update"}</button>
                    <button className="btn btn-primary" style={{flex:1}} onClick={() => setShowPayModal(true)}><CreditCard size={14}/> Submit</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {view === "bills" && (
        <div className="bills-view">
          <div className="section-header">
            <span className="section-title">Submitted Bills</span>
            <button className="btn btn-ghost btn-sm" onClick={fetchOrders}><RefreshCw size={13}/> Refresh</button>
          </div>
          {submittedOrders.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon"><Inbox size={40} strokeWidth={1.4}/></div>
              <div className="empty-text">No submitted bills yet</div>
            </div>
          )}
          {submittedOrders.filter(o => {
            if (o.status === "confirmed") {
              return new Date(o.confirmed_at) > new Date(Date.now() - 10*60*1000);
            }
            return true;
          }).map(o => (
            <div key={o.id} className={`bill-card ${o.status==="confirmed"?"bill-confirmed":"bill-pending"}`}>
              <div className="bill-header">
                <div className="bill-id">
                  <span className="bill-num">{o.order_number}</span>
                  <span className="bill-table">{o.table_name}</span>
                </div>
                <span className={`bill-badge ${o.status==="confirmed"?"badge-green":"badge-amber"}`} style={{display:"inline-flex",alignItems:"center",gap:"4px"}}>
                  {o.status === "confirmed" ? <><CheckCircle2 size={12}/> Confirmed</> : <><Clock size={12}/> Awaiting</>}
                </span>
              </div>
              <div className="bill-amount">{fmtKsh(o.total)}</div>
              {o.status==="confirmed" && o.confirmed_by && <div className="bill-confirmed-by" style={{display:"flex",alignItems:"center",gap:"4px"}}><CheckCircle2 size={12}/> Confirmed by {o.confirmed_by}</div>}
              {o.rejection_note && <div className="bill-rejected" style={{display:"flex",alignItems:"center",gap:"4px"}}><XCircle size={12}/> Rejected: {o.rejection_note}</div>}
              <div className="bill-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => printBill(o)}><Printer size={13}/> Print bill</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {view === "sales" && (
        <>
        <div className="pos-layout">
          <div className="products-panel">
            <div className="pos-tools">
              <div className="scan-bar">
                <ScanLine size={16} className="scan-icon"/>
                <input ref={scanRef} className="scan-input"
                  value={scanValue}
                  onChange={e => setScanValue(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") submitScan(e); }}
                  placeholder="Scan barcode or type a code, then press Enter"
                  inputMode="numeric" autoComplete="off" spellCheck="false"
                  aria-label="Barcode input" />
                <span className="kbd-hint">F2</span>
              </div>
              <div className="search-field">
                <Search size={15}/>
                <input ref={searchRef} className="search-input"
                  placeholder="Search products or barcodes"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && filteredProducts.length) {
                      e.preventDefault();
                      addToCart(filteredProducts[0]);
                      setMessage(`${filteredProducts[0].name} added`);
                    }
                  }} />
                {search && (
                  <button className="search-clear" onClick={() => setSearch("")} aria-label="Clear search"><X size={13}/></button>
                )}
                <span className="kbd-hint">F3</span>
              </div>
              <div className="cat-chips">
                <button className={`bubble ${!selectedCat ? "bubble-active" : ""}`} onClick={() => setSelectedCat("")}>
                  All <span className="bubble-count">{products.length}</span>
                </button>
                {categories.filter(c => catCounts[c.id]).map(c => (
                  <button key={c.id} className={`bubble ${selectedCat === String(c.id) ? "bubble-active" : ""}`}
                    onClick={() => setSelectedCat(selectedCat === String(c.id) ? "" : String(c.id))}>
                    {c.name} <span className="bubble-count">{catCounts[c.id]}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="product-grid">
              {filteredProducts.length === 0 && (
                <div className="empty-state" style={{gridColumn:"1/-1"}}>
                  <div className="empty-icon"><Search size={36} strokeWidth={1.4}/></div>
                  <div className="empty-text">No products found</div>
                </div>
              )}
              {filteredProducts.map(p => {
                const img = productImage(p);
                const showPh = !img || imgErrors[p.id];
                return (
                <div key={p.id} className="product-card" onClick={() => addToCart(p)} title={p.barcode ? `Barcode ${p.barcode}` : undefined}>
                  <div className="product-media">
                    {showPh && <span className="product-ph">{monogram(p.name)}</span>}
                    {img && !imgErrors[p.id] && <img src={img} alt="" loading="lazy" onError={() => setImgErrors(prev => ({ ...prev, [p.id]: true }))} />}
                    {clicks[p.id] > 0 && (
                      <span className="product-clicks" title={`Added ${clicks[p.id]} time${clicks[p.id] === 1 ? "" : "s"}`}>
                        <MousePointerClick size={11}/> {clicks[p.id]}
                      </span>
                    )}
                    {p.stock === 0 && <span className="product-soldout">Out</span>}
                  </div>
                  <div className="product-body">
                    <div className="product-name">{p.name}</div>
                    <div className="product-price">{fmtKsh(p.price)}{p.unit && p.unit !== "pc" && <span className="unit-tag"> / {p.unit}</span>}</div>
                    <div className="product-stock"><span className={`stock-dot ${p.stock===0?"stock-out":p.stock<=5?"stock-low":"stock-ok"}`}/> {p.stock===0?"Out of stock":`${p.stock} in stock`}</div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          <div className={`cart-panel ${cartOpen ? "cart-open" : ""}`}>
            {activeOrder && (
              <div className="active-order-banner">
                <span style={{display:"inline-flex",alignItems:"center",gap:"6px"}}><ClipboardList size={14}/> {activeOrder.table_name} — {activeOrder.order_number}</span>
                <button className="btn-icon" aria-label="Clear active table" onClick={clearActiveOrder}><X size={15}/></button>
              </div>
            )}
            <div className="cart-body">
              <div className="section-title" style={{padding:"14px 14px 0"}}>
                Cart
                {cart.length > 0 && !activeOrder && (
                  <button className="btn-clear-cart" onClick={clearCart} title="Clear cart"><Trash2 size={12}/> Clear</button>
                )}
                <button className="btn-icon cart-mobile-close" onClick={() => setCartOpen(false)} aria-label="Close cart"><X size={18}/></button>
              </div>
              {cart.length === 0 && (
                <div className="empty-state" style={{padding:"24px"}}>
                  <div className="empty-icon"><ShoppingCart size={34} strokeWidth={1.4}/></div>
                  <div className="empty-text" style={{fontSize:"13px"}}>Tap a product to add</div>
                </div>
              )}
              {cart.map(item => (
                <div key={item.product_id} className="cart-item">
                  <div className="cart-item-row">
                    <span className="cart-item-name">{item.product_name}</span>
                    <span className="cart-item-price">{fmtKsh(item.subtotal)}</span>
                  </div>
                  <div className="cart-qty-row">
                    <button className="qty-btn"
                      onClick={() => {
                        if (activeOrder && user.role !== "admin" && item.quantity <= 1) return;
                        updateQty(item.product_id,-1);
                      }}
                      style={{opacity: activeOrder && user.role !== "admin" && item.quantity <= 1 ? 0.3 : 1}}
                    >−</button>
                    <span className="qty-val">{item.quantity}</span>
                    {item.unit && item.unit !== "pc" && <span className="qty-unit">{item.unit}</span>}
                    <button className="qty-btn" onClick={() => updateQty(item.product_id,+1)}>+</button>
                    <button className="btn-icon text-sm" style={{marginLeft:"auto",color:item.note?"var(--green)":"var(--muted)"}}
                      onClick={() => { setNoteModal(item.product_id); setNoteText(item.note||""); }}
                      title="Add note"><StickyNote size={16}/></button>
                    {(!activeOrder || user.role === "admin") && (
                      <button className="btn-icon text-sm" onClick={() => removeFromCart(item.product_id)}><X size={16}/></button>
                    )}
                  </div>
                  {item.note && (
                    <div style={{fontSize:"12px",color:"var(--green)",marginTop:"5px",fontStyle:"italic",paddingLeft:"2px",display:"flex",alignItems:"center",gap:"4px"}}>
                      <StickyNote size={12}/> {item.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="cart-footer">
              <div className="total-row">
                <span>Total</span>
                <span className="total-amount">{fmtKsh(total)}</span>
              </div>
              {activeOrder ? (
                <div className="cart-actions-row">
                  <button className="btn btn-outline-green" onClick={updateTable} disabled={writeBusy}><RefreshCw size={14}/> Update Table</button>
                  <button className="btn btn-primary" onClick={() => setShowPayModal(true)} disabled={writeBusy}><CreditCard size={14}/> Submit Payment</button>
                </div>
              ) : (
                <>
                  {canTakePayment && <SplitFields splits={splits} setSplits={setSplits} orderTotal={total} />}
                  <div className="cart-actions-row">
                    <button className="btn btn-secondary" onClick={saveTable} disabled={writeBusy}><Save size={14}/> Save Table</button>
                    {canTakePayment && (
                      <button className="btn btn-primary" onClick={handleCheckout} disabled={writeBusy}><BadgeCheck size={14}/> {writeBusy ? "Processing…" : "Complete Sale"}</button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        {cart.length > 0 && !cartOpen && (
          <button className="cart-fab" onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${cart.reduce((a,i) => a+i.quantity, 0)} items, ${fmtKsh(total)}`}>
            <ShoppingCart size={22}/>
            <span className="cart-fab-badge">{cart.reduce((a,i) => a+i.quantity, 0)}</span>
          </button>
        )}
        </>
      )}

      {showPayModal && activeOrder && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3><CreditCard size={18}/> Submit Payment</h3>
              <button className="btn-icon" onClick={() => { setShowPayModal(false); resetPayment(); setMessage(""); }}><X size={15}/></button>
            </div>
            <div className="modal-order-info">
              <span className="pill">{activeOrder.order_number}</span>
              <span className="pill">{activeOrder.table_name}</span>
              <span className="pill" style={{display:"inline-flex",alignItems:"center",gap:"4px"}}><User size={12}/> {activeOrder.waiter_name}</span>
            </div>
            <div className="modal-divider" />
            {activeOrder.items?.map(i => (
              <div key={i.product_id} className="modal-row">
                <span>{i.product_name} ×{i.quantity}</span>
                <span>{fmtKsh(i.subtotal)}</span>
              </div>
            ))}
            <div className="modal-divider" />
            <div className="modal-total">
              <span>Total</span>
              <span className="modal-total-amount">{fmtKsh(activeOrder.total)}</span>
            </div>
            <SplitFields splits={splits} setSplits={setSplits} orderTotal={activeOrder.total} />
            {message && <div className="message message-error">{message}</div>}
            <div className="modal-actions">
              <button className="btn btn-primary" style={{flex:1}} onClick={submitPayment} disabled={writeBusy}><CreditCard size={14}/> {writeBusy ? "Submitting…" : "Submit"}</button>
              <button className="btn btn-ghost"   style={{flex:1}} onClick={() => { setShowPayModal(false); resetPayment(); setMessage(""); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {receipt && (
        <div className="modal-overlay">
          <div className="modal modal-receipt">
            <div ref={receiptRef}>
              <div className="receipt-header">
                <div className="receipt-logo">VENDAURA</div>
                <div className="receipt-sub">Loresho, Nairobi</div>
              </div>
              <div className="receipt-divider" />
              <div className="receipt-row"><span>Cashier</span><span>{receipt.cashier}</span></div>
              <div className="receipt-row"><span>Date</span><span>{receipt.date.split(",")[0]}</span></div>
              <div className="receipt-divider" />
              {receipt.items.map((i,idx) => (
                <div key={idx} className="receipt-row"><span>{i.product_name} ×{i.quantity}</span><span>{fmtKsh(i.subtotal)}</span></div>
              ))}
              <div className="receipt-divider" />
              <div className="receipt-row receipt-total-row"><span>TOTAL</span><span>{fmtKsh(receipt.total)}</span></div>
              {receipt.splits?.map((s,i) => (
                <div key={i} className="receipt-row">
                  <span>{s.method==="mpesa"?"Mpesa":s.method==="card"?"Card":s.method==="billout"?"Billout":"Cash"}{s.ref?` (${s.ref})`:""}</span>
                  <span>{fmtKsh(s.amount)}</span>
                </div>
              ))}
              <div className="receipt-divider" />
              <div className="receipt-thanks">Thank you for visiting Vendaura</div>
            </div>
            <div className="modal-actions" style={{marginTop:"16px"}}>
              <button className="btn btn-dark" style={{flex:1}} onClick={printReceipt}><Printer size={14}/> Print</button>
              <button className="btn btn-primary" style={{flex:1}} onClick={() => setReceipt(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {noteModal && (
        <div className="modal-overlay">
          <div className="modal" style={{maxWidth:"360px"}}>
            <div className="modal-header">
              <h3><StickyNote size={18}/> Item Note</h3>
              <button className="btn-icon" onClick={() => { setNoteModal(null); setNoteText(""); }}><X size={15}/></button>
            </div>
            <div style={{fontSize:"12px",color:"var(--muted)",marginBottom:"12px"}}>
              Add special instructions for this item
            </div>
            <div style={{display:"flex",flexWrap:"wrap",gap:"6px",marginBottom:"12px"}}>
              {["No onions","Extra sauce","Well done","Medium rare","No ice","Extra spicy","Mild","No salt","Gluten free","Dairy free"].map(s => (
                <button key={s}
                  style={{padding:"5px 10px",borderRadius:"99px",border:"1px solid var(--border-mid)",background:noteText===s?"var(--accent)":"var(--card)",color:noteText===s?"var(--text)":"var(--muted)",cursor:"pointer",fontSize:"11px",fontFamily:"Outfit,sans-serif",fontWeight:"600",transition:"all 0.15s"}}
                  onClick={() => setNoteText(noteText===s?"":s)}>{s}</button>
              ))}
            </div>
            <textarea
              className="input"
              rows="2"
              placeholder="Or type a custom note..."
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              style={{resize:"vertical"}}
            />
            <div className="modal-actions">
              <button className="btn btn-primary" style={{flex:1}} onClick={saveNote}>Save Note</button>
              <button className="btn btn-ghost"   style={{flex:1}} onClick={() => { setNoteModal(null); setNoteText(""); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showSubmittedPin && (
        <div className="modal-overlay">
          <div className="modal pin-modal">
            <div className="pin-modal-title"><Lock size={18}/> Verify Identity</div>
            <div className="pin-modal-sub">
              Enter your PIN to edit {pendingSubmittedOrder?.table_name}
            </div>
            {pendingSubmittedOrder?.status === "submitted" && (
              <div style={{background:"rgba(245,159,0,0.1)",border:"1px solid rgba(245,159,0,0.3)",borderRadius:"var(--r-sm)",padding:"10px 14px",marginBottom:"16px",fontSize:"12px",color:"#f59f00",textAlign:"center"}}>
                <AlertTriangle size={13}/> This order was submitted for payment. Editing will reset the submission and log you out.
              </div>
            )}
            <div className="pin-dots">
              {Array.from({ length: pinLength }).map((_, i) => (
                <div key={i} className={`pin-dot ${submittedPinInput.length>i?"filled":""}`}>
                  {submittedPinInput[i] ? "●" : ""}
                </div>
              ))}
            </div>
            {submittedPinError && <div className="message message-error" style={{margin:"0 0 8px"}}>{submittedPinError}</div>}
            <div className="keypad">
              {[1,2,3,4,5,6,7,8,9,"C",0,"⌫"].map((k,i) => (
                <button key={i}
                  className={`keypad-btn ${k==="C"?"keypad-clear":""} ${k==="⌫"?"keypad-back":""}`}
                  onClick={() => handleSubmittedPinKey(k==="⌫"?"back":String(k))}>{k}</button>
              ))}
            </div>
            <button className="btn btn-ghost full-btn" onClick={() => { setShowSubmittedPin(false); setPendingSubmittedOrder(null); }}>Cancel</button>
          </div>
        </div>
      )}

      {showPinModal && (
        <div className="modal-overlay">
          <div className="modal pin-modal">
            <div className="pin-modal-title">
              <Lock size={18}/> {pendingAction==="submit" ? "Confirm Payment" : pendingAction==="loadOrder" ? "Verify Identity" : "Save Table"}
            </div>
            <div className="pin-modal-sub">
              Enter your PIN to {pendingAction==="submit" ? "submit this payment" : pendingAction==="loadOrder" ? `edit ${pendingSubmittedOrder?.table_name}` : "save this table"}
            </div>
            {pendingAction==="loadOrder" && pendingSubmittedOrder?.status==="submitted" && (
              <div style={{background:"rgba(245,159,0,0.1)",border:"1px solid rgba(245,159,0,0.3)",borderRadius:"var(--r-sm)",padding:"10px 14px",marginBottom:"16px",fontSize:"12px",color:"#f59f00",textAlign:"center"}}>
                <AlertTriangle size={13}/> Editing will reset the payment submission and log you out.
              </div>
            )}
            <div className="pin-dots">
              {Array.from({ length: pinLength }).map((_, i) => (
                <div key={i} className={`pin-dot ${pinInput.length>i?"filled":""}`}>
                  {pinInput[i] ? "●" : ""}
                </div>
              ))}
            </div>
            {pinError && <div className="message message-error" style={{margin:"0 0 8px"}}>{pinError}</div>}
            <div className="keypad">
              {[1,2,3,4,5,6,7,8,9,"C",0,"⌫"].map((k,i) => (
                <button key={i}
                  className={`keypad-btn ${k==="C"?"keypad-clear":""} ${k==="⌫"?"keypad-back":""}`}
                  onClick={() => handlePinEntry(k==="⌫"?"back":String(k))}>{k}</button>
              ))}
            </div>
            <button className="btn btn-ghost full-btn" onClick={() => setShowPinModal(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
