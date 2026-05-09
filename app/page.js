export default function Home() {
  return (
    <div style={{ padding: 40, fontFamily: "sans-serif" }}>
      <h1 style={{ fontSize: 32, marginBottom: 20 }}>
        🐄 SGMS Dashboard
      </h1>

      <p style={{ marginBottom: 30 }}>
        Smart Gaushala Management System
      </p>

      <div style={{ display: "flex", gap: 20 }}>
        
        <a href="/dashboard" style={card}>
          📊 Dashboard
        </a>

        <a href="/cows" style={card}>
          🐄 Cow Registry
        </a>

        <a href="/milk" style={card}>
          🥛 Milk Tracking
        </a>

      </div>
    </div>
  );
}

// Card style
const card = {
  padding: 20,
  borderRadius: 10,
  background: "#1e293b",
  color: "white",
  textDecoration: "none",
  fontSize: 18,
};