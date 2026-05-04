import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);

  if (!user) return null;

  return (
    <div style={{ padding: "10px", background: "#eee" }}>
      <span>
        Logged in as <strong>{user.name}</strong> ({user.role})
      </span>
      <button
        onClick={logout}
        style={{ marginLeft: "20px" }}
      >
        Logout
      </button>
    </div>
  );
}
