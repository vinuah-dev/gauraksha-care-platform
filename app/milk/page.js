"use client";

import { useEffect, useState } from "react";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  addDoc,
  onSnapshot,
  deleteDoc,
  doc
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts";

export default function Milk() {
  const ADMIN_EMAIL = "24shahv@rbunagpur.in";

  const [milk, setMilk] = useState("");
  const [date, setDate] = useState("");
  const [selectedCow, setSelectedCow] = useState("");
  const [cows, setCows] = useState([]);

  const [records, setRecords] = useState([]);
  const [user, setUser] = useState(null);

  // 🔐 Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, setUser);
    return () => unsub();
  }, []);

  // 🐄 Fetch cows
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "cows"), (snapshot) => {
      setCows(snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })));
    });
    return () => unsub();
  }, []);

  // 🥛 Milk records
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "milk"), (snapshot) => {
      setRecords(snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })));
    });
    return () => unsub();
  }, []);

  // 🧾 AUDIT LOGGER
  const logAction = async (action, details) => {
    await addDoc(collection(db, "auditLogs"), {
      action,
      userEmail: auth.currentUser?.email,
      details,
      timestamp: new Date().toISOString()
    });
  };

  // ➕ Add milk
  const addMilk = async () => {
    if (!user) return alert("Login required");
    if (!milk || !date || !selectedCow) return;

    const cow = cows.find(c => c.id === selectedCow);

    await addDoc(collection(db, "milk"), {
      milk,
      date,
      cowId: selectedCow,
      cowName: cow?.name || "Unknown"
    });

    // 🔥 LOG
    await logAction(
      "ADD_MILK",
      `${cow?.name || "Unknown"} - ${milk}L on ${date}`
    );

    setMilk("");
  };

  // ❌ Delete
  const deleteMilk = async (id) => {
    if (user?.email !== ADMIN_EMAIL)
      return alert("Only admin");

    const record = records.find(r => r.id === id);

    await deleteDoc(doc(db, "milk", id));

    // 🔥 LOG
    await logAction(
      "DELETE_MILK",
      `${record?.cowName} - ${record?.milk}L on ${record?.date}`
    );
  };

  // 📊 Group by date
  const grouped = {};

  records.forEach((r) => {
    if (!grouped[r.date]) grouped[r.date] = [];
    grouped[r.date].push(r);
  });

  // 📈 Chart (last 7 days)
  const chartData = Object.keys(grouped)
    .sort((a, b) => new Date(a) - new Date(b))
    .slice(-7)
    .map((d) => ({
      date: d,
      total: grouped[d].reduce((sum, r) => sum + Number(r.milk), 0)
    }));

  // 🐄 Milk per cow chart data
  const cowChartData = Object.values(
    records.reduce((acc, r) => {
      const name = r.cowName || "Unknown";

      if (!acc[name]) {
        acc[name] = { cow: name, total: 0 };
      }

      acc[name].total += Number(r.milk);
      return acc;
    }, {})
  );

  // 🔢 Today total
  const today = new Date().toISOString().split("T")[0];
  const todayTotal = grouped[today]
    ? grouped[today].reduce((s, r) => s + Number(r.milk), 0)
    : 0;

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">🥛 Milk Dashboard</h1>

      {/* TOP CARDS */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <div className="card">
          <p className="text-gray-400">Today's Milk</p>
          <h1 className="text-2xl">{todayTotal} L</h1>
        </div>

        <div className="card">
          <p className="text-gray-400">Total Entries</p>
          <h1 className="text-2xl">{records.length}</h1>
        </div>

        <div className="card">
          <p className="text-gray-400">Days Tracked</p>
          <h1 className="text-2xl">{Object.keys(grouped).length}</h1>
        </div>
      </div>

      {/* 🐄 MILK PER COW */}
      <div className="card h-[300px] mb-6">
        <h2 className="mb-4">Milk by Cow</h2>

        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={cowChartData}>
            <XAxis dataKey="cow" stroke="#aaa" />
            <YAxis stroke="#aaa" />
            <Tooltip />
            <Bar dataKey="total" fill="#60a5fa" radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 📊 DAILY CHART */}
      <div className="card h-[300px] mb-6">
        <h2 className="mb-4">Milk Production (Last 7 Days)</h2>

        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <XAxis dataKey="date" stroke="#aaa" />
            <YAxis stroke="#aaa" />
            <Tooltip />
            <Bar dataKey="total" fill="#22c55e" radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ADD FORM */}
      {user && (
        <div className="card flex gap-3 mb-6 flex-wrap">

          <select
            className="input"
            value={selectedCow}
            onChange={(e) => setSelectedCow(e.target.value)}
          >
            <option value="">Select Cow</option>
            {cows.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            className="input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <input
            className="input"
            placeholder="Milk (L)"
            value={milk}
            onChange={(e) => setMilk(e.target.value)}
          />

          <button className="btn" onClick={addMilk}>
            Add
          </button>
        </div>
      )}

      {!user && <p>🔒 Login to modify data</p>}

      {/* DAILY DETAILS */}
      <div className="space-y-6">
        {Object.keys(grouped)
          .sort((a, b) => new Date(b) - new Date(a))
          .map((dateKey) => {
            const day = grouped[dateKey];
            const total = day.reduce((s, r) => s + Number(r.milk), 0);

            return (
              <div key={dateKey} className="card">
                <h2 className="text-lg font-semibold mb-3">
                  📅 {dateKey} — {total} L
                </h2>

                {day.map((r) => (
                  <div
                    key={r.id}
                    className="flex justify-between p-2 bg-[#1e293b] rounded mb-2"
                  >
                    <span>
                      🐄 {r.cowName || "Unknown"} — {r.milk} L
                    </span>

                    {user?.email === ADMIN_EMAIL && (
                      <button
                        onClick={() => deleteMilk(r.id)}
                        className="text-red-400"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
      </div>
    </div>
  );
}