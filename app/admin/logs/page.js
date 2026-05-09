"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs } from "firebase/firestore";

export default function LogsPage() {
  const [logs, setLogs] = useState([]);

  const fetchLogs = async () => {
    const snapshot = await getDocs(collection(db, "auditLogs"));

    const data = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // sort newest first
    data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    setLogs(data);
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const getColor = (action) => {
    if (action.includes("DELETE")) return "bg-red-500/20 text-red-400";
    if (action.includes("ADD")) return "bg-green-500/20 text-green-400";
    if (action.includes("UPDATE")) return "bg-blue-500/20 text-blue-400";
    if (action.includes("ADMIN")) return "bg-yellow-500/20 text-yellow-400";
    return "bg-gray-500/20";
  };

  return (
    <div className="page">
      <h1 className="title">📜 Audit Logs</h1>

      <div className="card space-y-4">

        {logs.length === 0 && (
          <p className="text-gray-400">No activity yet</p>
        )}

        {logs.map((log) => (
          <div key={log.id} className="flex gap-4 items-start">

            {/* TIMELINE DOT */}
            <div className="w-3 h-3 mt-2 rounded-full bg-white/50"></div>

            {/* CONTENT */}
            <div className="flex-1 border-l border-white/10 pl-4 pb-4">

              {/* ACTION BADGE */}
              <span className={`px-2 py-1 text-xs rounded ${getColor(log.action)}`}>
                {log.action}
              </span>

              {/* DETAILS */}
              <p className="mt-1 text-sm">
                <span className="font-semibold">{log.userEmail}</span> → {log.details}
              </p>

              {/* TIME */}
              <p className="text-xs text-gray-400 mt-1">
                {new Date(log.timestamp).toLocaleString()}
              </p>

            </div>
          </div>
        ))}

      </div>
    </div>
  );
}