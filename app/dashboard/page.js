"use client";

import { useEffect, useState } from "react";
import { db, auth } from "@/lib/firebase";
import { collection, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from "recharts";

export default function Dashboard() {
  const [totalCows, setTotalCows] = useState(0);
  const [totalMilk, setTotalMilk] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, setUser);

    // 🐄 COWS
    const unsubCows = onSnapshot(collection(db, "cows"), (snap) => {
      setTotalCows(snap.size);
    });

    // 🥛 MILK (FIXED SORTING)
    const unsubMilk = onSnapshot(collection(db, "milk"), (snap) => {
      let total = 0;
      const today = new Date().toDateString();
      const map = {};

      snap.forEach((doc) => {
        const d = doc.data();
        const dateObj = new Date(d.date);

        // Today's milk
        if (dateObj.toDateString() === today) {
          total += Number(d.milk);
        }

        // 🔥 Use ISO format for correct sorting
        const key = dateObj.toISOString().split("T")[0]; // YYYY-MM-DD
        map[key] = (map[key] || 0) + Number(d.milk);
      });

      setTotalMilk(total);

      // 🔥 SORT DATA PROPERLY
      const sorted = Object.keys(map)
        .map((k) => ({
          rawDate: k,
          milk: map[k],
          dateObj: new Date(k)
        }))
        .sort((a, b) => a.dateObj - b.dateObj) // ✅ ascending
        .map((item) => ({
          date: new Date(item.rawDate).toLocaleDateString("en-GB"), // clean display
          milk: item.milk
        }));

      setChartData(sorted);
    });

    // 💉 ALERTS
    const unsubVacc = onSnapshot(collection(db, "vaccination"), (snap) => {
      const overdue = [];
      snap.forEach((doc) => {
        const d = doc.data();
        if (new Date(d.dueDate) < new Date()) overdue.push(d);
      });
      setAlerts(overdue);
    });

    return () => {
      unsubAuth();
      unsubCows();
      unsubMilk();
      unsubVacc();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#020617] to-[#0f172a] text-white p-6">

      {/* HEADER */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        {!user && (
          <p className="text-yellow-400 mt-1 text-sm">
            🔒 View-only mode (login to edit)
          </p>
        )}
      </div>

      {/* CARDS */}
      <div className="grid md:grid-cols-3 gap-5">
        <Card title="Total Cows" value={totalCows} />
        <Card title="Milk Today" value={`${totalMilk} L`} />
        <Card title="Alerts" value={alerts.length} danger />
      </div>

      {/* CHART */}
      <motion.div
        className="mt-8 p-6 rounded-2xl backdrop-blur-lg bg-white/5 border border-white/10 shadow-lg"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <h2 className="mb-4 text-lg font-semibold">Milk Production</h2>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid stroke="#333" />
            <XAxis dataKey="date" stroke="#aaa" />
            <YAxis stroke="#aaa" />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="milk"
              stroke="#22c55e"
              strokeWidth={3}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>

      {/* ALERTS */}
      <motion.div
        className="mt-8 p-6 rounded-2xl backdrop-blur-lg bg-white/5 border border-white/10"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <h2 className="text-lg font-semibold mb-3">🚨 Alerts</h2>

        {alerts.length === 0 ? (
          <p className="text-gray-400">No alerts</p>
        ) : (
          <div className="space-y-3">
            {alerts.map((a, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-red-500/10 border border-red-500/20"
              >
                {a.vaccine} due on {a.dueDate}
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

/* ---------- CARD ---------- */

function Card({ title, value, danger }) {
  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      className="p-5 rounded-2xl backdrop-blur-lg bg-white/5 border border-white/10 shadow-md"
    >
      <p className="text-gray-400 text-sm">{title}</p>
      <h1
        className={`text-2xl font-bold ${
          danger ? "text-red-400" : "text-white"
        }`}
      >
        {value}
      </h1>
    </motion.div>
  );
}