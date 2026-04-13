import React, { useState } from 'react';

function App() {
  const [inputs, setInputs] = useState({ a: 3, b: 2 });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSolve = async () => {
    setLoading(true);
    try {
      // Note: In a production K8s setup, you'd use a proxy or ingress.
      // For this lab, we connect to the port-forwarded backend.
      const res = await fetch('http://localhost:8000/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inputs),
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      alert("Backend not reachable. Ensure 'kubectl port-forward service/ai-backend-service 8000:8000' is running!");
    }
    setLoading(false);
  };

  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif', maxWidth: '500px', margin: 'auto' }}>
      <h1 style={{ color: '#2c3e50' }}>Distributed Optimizer</h1>
      <p>Solve: Maximize Z = aX + bY subject to constraints.</p>
      
      <div style={{ background: '#f8f9fa', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>Coefficient a (for X):</label>
          <input 
            type="number" 
            value={inputs.a} 
            onChange={e => setInputs({...inputs, a: parseFloat(e.target.value) || 0})} 
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
          />
        </div>
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px' }}>Coefficient b (for Y):</label>
          <input 
            type="number" 
            value={inputs.b} 
            onChange={e => setInputs({...inputs, b: parseFloat(e.target.value) || 0})} 
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
          />
        </div>
        <button 
          onClick={handleSolve} 
          disabled={loading}
          style={{ 
            width: '100%', 
            padding: '12px', 
            background: loading ? '#95a5a6' : '#3498db', 
            color: 'white', 
            border: 'none', 
            borderRadius: '4px', 
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            fontWeight: 'bold'
          }}
        >
          {loading ? 'Processing on Ray...' : 'Run Optimization'}
        </button>
      </div>

      {result && (
        <div style={{ marginTop: '30px', padding: '20px', border: '2px solid #3498db', borderRadius: '10px', background: '#eaf2f8' }}>
          <h2 style={{ marginTop: 0, color: '#2980b9' }}>Optimal Results</h2>
          <div style={{ fontSize: '18px' }}>
            <p><strong>Maximum Z:</strong> <span style={{ color: '#e74c3c' }}>{result.Z?.toFixed(4)}</span></p>
            <p><strong>X value:</strong> {result.X?.toFixed(4)}</p>
            <p><strong>Y value:</strong> {result.Y?.toFixed(4)}</p>
            <hr />
            <p style={{ fontSize: '14px', color: '#7f8c8d' }}>
              <strong>Execution Info:</strong><br />
              Status: {result.status}<br />
              Processed by Ray Worker (PID): <span style={{ color: '#27ae60', fontWeight: 'bold' }}>{result.worker_id}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
