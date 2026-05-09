"use client";

import { useState, useEffect } from "react";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function Vaccination() {
  const [cows, setCows] = useState([]);
  const [selectedCow, setSelectedCow] = useState("");
  const [vaccine, setVaccine] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [records, setRecords] = useState([]);
  const [user, setUser] = useState(null);

  // 🔐 Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, setUser);
    return () => unsub();
  }, []);

  // 🐄 Fetch cows
  const fetchCows = async () => {
    const snapshot = await getDocs(collection(db, "cows"));
    setCows(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  // 💉 Fetch records
  const fetchRecords = async () => {
    const snapshot = await getDocs(collection(db, "vaccination"));
    setRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  useEffect(() => {
    fetchCows();
    fetchRecords();
  }, []);

  // 🧾 AUDIT LOGGER
  const logAction = async (action, details) => {
    await addDoc(collection(db, "auditLogs"), {
      action,
      userEmail: auth.currentUser?.email || "unknown",
      details,
      timestamp: new Date().toISOString()
    });
  };

  // ➕ Add vaccination
  const addVaccination = async () => {
    if (!selectedCow || !vaccine || !dueDate) return;

    const cow = cows.find(c => c.id === selectedCow);

    await addDoc(collection(db, "vaccination"), {
      cowId: selectedCow,
      cowName: cow?.name || "Unknown",
      vaccine,
      dueDate
    });

    // 🔥 LOG
    await logAction(
      "ADD_VACCINATION",
      `${cow?.name || "Unknown"} - ${vaccine} due on ${dueDate}`
    );

    setVaccine("");
    setDueDate("");
    setSelectedCow("");

    fetchRecords();
  };

  // ❌ Delete vaccination
  const deleteRecord = async (id) => {
    const record = records.find(r => r.id === id);

    await deleteDoc(doc(db, "vaccination", id));

    // 🔥 LOG
    await logAction(
      "DELETE_VACCINATION",
      `${record?.cowName} - ${record?.vaccine} (${record?.dueDate})`
    );

    fetchRecords();
  };

  // 🔍 Get cow name fallback
  const getCowName = (id) => {
    return cows.find(c => c.id === id)?.name || "Unknown";
  };

  // ⏰ Status
  const isOverdue = (date) => {
    return new Date(date) < new Date();
  };

  return (
    <div className="min-h-screen p-6 text-white">

      {/* HEADER */}
      <h1 className="text-3xl font-bold mb-6">
        💉 Vaccination System
      </h1>

      {/* FORM */}
      <div className="card flex flex-wrap gap-3 mb-6">

        {/* 🐄 Cow */}
        <select
          className="input"
          value={selectedCow}
          onChange={(e) => setSelectedCow(e.target.value)}
        >
          <option value="">Select Cow</option>
          {cows.map((cow) => (
            <option key={cow.id} value={cow.id}>
              {cow.name}
            </option>
          ))}
        </select>

        {/* 💉 Vaccine */}
        <input
          className="input"
          value={vaccine}
          onChange={(e) => setVaccine(e.target.value)}
          placeholder="Vaccine Name"
        />

        {/* 📅 DATE */}
        <input
          type="date"
          className="input cursor-pointer"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />

        <button className="btn" onClick={addVaccination}>
          Add
        </button>
      </div>

      {/* RECORDS */}
      <div className="space-y-4">
        {records.map((rec) => {
          const overdue = isOverdue(rec.dueDate);

          return (
            <div
              key={rec.id}
              className="card flex justify-between items-center"
            >
              <div>
                <p className="font-semibold">
                  🐄 {rec.cowName || getCowName(rec.cowId)}
                </p>

                <p className="text-gray-400 text-sm">
                  💉 {rec.vaccine}
                </p>

                <p className="text-sm mt-1">
                  📅 {rec.dueDate}
                </p>
              </div>

              <div className="flex items-center gap-3">

                {/* STATUS */}
                <span
                  className={`px-3 py-1 rounded-full text-xs ${
                    overdue
                      ? "bg-red-500/20 text-red-400"
                      : "bg-green-500/20 text-green-400"
                  }`}
                >
                  {overdue ? "Overdue" : "Upcoming"}
                </span>

                {/* DELETE */}
                <button
                  onClick={() => deleteRecord(rec.id)}
                  className="text-red-400 hover:text-red-300"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}