import { useEffect,useState } from "react";
import { BrowserRouter,Routes,Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import BrowsePage from "./pages/BrowsePage";
import AuthPage from "./pages/AuthPage";
import ListingFormPage from "./pages/ListingFormPage";
import DetailPage from "./pages/DetailPage";
import ProfilePage from "./pages/ProfilePage";
import { AuthProvider } from "./context/AuthContext";
import { api } from "./services/api";
function Shell(){const [flags,setFlags]=useState(null),[error,setError]=useState("");useEffect(()=>{api("/config").then(setFlags).catch(e=>setError(e.message))},[]);return <><Navbar/><main className="page-shell">{error?<p className="error-message">{error}</p>:!flags?<p className="loading">Preparing your getaway…</p>:<Routes><Route path="/" element={<BrowsePage flags={flags}/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="/profile" element={<ProfilePage/>}/><Route path="/listings/new" element={<ListingFormPage/>}/><Route path="/listings/:id" element={<DetailPage/>}/><Route path="/listings/:id/edit" element={<ListingFormPage/>}/><Route path="*" element={<section className="empty-state"><h2>Page not found</h2><a href="/">Return home</a></section>}/></Routes>}</main><footer><LinkFooter/><span>© {new Date().getFullYear()} StayHub · Find your somewhere.</span></footer></>}
function LinkFooter(){return <strong className="footer-brand">stay<span>hub</span></strong>}
export default function App(){return <AuthProvider><BrowserRouter><Shell/></BrowserRouter></AuthProvider>}
