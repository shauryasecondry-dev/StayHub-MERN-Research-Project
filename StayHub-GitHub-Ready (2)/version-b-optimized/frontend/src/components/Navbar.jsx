import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return <header className="site-header"><Link className="brand" to="/">stay<span>hub</span><small> find your somewhere</small></Link><nav><NavLink to="/">Explore</NavLink>{user ? <><NavLink to="/listings/new" className="nav-cta">+ Add a stay</NavLink><NavLink to="/profile" className="welcome">Hi, {user.username}</NavLink><button className="link-button" onClick={() => { logout(); navigate("/"); }}>Log out</button></> : <><NavLink to="/login">Log in</NavLink><NavLink to="/register" className="nav-cta">Sign up</NavLink></>}</nav></header>;
}
