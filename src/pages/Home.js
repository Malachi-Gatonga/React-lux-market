import React, { useState } from 'react';

const Home = () => {
  // Mock data (This will come from MongoDB later)
  const [products] = useState([
    { id: 1, name: "Laptop", price: 999, description: "Powerful gaming laptop" },
    { id: 2, name: "Headphones", price: 199, description: "Noise cancelling" },
  ]);

  return (
    <div style={{ padding: "20px" }}>
      <h1>Available Products</h1>
      <div style={{ display: "flex", gap: "20px" }}>
        {products.map(product => (
          <div key={product.id} style={{ border: "1px solid #ccc", padding: "15px", borderRadius: "8px" }}>
            <h3>{product.name}</h3>
            <p>{product.description}</p>
            <p><strong>${product.price}</strong></p>
            <button onClick={() => alert('Added to cart!')}>Buy Now</button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Home;