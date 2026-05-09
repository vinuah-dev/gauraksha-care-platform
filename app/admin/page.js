"use client";

import { useEffect, useState } from "react";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  getDoc,
  addDoc
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function AdminPanel() {
  const SUPER_ADMIN = "24shahv@rbunagpur.in"; // 🔥 HARD CODED SUPER ADMIN

  const [users, setUsers] = useState([]);
  const [currentRole, setCurrentRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  const [newAdminEmail, setNewAdminEmail] = useState("");

  // 🔍 Get current user role
  const checkRole = async (user) => {
    const ref = doc(db, "users", user.uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      // 🔥 Auto assign superadmin if email matches
      const role = user.email === SUPER_ADMIN ? "superadmin" : "user";

      await setDoc(ref, {
        email: user.email,
        role
      });

      setCurrentRole(role);
    } else {
      setCurrentRole(snap.data().role);
    }
  };

  // 📥 Fetch users
  const fetchUsers = async () => {
    const snapshot = await getDocs(collection(db, "users"));
    setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  // 🔥 AUDIT LOGGER
  const logAction = async (action, details) => {
    await addDoc(collection(db, "auditLogs"), {
      action,
      userEmail: currentUser?.email,
      details,
      timestamp: new Date().toISOString()
    });
  };

  // 🔼 Make admin
  const makeAdmin = async (id, email) => {
    await setDoc(doc(db, "users", id), {
      email,
      role: "admin"
    });

    await logAction("MAKE_ADMIN", email);
    fetchUsers();
  };

  // 🔽 Remove admin
  const makeUser = async (id, email) => {
    await setDoc(doc(db, "users", id), {
      email,
      role: "user"
    });

    await logAction("REMOVE_ADMIN", email);
    fetchUsers();
  };

  // ⭐ SET SUPER ADMIN (ONLY ONE)
  const makeSuperAdmin = async (id, email) => {
    const existing = users.find(u => u.role === "superadmin");

    if (existing) {
      return alert("Super Admin already exists!");
    }

    await setDoc(doc(db, "users", id), {
      email,
      role: "superadmin"
    });

    await logAction("MAKE_SUPERADMIN", email);
    fetchUsers();
  };

  // ➕ Add admin by email
  const addAdminByEmail = async () => {
    if (!newAdminEmail) return;

    const existing = users.find(u => u.email === newAdminEmail);

    if (existing) {
      await makeAdmin(existing.id, existing.email);
    } else {
      await setDoc(doc(db, "users", newAdminEmail), {
        email: newAdminEmail,
        role: "admin"
      });
    }

    await logAction("ADD_ADMIN_EMAIL", newAdminEmail);

    setNewAdminEmail("");
    fetchUsers();
  };

  // 🔄 Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setLoading(false);
        return;
      }

      setCurrentUser(user);
      await checkRole(user);
      await fetchUsers();
      setLoading(false);
    });

    return () => unsub();
  }, []);

  if (loading) return <h1 className="p-6">Loading...</h1>;

  if (currentRole !== "admin" && currentRole !== "superadmin") {
    return <h1 className="p-6 text-red-500">❌ Access Denied</h1>;
  }

  return (
    <div className="page">
      <h1 className="title">Admin Panel</h1>

      {/* ADD ADMIN */}
      <div className="card flex gap-3 mb-6">
        <input
          className="input"
          placeholder="Enter email"
          value={newAdminEmail}
          onChange={(e) => setNewAdminEmail(e.target.value)}
        />
        <button className="btn" onClick={addAdminByEmail}>
          Add Admin
        </button>
      </div>

      {/* USERS */}
      {users.map((u) => {
        const isYou = u.email === currentUser?.email;
        const isSuper = u.email === SUPER_ADMIN;

        return (
          <div key={u.id} className="card flex justify-between items-center mb-3">
            <div>
              <p>
                {u.email}{" "}
                {isYou && <span className="text-green-400">(You)</span>}
              </p>
              <p className="text-gray-400 text-sm">
                Role: {u.role}
              </p>
            </div>

            {/* 🔒 BUTTON LOGIC */}
            <div className="flex gap-2">

              {/* ❌ NO BUTTON FOR YOURSELF */}
              {isYou && (
                <span className="text-gray-400 text-sm">No actions</span>
              )}

              {/* ❌ SUPER ADMIN LOCKED */}
              {!isYou && isSuper && (
                <span className="text-yellow-400 text-sm">
                  Super Admin
                </span>
              )}

              {/* ✅ OTHER USERS */}
              {!isYou && !isSuper && (
                <>
                  {currentRole === "superadmin" && (
                    <button
                      onClick={() => makeSuperAdmin(u.id, u.email)}
                      className="btn"
                    >
                      Make Super
                    </button>
                  )}

                  {u.role !== "admin" && (
                    <button
                      onClick={() => makeAdmin(u.id, u.email)}
                      className="btn"
                    >
                      Make Admin
                    </button>
                  )}

                  {u.role === "admin" && (
                    <button
                      onClick={() => makeUser(u.id, u.email)}
                      className="btn-danger"
                    >
                      Remove Admin
                    </button>
                  )}
                </>
              )}

            </div>
          </div>
        );
      })}
    </div>
  );
}