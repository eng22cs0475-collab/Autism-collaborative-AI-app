import React from 'react';

function App() {
    console.log("App rendering");
    return (
        <div style={{ background: 'blue', color: 'white', padding: '100px', textAlign: 'center' }}>
            <h1>AI Autism Care - Development Mode</h1>
            <p>If you see this, the basic React setup is working.</p>
            <button onClick={() => window.location.reload()}>Refresh Page</button>
        </div>
    );
}

export default App;
