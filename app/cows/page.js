"use client";

import { useState, useEffect } from "react";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function Cows() {
  const ADMIN_EMAIL = "24shahv@rbunagpur.in";

  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [age, setAge] = useState("");
  const [cows, setCows] = useState([]);
  const [user, setUser] = useState(null);

  // 🔍 SEARCH / FILTER / SORT
  const [search, setSearch] = useState("");
  const [filterBreed, setFilterBreed] = useState("");
  const [sortType, setSortType] = useState("");

  // ✏️ EDIT STATE
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editBreed, setEditBreed] = useState("");
  const [editAge, setEditAge] = useState("");

  // 🔐 AUTH
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, setUser);
    return () => unsub();
  }, []);

  // 📥 FETCH
  const fetchCows = async () => {
    const snapshot = await getDocs(collection(db, "cows"));
    setCows(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  useEffect(() => {
    fetchCows();
  }, []);

  // 🧾 AUDIT LOG
  const logAction = async (action, details) => {
    await addDoc(collection(db, "auditLogs"), {
      action,
      userEmail: user?.email || "unknown",
      details,
      timestamp: new Date().toISOString()
    });
  };

  // ➕ ADD
  const addCow = async () => {
    if (!user) return alert("Login required");
    if (!name) return;

    await addDoc(collection(db, "cows"), { name, breed, age });

    await logAction("ADD_COW", name);

    setName("");
    setBreed("");
    setAge("");
    fetchCows();
  };

  // ❌ DELETE
  const deleteCow = async (id, cowName) => {
    if (user?.email !== ADMIN_EMAIL)
      return alert("Only admin");

    await deleteDoc(doc(db, "cows", id));

    await logAction("DELETE_COW", cowName);

    fetchCows();
  };

  // ✏️ START EDIT
  const startEdit = (cow) => {
    setEditingId(cow.id);
    setEditName(cow.name);
    setEditBreed(cow.breed);
    setEditAge(cow.age);
  };

  // 💾 UPDATE
  const updateCow = async () => {
    if (user?.email !== ADMIN_EMAIL)
      return alert("Only admin");

    await updateDoc(doc(db, "cows", editingId), {
      name: editName,
      breed: editBreed,
      age: editAge
    });

    await logAction("UPDATE_COW", editName);

    setEditingId(null);
    fetchCows();
  };

  // 🔥 FILTER + SEARCH + SORT
  let filteredCows = [...cows];

  if (search) {
    filteredCows = filteredCows.filter(cow =>
      cow.name?.toLowerCase().includes(search.toLowerCase())
    );
  }

  if (filterBreed) {
    filteredCows = filteredCows.filter(cow =>
      cow.breed === filterBreed
    );
  }

  if (sortType === "name-asc") {
    filteredCows.sort((a, b) => a.name.localeCompare(b.name));
  }

  if (sortType === "name-desc") {
    filteredCows.sort((a, b) => b.name.localeCompare(a.name));
  }

  if (sortType === "age") {
    filteredCows.sort((a, b) => Number(a.age) - Number(b.age));
  }

  const breeds = [...new Set(cows.map(c => c.breed).filter(Boolean))];

  return (
    <div className="page">

      <h1 className="title">🐄 Cow Registry</h1>

      {/* ADD FORM */}
      {user ? (
        <div className="card flex flex-wrap gap-3 mb-6">
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
          <input className="input" value={breed} onChange={(e) => setBreed(e.target.value)} placeholder="Breed" />
          <input className="input" value={age} onChange={(e) => setAge(e.target.value)} placeholder="Age" />
          <button className="btn" onClick={addCow}>Add</button>
        </div>
      ) : (
        <p className="text-yellow-400 mb-4">🔒 Login to add cows</p>
      )}

      {/* SEARCH + FILTER */}
      <div className="card flex flex-wrap gap-3 mb-6">
        <input
          className="input"
          placeholder="Search cow..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="input"
          value={filterBreed}
          onChange={(e) => setFilterBreed(e.target.value)}
        >
          <option value="">All Breeds</option>
          {breeds.map((b, i) => (
            <option key={i} value={b}>{b}</option>
          ))}
        </select>

        <select
          className="input"
          value={sortType}
          onChange={(e) => setSortType(e.target.value)}
        >
          <option value="">Sort</option>
          <option value="name-asc">Name A-Z</option>
          <option value="name-desc">Name Z-A</option>
          <option value="age">Age</option>
        </select>
      </div>

      {/* LIST */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">

        {filteredCows.map((cow) => (
          <div key={cow.id} className="card">

            {editingId === cow.id ? (
              <>
                <input className="input mb-2" value={editName} onChange={(e) => setEditName(e.target.value)} />
                <input className="input mb-2" value={editBreed} onChange={(e) => setEditBreed(e.target.value)} />
                <input className="input mb-2" value={editAge} onChange={(e) => setEditAge(e.target.value)} />

                <div className="flex gap-2 mt-2">
                  <button className="btn" onClick={updateCow}>Save</button>
                  <button className="btn bg-gray-500" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold">{cow.name}</h2>
                <p className="text-gray-400">{cow.breed}</p>
                <p className="text-sm text-gray-500">Age: {cow.age}</p>

                {user?.email === ADMIN_EMAIL && (
                  <div className="flex gap-2 mt-3">
                    <button className="btn bg-blue-500" onClick={() => startEdit(cow)}>Edit</button>
                    <button className="btn bg-red-500" onClick={() => deleteCow(cow.id, cow.name)}>Delete</button>
                  </div>
                )}
              </>
            )}

          </div>
        ))}

      </div>
    </div>
  );
}