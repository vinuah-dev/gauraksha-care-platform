"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useRouter, usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  PawPrint,
  Milk,
  Syringe,
  Shield,
  LogOut,
  LogIn,
  Menu,
  FileText
} from "lucide-react";

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [open, setOpen] = useState(true);

  // 🔐 GET USER ROLE FROM FIRESTORE
  const fetchRole = async (uid) => {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      setRole(snap.data().role);
    } else {
      setRole("user");
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);

      if (u) {
        await fetchRole(u.uid);
      } else {
        setRole(null);
      }
    });

    return () => unsub();
  }, []);

  const logout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  const NavItem = ({ icon: Icon, label, path }) => {
    const active = pathname === path;

    return (
      <motion.button
        whileHover={{ scale: 1.05 }}
        onClick={() => router.push(path)}
        className={`flex items-center gap-3 p-3 rounded-xl transition ${
          active ? "bg-white/20 border border-white/20" : "hover:bg-white/10"
        }`}
      >
        <Icon size={18} />
        {open && <span>{label}</span>}
      </motion.button>
    );
  };

  return (
    <>
      {/* MOBILE TOP */}
      <div className="md:hidden flex items-center justify-between p-4 bg-[#020617]">
        <h1>SGMS</h1>
        <Menu onClick={() => setOpen(!open)} />
      </div>

      {/* SIDEBAR */}
      <motion.div
        animate={{ width: open ? 220 : 70 }}
        className="hidden md:flex flex-col h-screen bg-white/5 backdrop-blur-xl border-r border-white/10 p-4 text-white"
      >
        <h2 className="mb-6 text-xl font-bold">🐄 SGMS</h2>

        <div className="flex flex-col gap-2">

          <NavItem icon={LayoutDashboard} label="Dashboard" path="/dashboard" />
          <NavItem icon={PawPrint} label="Cows" path="/cows" />
          <NavItem icon={Milk} label="Milk" path="/milk" />
          <NavItem icon={Syringe} label="Vaccination" path="/vaccination" />

          {/* 🔒 ADMIN ONLY */}
          {(role === "admin" || role === "superadmin") && (
            <>
              <NavItem icon={Shield} label="Admin" path="/admin" />
              <NavItem icon={FileText} label="Logs" path="/admin/logs" />
            </>
          )}

        </div>

        {/* BOTTOM */}
        <div className="mt-auto">
          {!user ? (
            <NavItem icon={LogIn} label="Login" path="/login" />
          ) : (
            <button
              onClick={logout}
              className="flex items-center gap-3 p-3 rounded-xl bg-red-500/20 hover:bg-red-500/30"
            >
              <LogOut size={18} />
              {open && "Logout"}
            </button>
          )}
        </div>
      </motion.div>
    </>
  );
}