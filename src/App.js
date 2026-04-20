import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { 
  ShoppingBag, User, LayoutDashboard, LogOut, PlusCircle, Package, 
  Loader2, Trash2, Edit3, X, Search, Globe, Send, Camera, ArrowRight, 
  Minus, Plus, CreditCard, MapPin, Smartphone, Truck, CheckCircle 
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import toast, { Toaster } from 'react-hot-toast';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/api';

const App = () => {
  // --- CORE STATES ---
  const [view, setView] = useState('store'); 
  const [role, setRole] = useState('buyer');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('luxe_user')) || null);
  const [cart, setCart] = useState(JSON.parse(localStorage.getItem('luxe_cart')) || []);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // --- INTERFACE STATES ---
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [legalContent, setLegalContent] = useState(null);

  // --- AUTH & 2FA STATES ---
  const [show2FA, setShow2FA] = useState(false);
  const [twoFACode, setTwoFACode] = useState('');
  const [tempUser, setTempUser] = useState(null); 
  const [authData, setAuthData] = useState({ email: '', password: '', name: '' });

  // --- SELLER & EDIT STATES ---
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const [newP, setNewP] = useState({ name: '', price: '', desc: '', icon: '💎', category: 'Gaming', stock: 10 });

  // --- CHECKOUT & MAP STATES ---
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [checkoutData, setCheckoutData] = useState({ address: '', phone: '', city: 'Nairobi' });
  const [mapPos, setMapPos] = useState([-1.286389, 36.817223]);

  const carouselRef = useRef();
  const [width, setWidth] = useState(0);

  // --- MAP HELPER ---
  function LocationMarker() {
    useMapEvents({
      click(e) {
        setMapPos([e.latlng.lat, e.latlng.lng]);
        toast.success("Delivery Location Set", { id: 'map-toast' });
      },
    });
    return <Marker position={mapPos}></Marker>;
  }

  // --- PERSISTENCE ---
  useEffect(() => {
    localStorage.setItem('luxe_user', JSON.stringify(user));
    localStorage.setItem('luxe_cart', JSON.stringify(cart));
  }, [user, cart]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/products`);
      setProducts(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchMyOrders = async () => {
    if (!user || !user.email) return;
    try {
      console.log("Fetching orders for:", user.email);
      const res = await axios.get(`${API_URL}/orders/${user.email}`);
      setOrders(res.data);
    } catch (err) { console.error("Order fetch error:", err); }
  };

  useEffect(() => { fetchProducts(); }, []);
  
  // Auto-refresh orders when entering tracking page
  useEffect(() => { 
    if (view === 'myOrders' && user) {
        fetchMyOrders();
    }
  }, [view, user]);

  useEffect(() => {
    if (carouselRef.current) {
      setWidth(carouselRef.current.scrollWidth - carouselRef.current.offsetWidth);
    }
  }, [products, view]);

  // --- AUTH ACTIONS ---
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/login`, { email: authData.email, password: authData.password });
      setTempUser(res.data.user);
      setShow2FA(true);
      toast.success("Security Code sent to your device (1234)", { icon: '🔐' });
    } catch (err) { toast.error("Invalid credentials"); }
  };

  const verify2FA = () => {
    if (twoFACode === '1234') {
      setUser(tempUser);
      toast.success(`Welcome, ${tempUser.name}`);
      setView(tempUser.role === 'seller' ? 'sellerDash' : 'store');
      setShow2FA(false);
      setTempUser(null);
    } else {
      toast.error("Incorrect code. Try 1234");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/register`, { ...authData, role: role });
      toast.success("Account created! Please Sign In.");
      setView('login');
    } catch (err) { toast.error("Registration failed"); }
  };

  // --- CART LOGIC ---
  const addToCart = (p) => {
    if (p.stock <= 0) return toast.error("Item Out of Stock");
    const exists = cart.find(item => item.id === p.id);
    if (exists) {
      setCart(cart.map(item => item.id === p.id ? {...exists, quantity: exists.quantity + 1} : item));
    } else {
      setCart([...cart, { ...p, quantity: 1 }]);
    }
    toast.success(`${p.name} added to collection`);
  };

  const updateQuantity = (id, delta) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }));
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
    toast.error("Item removed from collection");
  };

  const cartTotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  // --- CHECKOUT & ORDERING ---
  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
        toast.error("Please log in to finish purchase");
        return setView('login');
    }
    
    const loadingToast = toast.loading(paymentMethod === 'M-Pesa' ? "STK Push sent to phone..." : "Processing order...");

    try {
      // 1. Post order to backend
      await axios.post(`${API_URL}/orders`, {
        customer_email: user.email,
        items: cart,
        total: cartTotal,
        address: `${checkoutData.address} (GPS: ${mapPos[0]}, ${mapPos[1]})`,
        phone: checkoutData.phone,
        payment_method: paymentMethod
      });
      
      toast.dismiss(loadingToast);
      toast.success("Success! Tracking your order now.");
      setCart([]); // Clear cart
      
      // 2. Wait a split second for Supabase to update, then fetch and switch
      setTimeout(async () => {
          await fetchMyOrders();
          setView('myOrders');
          fetchProducts(); // Refresh store stock
      }, 800);

    } catch (err) { 
      toast.dismiss(loadingToast);
      toast.error("Checkout failed. Check your connection."); 
    }
  };

  // --- SELLER ACTIONS ---
  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await axios.put(`${API_URL}/products/${editId}`, { ...newP, price: Number(newP.price), stock: Number(newP.stock) });
        toast.success("Listing Updated");
      } else {
        await axios.post(`${API_URL}/products`, { ...newP, price: Number(newP.price), stock: Number(newP.stock), seller_email: user.email });
        toast.success("Listing Published");
      }
      setIsEditing(false); setEditId(null);
      setNewP({ name: '', price: '', desc: '', icon: '💎', category: 'Gaming', stock: 10 });
      fetchProducts();
    } catch (err) { toast.error("Operation failed"); }
  };

  const handleDeleteProduct = async (id) => {
    if(!window.confirm("Remove this product permanently?")) return;
    try {
      await axios.delete(`${API_URL}/products/${id}`);
      toast.success("Listing Removed");
      fetchProducts();
    } catch (err) { toast.error("Delete failed"); }
  };

  // --- HELPERS ---
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = activeCategory === 'All' || (p.category && p.category.trim().toLowerCase() === activeCategory.toLowerCase());
    return matchesSearch && matchesCat;
  });

  const renderVisual = (icon, name) => (
    icon?.startsWith('http') ? <img src={icon} alt={name} className="product-image-render" /> : icon
  );

  return (
    <HelmetProvider>
      <Toaster position="top-right" />
      <div className="app-wrapper">
        <Helmet><title>LUXE | Boutique Marketplace</title></Helmet>

        {/* --- NAVIGATION --- */}
        <nav className="nav-container">
          <div className="nav-brand" onClick={() => {setView('store'); setLegalContent(null);}}>LUXE</div>
          <div className="search-bar-nav">
             <Search size={18} color="var(--text-grey)" />
             <input placeholder="Search Collection..." onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <div className="nav-links">
            {user && <span className="nav-link-text" onClick={() => setView('myOrders')}>My Orders</span>}
            <div className="nav-cart" onClick={() => setView('cart')}>
                <ShoppingBag size={20} />
                <span className="cart-count">{cart.length}</span>
            </div>
            {user ? (
              <div className="user-profile">
                {user.role === 'seller' && <LayoutDashboard size={18} onClick={() => setView('sellerDash')} className="gold-icon" />}
                <span className="user-name">{user.name}</span>
                <LogOut size={18} className="icon-btn" onClick={() => { setUser(null); localStorage.removeItem('luxe_user'); setView('store'); }} />
              </div>
            ) : (
              <button className="auth-btn" onClick={() => setView('login')}><User size={18} /> Sign In</button>
            )}
          </div>
        </nav>

        <AnimatePresence mode="wait">
          {/* --- LEGAL CONTENT VIEW --- */}
          {legalContent ? (
            <motion.div key="legal" className="legal-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <button className="back-btn" onClick={() => setLegalContent(null)}><ArrowRight style={{transform:'rotate(180deg)'}}/> Back to Store</button>
               <h1>{legalContent.title}</h1>
               <div className="legal-text">{legalContent.body}</div>
            </motion.div>
          ) : view === 'store' ? (
            <motion.div key="store" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <header className="hero">
                <h1>Redefining <span>Modern Luxury.</span></h1>
                <div className="category-tabs">
                  {['All', 'Gaming', 'Audio', 'Computing', 'Lifestyle'].map(cat => (
                    <button key={cat} className={activeCategory === cat ? 'active' : ''} onClick={() => setActiveCategory(cat)}>{cat}</button>
                  ))}
                </div>
              </header>
              {loading ? <div className="loading-state"><Loader2 className="spinner" /></div> : (
                <>
                  <section className="featured-section">
                    <h2 className="section-title">Editor's Choice</h2>
                    <motion.div ref={carouselRef} className="carousel-outer">
                      <motion.div drag="x" dragConstraints={{ right: 0, left: -width }} className="carousel-inner">
                        {filteredProducts.slice(0, 5).map((p, i) => (
                          <motion.div key={p.id || i} className="carousel-card" whileHover={{ y: -10 }}>
                            <div className="card-tag">{p.category}</div>
                            <div className="card-visual" onClick={() => setSelectedProduct(p)}>{renderVisual(p.icon, p.name)}</div>
                            <div className="card-content">
                              <h3>{p.name}</h3>
                              <div className="card-footer">
                                <span className="price">KSh {Number(p.price).toLocaleString()}</span>
                                <button className="buy-btn" onClick={() => addToCart(p)}>Add</button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </motion.div>
                    </motion.div>
                  </section>
                  <section className="grid-section">
                    <h2 className="section-title">Full Inventory</h2>
                    <div className="product-grid">
                      {filteredProducts.map((p, i) => (
                        <div key={p.id || i} className="grid-card">
                          <div className="grid-visual" onClick={() => setSelectedProduct(p)}>{renderVisual(p.icon, p.name)}</div>
                          <h4>{p.name}</h4>
                          <p style={{color:'var(--gold)', fontWeight:'700'}}>KSh {Number(p.price).toLocaleString()}</p>
                          <button className="grid-buy" onClick={() => addToCart(p)}>Purchase</button>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}
            </motion.div>
          ) : view === 'cart' ? (
            <motion.div key="cart" className="cart-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <div className="cart-container">
                  <h1>Your Collection</h1>
                  {cart.length === 0 ? <div className="empty-cart">Your collection is empty. <span onClick={() => setView('store')}>Browse Store</span></div> : (
                    <div className="cart-grid">
                      <div className="cart-items">
                        {cart.map(item => (
                          <div key={item.id} className="cart-item">
                            <div className="cart-img-mini">{renderVisual(item.icon, item.name)}</div>
                            <div className="cart-details"><h3>{item.name}</h3><p>KSh {item.price.toLocaleString()}</p></div>
                            <div className="qty-controls">
                              <Minus size={16} onClick={() => updateQuantity(item.id, -1)} />
                              <span>{item.quantity}</span>
                              <Plus size={16} onClick={() => updateQuantity(item.id, 1)} />
                            </div>
                            <Trash2 size={18} className="del-icon" onClick={() => removeFromCart(item.id)} />
                          </div>
                        ))}
                      </div>
                      <div className="cart-summary">
                        <h3>Summary</h3>
                        <div className="summary-row"><span>Subtotal</span><span>KSh {cartTotal.toLocaleString()}</span></div>
                        <div className="summary-total"><span>Total</span><span>KSh {cartTotal.toLocaleString()}</span></div>
                        <button className="submit-btn" onClick={() => setView('checkout')}>Proceed to Checkout</button>
                      </div>
                    </div>
                  )}
               </div>
            </motion.div>
          ) : view === 'checkout' ? (
            <div className="checkout-page">
                <div className="checkout-grid">
                  <div className="checkout-form-side">
                    <h2><MapPin size={24} color="var(--gold)"/> Delivery & Payment</h2>
                    <form onSubmit={handleCheckout}>
                       <input className="auth-input" placeholder="Payment Phone (e.g. 0712...)" required onChange={e => setCheckoutData({...checkoutData, phone: e.target.value})} />
                       <input className="auth-input" placeholder="Building / Estate / House No." required onChange={e => setCheckoutData({...checkoutData, address: e.target.value})} />
                       
                       <div className="payment-selector">
                          <p>Preferred Method</p>
                          <div className="pay-options">
                             <div className={`pay-card ${paymentMethod === 'M-Pesa' ? 'active' : ''}`} onClick={() => setPaymentMethod('M-Pesa')}>
                                <Smartphone /> <span>M-Pesa</span>
                             </div>
                             <div className={`pay-card ${paymentMethod === 'Card' ? 'active' : ''}`} onClick={() => setPaymentMethod('Card')}>
                                <CreditCard /> <span>Card</span>
                             </div>
                          </div>
                       </div>

                       <div className="real-map-container" style={{height:'300px', borderRadius:'12px', overflow:'hidden', marginBottom:'20px', border:'1px solid var(--border)'}}>
                          <MapContainer center={mapPos} zoom={13} scrollWheelZoom={false} style={{height:'100%', width:'100%'}}>
                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                            <LocationMarker />
                          </MapContainer>
                       </div>

                       <button className="submit-btn" type="submit">Place Order • KSh {cartTotal.toLocaleString()}</button>
                       <p className="auth-switch-text" onClick={() => setView('cart')}>Return to Cart</p>
                    </form>
                  </div>
                  <div className="checkout-summary-side">
                      <h3>Summary</h3>
                      {cart.map(i => <div key={i.id} className="mini-row"><span>{i.name}</span><span>x{i.quantity}</span></div>)}
                      <div className="total-row"><span>Total</span><span>KSh {cartTotal.toLocaleString()}</span></div>
                  </div>
                </div>
            </div>
          ) : view === 'myOrders' ? (
            <motion.div key="orders" className="orders-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <h1>Track Purchases</h1>
               {orders.length === 0 ? <p className="empty-cart">No orders found.</p> : (
                 <div className="orders-list">
                    {orders.map(order => (
                      <div key={order.id} className="order-card">
                         <div className="order-header">
                            <span>OrderID: #LX-{order.id}</span>
                            <span className="status-badge">{order.order_status}</span>
                         </div>
                         <div className="order-body">
                            <p><Truck size={14}/> Destination: {order.address}</p>
                            <p><CheckCircle size={14}/> Payment: {order.payment_status}</p>
                            <div className="order-items-summary" style={{display:'flex', gap:'10px', marginTop:'10px'}}>
                               {order.items?.map((item, idx) => (
                                 <span key={idx} style={{background:'#000', padding:'2px 8px', borderRadius:'4px', fontSize:'0.8rem', border:'1px solid var(--border)'}}>{item.name} x{item.quantity}</span>
                               ))}
                            </div>
                         </div>
                         <div className="order-footer">Total: KSh {order.total.toLocaleString()}</div>
                      </div>
                    ))}
                 </div>
               )}
            </motion.div>
          ) : view === 'login' ? (
            <div className="auth-screen">
              <div className="auth-card">
                {!show2FA ? (
                  <>
                    <h2>Identity Gate</h2>
                    <div className="role-toggle">
                      <button className={role === 'buyer' ? 'active' : ''} onClick={() => setRole('buyer')}>Buyer</button>
                      <button className={role === 'seller' ? 'active' : ''} onClick={() => setRole('seller')}>Seller</button>
                    </div>
                    <form onSubmit={handleLogin}>
                      <input className="auth-input" type="email" placeholder="Email" required onChange={(e) => setAuthData({...authData, email: e.target.value})} />
                      <input className="auth-input" type="password" placeholder="Password" required onChange={(e) => setAuthData({...authData, password: e.target.value})} />
                      <button className="submit-btn" type="submit">Unlock Access</button>
                    </form>
                    <p className="auth-switch-text">New here? <span onClick={() => setView('register')}>Register</span></p>
                  </>
                ) : (
                  <div className="two-fa-box">
                    <Smartphone size={40} color="var(--gold)" />
                    <h3>Two-Factor Auth</h3>
                    <p>Enter the code '1234' to verify</p>
                    <input className="auth-input code-input" maxLength="4" onChange={e => setTwoFACode(e.target.value)} />
                    <button className="submit-btn" onClick={verify2FA}>Verify & Login</button>
                  </div>
                )}
              </div>
            </div>
          ) : view === 'register' ? (
            <div className="auth-screen">
              <div className="auth-card">
                <h2>Join LUXE</h2>
                <form onSubmit={handleRegister}>
                  <input className="auth-input" placeholder="Full Name" required onChange={(e) => setAuthData({...authData, name: e.target.value})} />
                  <input className="auth-input" type="email" placeholder="Email" required onChange={(e) => setAuthData({...authData, email: e.target.value})} />
                  <input className="auth-input" type="password" placeholder="Password" required onChange={(e) => setAuthData({...authData, password: e.target.value})} />
                  <button className="submit-btn" type="submit">Create Account</button>
                </form>
                <p className="auth-switch-text" onClick={() => setView('login')}>Back to Login</p>
              </div>
            </div>
          ) : view === 'sellerDash' ? (
            <div className="dash-screen">
                <aside className="dash-sidebar">
                    <div className="sidebar-logo">LUXE ADMIN</div>
                    <div className="sidebar-item active" onClick={() => setView('sellerDash')}><Package size={18} /> Inventory</div>
                    <div className="sidebar-item logout" onClick={() => { setUser(null); localStorage.removeItem('luxe_user'); setView('store'); }}><LogOut size={18} /> Logout</div>
                </aside>
                <main className="dash-main">
                    <div className="dash-grid-layout">
                        <div className="form-container">
                            <h3>{isEditing ? "Edit Product" : "New Listing"}</h3>
                            <form onSubmit={handleAddProduct}>
                                <input placeholder="Name" required value={newP.name} onChange={e => setNewP({...newP, name: e.target.value})} />
                                <input placeholder="Price" type="number" required value={newP.price} onChange={e => setNewP({...newP, price: e.target.value})} />
                                <select value={newP.category} onChange={e => setNewP({...newP, category: e.target.value})}>
                                   {['Gaming', 'Audio', 'Computing', 'Lifestyle'].map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                                <input placeholder="Stock" type="number" value={newP.stock} onChange={e => setNewP({...newP, stock: e.target.value})} />
                                <textarea placeholder="Description" value={newP.desc} onChange={e => setNewP({...newP, desc: e.target.value})} />
                                <input placeholder="Image URL" value={newP.icon} onChange={e => setNewP({...newP, icon: e.target.value})} />
                                <button type="submit" className="submit-btn">{isEditing ? "Update" : "Publish"}</button>
                            </form>
                        </div>
                        <div className="inventory-manager">
                            <h3>Active Listings</h3>
                            <div className="manage-list">
                                {products.filter(p => p.seller_email === user?.email).map(p => (
                                    <div key={p.id} className="manage-item">
                                        <div className="manage-info">
                                            <div className="manage-img">{renderVisual(p.icon, p.name)}</div>
                                            <div><p className="m-name">{p.name}</p><p className="m-price">Stock: {p.stock}</p></div>
                                        </div>
                                        <div className="manage-actions">
                                          <button className="edit-btn" onClick={() => { setIsEditing(true); setEditId(p.id); setNewP(p); window.scrollTo({top:0, behavior:'smooth'}); }}><Edit3 size={16} /></button>
                                          <button className="del-btn" onClick={() => handleDeleteProduct(p.id)}><Trash2 size={16}/></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
          ) : null}
        </AnimatePresence>

        {/* DETAIL MODAL OVERLAY */}
        {selectedProduct && (
          <div className="modal-overlay" onClick={() => setSelectedProduct(null)}>
             <motion.div className="detail-modal" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={e => e.stopPropagation()}>
                <div className="modal-visual">{renderVisual(selectedProduct.icon, selectedProduct.name)}</div>
                <div className="modal-info">
                  <div className="close-modal" onClick={() => setSelectedProduct(null)}><X /></div>
                  <p className="hero-sub">{selectedProduct.category}</p>
                  <h2>{selectedProduct.name}</h2>
                  <p className="modal-desc">{selectedProduct.desc}</p>
                  <div className="modal-meta">
                     <span>Stock: {selectedProduct.stock}</span>
                     <span className="price">KSh {Number(selectedProduct.price).toLocaleString()}</span>
                  </div>
                  <button className="submit-btn" disabled={selectedProduct.stock <= 0} onClick={() => addToCart(selectedProduct)}>
                    {selectedProduct.stock > 0 ? "Add to Cart" : "Out of Stock"}
                  </button>
                </div>
             </motion.div>
          </div>
        )}

        <footer className="luxe-footer">
           <div className="footer-content">
              <div className="footer-brand"><h2>LUXE</h2><p>Handcrafted Excellence.</p></div>
              <div className="footer-links">
                 <span onClick={() => setLegalContent({title:'Privacy', body:'Encrypted transactions.'})}>Privacy</span>
                 <span onClick={() => setLegalContent({title:'Terms', body:'Premium guarantee.'})}>Terms</span>
              </div>
              <div className="footer-social">
                <a href="https://instagram.com" target="_blank" rel="noreferrer"><Camera size={20}/></a>
                <a href="https://twitter.com" target="_blank" rel="noreferrer"><Send size={20}/></a>
                <a href="https://luxe.market" target="_blank" rel="noreferrer"><Globe size={20}/></a>
              </div>
           </div>
        </footer>
      </div>
    </HelmetProvider>
  );
};

export default App;