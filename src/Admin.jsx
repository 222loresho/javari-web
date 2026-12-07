import { useState, useEffect, lazy, Suspense } from "react";
import api from "./api";
import { fmtKsh } from "./format";
import { productImage, monogram } from "./menuImages";
import { Settings, Package, Tags, BarChart3, CheckCircle2, Users, CalendarDays, TrendingUp, PackageSearch, BookOpen, ShoppingCart, LogOut, User, Pencil, Trash2, AlertTriangle, Printer } from "lucide-react";
import { getPaper, setPaper, printTest, getPrinterName } from "./print";

const ClearedBills   = lazy(() => import("./ClearedBills"));
const MenuQR         = lazy(() => import("./MenuQR"));
const UserManagement = lazy(() => import("./UserManagement"));
const DailyReport    = lazy(() => import("./DailyReport"));
const LowStock       = lazy(() => import("./LowStock"));
const RevenueChart   = lazy(() => import("./RevenueChart"));

const UNITS = ["pc", "kg", "g", "l", "ml", "pack", "dozen", "bunch"];
const EMPTY_PRODUCT = { name:"", price:"", stock:"", category_id:"", image_url:"", barcode:"", unit:"pc" };

export default function Admin({ user, onLogout, onSwitchToPOS }) {
  const [tab,         setTab]         = useState("products");
  const [products,    setProducts]    = useState([]);
  const [categories,  setCategories]  = useState([]);
  const [sales,       setSales]       = useState([]);
  const [message,     setMessage]     = useState("");
  const [editProduct, setEditProduct] = useState(null);
  const [lowCount,    setLowCount]    = useState(0);
  const [newProduct,  setNewProduct]  = useState(EMPTY_PRODUCT);
  const [newCat,      setNewCat]      = useState("");
  const [imgErrors,   setImgErrors]   = useState({});
  const [paper,       setPaperSize]   = useState(() => getPaper());

  const fetchProducts   = () => api.get("/products/").then(r => setProducts(r.data));
  const fetchCategories = () => api.get("/categories/").then(r => setCategories(r.data));
  const fetchSales      = () => api.get("/sales/").then(r => setSales(r.data));
  useEffect(() => { fetchProducts(); fetchCategories(); fetchSales(); }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(t);
  }, [message]);

  const addProduct = async () => {
    if (!newProduct.name || !newProduct.price) return setMessage("Name and price required");
    try {
      await api.post("/products/", { ...newProduct, category_id: newProduct.category_id || null });
      setNewProduct(EMPTY_PRODUCT); fetchProducts(); setMessage("Product added!");
    } catch(e) { setMessage(e.response?.data?.error || "Failed"); }
  };

  const saveEdit = async () => {
    try {
      await api.put(`/products/${editProduct.id}`, editProduct);
      setEditProduct(null); fetchProducts(); setMessage("Updated!");
    } catch(e) { setMessage(e.response?.data?.error || "Failed"); }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try { await api.delete(`/products/${id}`); fetchProducts(); setMessage("Deleted!"); }
    catch(e) { setMessage(e.response?.data?.error || "Failed"); }
  };

  const addCategory = async () => {
    if (!newCat) return setMessage("Category name required");
    try { await api.post("/categories/", { name: newCat }); setNewCat(""); fetchCategories(); setMessage("Category added!"); }
    catch(e) { setMessage(e.response?.data?.error || "Failed"); }
  };

  const tabs = [
    { id:"products",   label:<><Package size={14}/> Products</> },
    { id:"categories", label:<><Tags size={14}/> Categories</> },
    { id:"sales",      label:<><BarChart3 size={14}/> Sales</> },
    { id:"cleared",    label:<><CheckCircle2 size={14}/> Cleared</> },
    { id:"users",      label:<><Users size={14}/> Users</> },
    { id:"report",     label:<><CalendarDays size={14}/> Daily</> },
    { id:"chart",      label:<><TrendingUp size={14}/> Revenue</> },
    { id:"lowstock",   label: lowCount > 0 ? <><AlertTriangle size={14}/> Stock ({lowCount})</> : <><AlertTriangle size={14}/> Stock</> },
    { id:"menu",       label:<><BookOpen size={14}/> Menu</> },
    { id:"printing",   label:<><Printer size={14}/> Printing</> },
  ];

  return (
    <div className="page">
      <div className="header">
        <h2><Settings size={19} className="header-lead-icon"/> <span className="header-prefix">Admin —</span> <span className="brand-lockup"><span className="brand-mark" aria-hidden="true"/> <span className="brand-name">Vendaura</span></span></h2>
        <div className="header-right">
          <span className="header-user"><User size={12}/> {user.name}</span>
          {onSwitchToPOS && <button className="btn btn-success btn-sm" onClick={onSwitchToPOS}><ShoppingCart size={13}/> POS</button>}
          <button className="btn btn-danger btn-sm" onClick={onLogout}><LogOut size={13}/> Logout</button>
        </div>
      </div>
      <div className="tabs">
        {tabs.map(t => (
          <button key={t.id} className={`tab-btn ${tab===t.id?"active":"inactive"}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {message && <div className={`toast ${message.includes("added")||message.includes("Updated")||message.includes("Deleted")?"toast-success":"toast-error"}`}>{message}</div>}

      {tab === "products" && (
        <div style={{padding:"14px"}}>
          <div className="card">
            <div className="section-title" style={{padding:0,marginBottom:"12px"}}>Add Product</div>
            <input className="input" placeholder="Product name"    value={newProduct.name}        onChange={e => setNewProduct({...newProduct,name:e.target.value})} />
            <input className="input" placeholder="Price (KSh)"    type="number" value={newProduct.price}  onChange={e => setNewProduct({...newProduct,price:e.target.value})} />
            <div className="input-row">
              <input className="input" placeholder="Stock quantity"  type="number" value={newProduct.stock}  onChange={e => setNewProduct({...newProduct,stock:e.target.value})} />
              <select className="input" style={{maxWidth:"110px"}} value={newProduct.unit} onChange={e => setNewProduct({...newProduct,unit:e.target.value})}>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <input className="input" placeholder="Barcode (scan or type)" value={newProduct.barcode} onChange={e => setNewProduct({...newProduct,barcode:e.target.value})} />
            <select className="input" value={newProduct.category_id} onChange={e => setNewProduct({...newProduct,category_id:e.target.value})}>
              <option value="">No Category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className="input" placeholder="Photo URL (optional)" value={newProduct.image_url} onChange={e => setNewProduct({...newProduct,image_url:e.target.value})} />
            <button className="btn btn-primary full-btn" onClick={addProduct}>Add Product</button>
          </div>
          {editProduct && (
            <div className="card" style={{border:"1px solid var(--accent)"}}>
              <div className="section-title" style={{padding:0,marginBottom:"12px",display:"flex",alignItems:"center",gap:"6px"}}><Pencil size={15}/> Edit Product</div>
              <input className="input" value={editProduct.name}  onChange={e => setEditProduct({...editProduct,name:e.target.value})} />
              <input className="input" type="number" value={editProduct.price} onChange={e => setEditProduct({...editProduct,price:e.target.value})} />
              <div className="input-row">
                <input className="input" type="number" value={editProduct.stock} onChange={e => setEditProduct({...editProduct,stock:e.target.value})} />
                <select className="input" style={{maxWidth:"110px"}} value={editProduct.unit||"pc"} onChange={e => setEditProduct({...editProduct,unit:e.target.value})}>
                  {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <input className="input" placeholder="Barcode" value={editProduct.barcode||""} onChange={e => setEditProduct({...editProduct,barcode:e.target.value})} />
              <select className="input" value={editProduct.category_id||""} onChange={e => setEditProduct({...editProduct,category_id:e.target.value})}>
                <option value="">No Category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input className="input" placeholder="Photo URL (optional)" value={editProduct.image_url||""} onChange={e => setEditProduct({...editProduct,image_url:e.target.value})} />
              <div className="modal-actions">
                <button className="btn btn-success" onClick={saveEdit}>Save</button>
                <button className="btn btn-ghost"   onClick={() => setEditProduct(null)}>Cancel</button>
              </div>
            </div>
          )}
          {products.map(p => {
            const img = productImage(p);
            const showPh = !img || imgErrors[p.id];
            return (
            <div key={p.id} className="admin-item">
              <div className="admin-item-main">
                <div className="admin-thumb">
                  {showPh && <span>{monogram(p.name)}</span>}
                  {img && !imgErrors[p.id] && <img src={img} alt="" loading="lazy" onError={() => setImgErrors(prev => ({ ...prev, [p.id]: true }))} />}
                </div>
                <div>
                  <div className="admin-item-name">{p.name}</div>
                  <div className="admin-item-sub">{fmtKsh(p.price)}{p.unit && p.unit !== "pc" ? ` / ${p.unit}` : ""} | Stock: {p.stock} | {categories.find(c=>c.id===p.category_id)?.name||"No category"}{p.barcode ? ` | ${p.barcode}` : ""}</div>
                </div>
              </div>
              <div className="admin-item-actions">
                <button className="btn btn-ghost btn-sm"  aria-label={`Edit ${p.name}`} onClick={() => setEditProduct(p)}><Pencil size={13}/></button>
                <button className="btn btn-danger btn-sm" aria-label={`Delete ${p.name}`} onClick={() => deleteProduct(p.id)}><Trash2 size={13}/></button>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {tab === "categories" && (
        <div style={{padding:"14px"}}>
          <div className="card">
            <div className="section-title" style={{padding:0,marginBottom:"12px"}}>Add Category</div>
            <input className="input" placeholder="Category name" value={newCat} onChange={e => setNewCat(e.target.value)} />
            <button className="btn btn-primary full-btn" onClick={addCategory}>Add</button>
          </div>
          {categories.map(c => <div key={c.id} className="card" style={{padding:"12px 16px"}}>{c.name}</div>)}
        </div>
      )}

      {tab === "sales" && (
        <div style={{padding:"14px"}}>
          {sales.length===0 && <p className="text-muted">No sales recorded yet</p>}
          {sales.map(s => (
            <div key={s.id} className="admin-item">
              <div>
                <div className="admin-item-name">#{s.id} — {s.cashier_name}</div>
                <div className="admin-item-sub">{s.payment_method} | {new Date(s.created_at).toLocaleString()}</div>
              </div>
              <div className="text-green text-bold">{fmtKsh(s.total)}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "printing" && (
        <div style={{padding:"14px"}}>
          <div className="card">
            <div className="section-title" style={{padding:0,marginBottom:"6px"}}>Receipt paper</div>
            <p className="text-muted" style={{fontSize:"12.5px",marginBottom:"12px"}}>Matches the roll in your thermal printer. Applied to every bill and receipt.</p>
            <div className="filter-bubbles" style={{marginBottom:"14px"}}>
              <button className={`bubble ${paper==="58"?"bubble-active":""}`} onClick={() => { setPaper("58"); setPaperSize("58"); setMessage("Paper Updated to 58 mm"); }}>58 mm · 32 cols</button>
              <button className={`bubble ${paper==="80"?"bubble-active":""}`} onClick={() => { setPaper("80"); setPaperSize("80"); setMessage("Paper Updated to 80 mm"); }}>80 mm · 42 cols</button>
            </div>
            <button className="btn btn-primary full-btn" onClick={() => printTest()}><Printer size={14}/> Print test receipt</button>
            <button className="btn btn-ghost full-btn" style={{marginTop:"8px"}}
              onClick={() => window.dispatchEvent(new Event("vendaura:till-setup"))}>
              Run the till setup guide
            </button>
          </div>
          <div className="card">
            <div className="section-title" style={{padding:0,marginBottom:"8px"}}>Printer setup</div>
            <p className="text-muted" style={{fontSize:"12.5px",lineHeight:1.65,marginBottom:"8px"}}>
              Receipt printer: <strong style={{color:"var(--text)"}}>{getPrinterName() || "Not named yet"}</strong>
              {!getPrinterName() && " — set it in the till setup guide"}
            </p>
            <p className="text-muted" style={{fontSize:"12.5px",lineHeight:1.65}}>
              Install the printer with its own driver and set it as the system default. In the print dialog pick the printer, set Paper to the roll size above, Margins to None and Scale to 100%. Receipts print black on white at the roll width, so they never get scaled or clipped.
            </p>
          </div>
        </div>
      )}

      <Suspense fallback={<div className="loading-bar" />}>
        {tab === "cleared"  && <ClearedBills />}
        {tab === "users"    && <UserManagement user={user} />}
        {tab === "report"   && <DailyReport />}
        {tab === "chart"    && <RevenueChart />}
        {tab === "lowstock" && <LowStock onCount={setLowCount} />}
        {tab === "menu"     && <MenuQR />}
      </Suspense>
    </div>
  );
}
