import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
export default function AuthPage({ mode }) {
  const [form,setForm]=useState({username:"",password:""}),[error,setError]=useState(""),[busy,setBusy]=useState(false);const {login}=useAuth();const navigate=useNavigate();const location=useLocation();
  async function submit(e){e.preventDefault();setBusy(true);setError("");try{const data=await api(`/${mode}`,{method:"POST",body:JSON.stringify(form)});login(data);navigate(location.state?.from||"/")}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <section className="auth-layout"><div className="auth-art"><span>STAY AWHILE</span><h2>Make room<br/>for <em>elsewhere.</em></h2><p>Find the stay that feels like part of the journey.</p></div><form className="auth-card" onSubmit={submit}><span className="eyebrow">WELCOME {mode==="login"?"BACK":"TO STAYHUB"}</span><h1>{mode==="login"?"Log in":"Create your account"}</h1><label>Username<input required minLength="3" maxLength="30" value={form.username} onChange={e=>setForm({...form,username:e.target.value})}/></label><label>Password<input required minLength="6" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>{error&&<p className="error-message">{error}</p>}<button className="primary-button" disabled={busy}>{busy?"Please wait…":mode==="login"?"Log in":"Create account"}</button><p className="auth-switch">{mode==="login"?"New to StayHub? ":"Already have an account? "}<Link to={mode==="login"?"/register":"/login"}>{mode==="login"?"Sign up":"Log in"}</Link></p></form></section>;
}
