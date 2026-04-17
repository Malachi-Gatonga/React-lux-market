import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { ShoppingBag, User, LayoutDashboard, LogOut, PlusCircle, Package, ArrowRight, Star } from 'lucide-react';
import './App.css';

const App = () => {
  // --- STATE MANAGEMENT ---
  const [view, setView] = useState('store'); // store, login, sellerDash
  const [role, setRole] = useState('buyer');
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  
  // Initial Products
  const [products, setProducts] = useState([
    { id: 1, name: "Chronos Elite", price: 85000, icon: "⌚", desc: "Titanium Swiss-made timepiece.", tag: "Bestseller" },
    { id: 2, name: "Noir Fragrance", price: 12500, icon: "🧴", desc: "Essence of Oud and Sandalwood.", tag: "Limited" },
    { id: 3, name: "Vanguard Leather", price: 45000, icon: "💼", desc: "Full-grain Italian travel bag.", tag: "New" },
    { id: 4, name: "Aura Sound", price: 32000, icon: "🎧", desc: "Studio noise-cancelling tech.", tag: "Top Rated" },
    { id: 5, name: "Velvet Night", price: 18000, icon: "🕶", desc: "Polarized Carbon Frame.", tag: "Accessory" },
  ]);

  // --- CAROUSEL LOGIC ---
  const carouselRef = useRef();
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (carouselRef.current) {
      // Calculate how far the carousel can slide
      setWidth(carouselRef.current.scrollWidth - carouselRef.current.offsetWidth);
    }
  }, [view, products]); // Re-calculate when view changes or products are added

  // --- ACTIONS ---
  const addToCart = (p) => {
    setCart([...cart, p]);
  };

  const [newP, setNewP] = useState({ name: '', price: '', desc: '', icon: '📦' });
  const handleAddProduct = (e) => {
    e.preventDefault();
    const product = { ...newP, id: Date.now(), price: Number(newP.price), tag: "Seller Choice" };
    setProducts([product, ...products]);
    setNewP({ name: '', price: '', desc: '', icon: '📦' });
    alert("Listing published to LUXE Market!");
    setView('store');
  };

  return (
    <HelmetProvider>
      <div className="app-wrapper">
        <Helmet>
          <title>LUXE | Boutique Excellence</title>
          <meta name="description" content="Premium luxury e-commerce experience." />
        </Helmet>

        {/* --- NAVIGATION --- */}
        <nav className="nav-container">
          <div className="nav-brand" onClick={() => setView('store')}>LUXE</div>
          <div className="nav-links">
            <span onClick={() => setView('store')}>Collection</span>
            {user?.role === 'seller' && (
              <span onClick={() => setView('sellerDash')} className="dash-link">
                <LayoutDashboard size={18} /> Dashboard
              </span>
            )}
            <div className="nav-cart">
              <ShoppingBag size={20} />
              <span className="cart-count">{cart.length}</span>
            </div>
            {user ? (
              <div className="user-profile">
                <span className="user-name">{user.name}</span>
                <LogOut size={18} className="icon-btn" onClick={() => {setUser(null); setView('store');}} />
              </div>
            ) : (
              <button className="auth-btn" onClick={() => setView('login')}>
                <User size={18} /> Sign In
              </button>
            )}
          </div>
        </nav>

        <AnimatePresence mode="wait">
          {/* --- STORE VIEW --- */}
          {view === 'store' && (
            <motion.div key="store" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <header className="hero">
                <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8 }}>
                  <p className="hero-sub">ESTABLISHED 2024</p>
                  <h1>Curating <span>World Class</span> <br/> Essentials.</h1>
                  <button className="hero-cta">View Lookbook <ArrowRight size={16} /></button>
                </motion.div>
              </header>

              {/* DRAGGABLE CAROUSEL */}
              <section className="featured-section">
                <div className="section-header">
                  <h2 className="section-title">Editor's Choice</h2>
                  <p className="drag-hint">DRAG TO EXPLORE</p>
                </div>
                
                <motion.div ref={carouselRef} className="carousel-outer">
                  <motion.div 
                    drag="x" 
                    dragConstraints={{ right: 0, left: -width }} 
                    className="carousel-inner"
                  >
                    {products.map((p) => (
                      <motion.div 
                        key={p.id} 
                        className="carousel-card"
                        whileHover={{ y: -15 }}
                        transition={{ type: "spring", stiffness: 300 }}
                      >
                        <div className="card-tag">{p.tag}</div>
                        <div className="card-visual">{p.icon}</div>
                        <div className="card-content">
                          <h3>{p.name}</h3>
                          <p>{p.desc}</p>
                          <div className="card-footer">
                            <span className="price">KSh {p.price.toLocaleString()}</span>
                            <button className="buy-btn" onClick={() => addToCart(p)}>Add</button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                </motion.div>
              </section>

              {/* COLLECTION GRID */}
              <section className="grid-section">
                <h2 className="section-title">Full Inventory</h2>
                <div className="product-grid">
                  {products.map(p => (
                    <motion.div 
                      key={p.id} className="grid-card"
                      whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.5)" }}
                    >
                      <div className="grid-visual">{p.icon}</div>
                      <h4>{p.name}</h4>
                      <p>KSh {p.price.toLocaleString()}</p>
                      <button className="grid-buy" onClick={() => addToCart(p)}>Purchase</button>
                    </motion.div>
                  ))}
                </div>
              </section>
            </motion.div>
          )}

          {/* --- LOGIN VIEW --- */}
          {view === 'login' && (
            <motion.div key="login" className="auth-screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="auth-card">
                <h2>Membership</h2>
                <div className="role-toggle">
                  <button className={role === 'buyer' ? 'active' : ''} onClick={() => setRole('buyer')}>Buyer</button>
                  <button className={role === 'seller' ? 'active' : ''} onClick={() => setRole('seller')}>Seller</button>
                </div>
                <input type="email" placeholder="Email Address" className="auth-input" />
                <input type="password" placeholder="Password" className="auth-input" />
                <button className="submit-btn" onClick={() => {
                  setUser({ name: "Alex", role: role });
                  setView(role === 'seller' ? 'sellerDash' : 'store');
                }}>Access Store</button>
              </div>
            </motion.div>
          )}

          {/* --- SELLER DASHBOARD --- */}
          {view === 'sellerDash' && (
            <motion.div key="dash" className="dash-screen" initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
              <div className="dash-sidebar">
                <div className="sidebar-head">LUXE BOX</div>
                <div className="sidebar-item active"><Package size={18} /> Inventory</div>
                <div className="sidebar-item"><Star size={18} /> Reviews</div>
                <div className="sidebar-item logout" onClick={() => {setUser(null); setView('store');}}><LogOut size={18} /> Exit</div>
              </div>
              
              <div className="dash-main">
                <div className="dash-header">
                  <h1>Seller Hub</h1>
                  <p>Welcome, {user?.name}. Manage your premium listings.</p>
                </div>

                <div className="dash-grid">
                  <div className="form-container">
                    <h3><PlusCircle size={20} /> Add New Listing</h3>
                    <form onSubmit={handleAddProduct}>
                      <input placeholder="Product Name" value={newP.name} onChange={e => setNewP({...newP, name: e.target.value})} required />
                      <input type="number" placeholder="Price (KSh)" value={newP.price} onChange={e => setNewP({...newP, price: e.target.value})} required />
                      <textarea placeholder="Description" value={newP.desc} onChange={e => setNewP({...newP, desc: e.target.value})} />
                      <button type="submit" className="submit-btn">List Product</button>
                    </form>
                  </div>

                  <div className="recent-list">
                    <h3>Your Active Collection</h3>
                    {products.slice(0, 3).map(p => (
                      <div key={p.id} className="mini-card">
                        <span>{p.icon} {p.name}</span>
                        <span>KSh {p.price.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </HelmetProvider>
  );
};

export default App;