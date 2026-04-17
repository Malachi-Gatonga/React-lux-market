import React, { useState } from 'react';

const SellerDashboard = () => {
  const [productName, setProductName] = useState('');
  const [price, setPrice] = useState('');

  const handleAddProduct = (e) => {
    e.preventDefault();
    const newProduct = { productName, price };
    console.log("New Product to add:", newProduct);
    alert("Product will be saved to MongoDB later!");
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Seller Dashboard</h2>
      <p>Add a new product to the store</p>
      <form onSubmit={handleAddProduct}>
        <input 
            type="text" 
            placeholder="Product Name" 
            value={productName} 
            onChange={(e) => setProductName(e.target.value)} 
        /><br /><br />
        <input 
            type="number" 
            placeholder="Price" 
            value={price} 
            onChange={(e) => setPrice(e.target.value)} 
        /><br /><br />
        <button type="submit">Add Product</button>
      </form>
    </div>
  );
};

export default SellerDashboard;