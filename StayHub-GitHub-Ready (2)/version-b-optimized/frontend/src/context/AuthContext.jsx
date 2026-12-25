import { createContext, useContext, useMemo, useState } from "react";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("stayhub-user")) } catch { return null } });
  const login = value => { setUser(value); localStorage.setItem("stayhub-user", JSON.stringify(value)); };
  const logout = () => { setUser(null); localStorage.removeItem("stayhub-user"); };
  const value = useMemo(() => ({ user, login, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
