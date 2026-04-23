import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Bell, Building2, CalendarDays, IndianRupee, Leaf, LogOut, Phone, Receipt, Search, ShieldCheck, Wrench } from "lucide-react";
import { isAdminAuthed, loadSocietyData, saveSocietyData, setAdminSession } from "./lib/societyStore";

const navItems = [
  { to: "/", label: "Dashboard" },
  { to: "/meetings", label: "Meetings" },
  { to: "/flats", label: "Flats Directory" },
  { to: "/finance", label: "Maintenance & Finance" },
  { to: "/requests", label: "Requests" },
];

const residencyOptions = ["Owner Resident", "Rented", "Occasional Visitor", "Empty", "Partial Tenant"];

const residencyThemeMap = {
  "Owner Resident": "bg-emerald-50/60",
  Rented: "bg-amber-50/60",
  "Occasional Visitor": "bg-sky-50/60",
  Empty: "bg-slate-100",
  "Partial Tenant": "bg-indigo-50/60",
};

const parseYmdDate = (ymd) => {
  if (!ymd || !ymd.includes("-")) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

const DEFAULT_PERIOD_START = new Date(2021, 8, 1); // 01-Sep-2021
const getPeriodStart = (from) => parseYmdDate(from) || DEFAULT_PERIOD_START;
const getPeriodEnd = (to) => parseYmdDate(to) || new Date();

const getCurrentResidencyType = (flat) => {
  const history = flat?.residencyHistory || [];
  if (!history.length) return flat?.residencyTag || "Owner Resident";

  const today = new Date();
  const activePeriods = history.filter((item) => {
    const from = getPeriodStart(item.from);
    const to = getPeriodEnd(item.to);
    return from <= today && to >= today;
  });

  if (activePeriods.length) {
    const sorted = [...activePeriods].sort((a, b) => {
      const aFrom = getPeriodStart(a.from);
      const bFrom = getPeriodStart(b.from);
      return bFrom - aFrom;
    });
    return sorted[0].type || "Owner Resident";
  }

  const latest = [...history].sort((a, b) => {
    const aFrom = getPeriodStart(a.from);
    const bFrom = getPeriodStart(b.from);
    return bFrom - aFrom;
  })[0];
  return latest?.type || flat?.residencyTag || "Owner Resident";
};

const sortByFromDateDesc = (items = []) =>
  [...items].sort((a, b) => {
    const af = getPeriodStart(a.from);
    const bf = getPeriodStart(b.from);
    return bf - af;
  });

const getEffectiveOwnershipHistory = (flat) => {
  const history = flat?.ownershipHistory || [];
  if (history.length <= 1) return history;
  const hasDatedEntries = history.some((item) => item.from || item.to);
  if (!hasDatedEntries) return history;
  return history.filter(
    (item) =>
      !(
        !item.from &&
        !item.to &&
        (item.notes || "").toLowerCase().includes("initial owner profile")
      )
  );
};

const getOwnershipAtDate = (flat, date = new Date()) => {
  const history = getEffectiveOwnershipHistory(flat);
  if (!history.length) {
    return {
      owners: flat?.residentName ? [flat.residentName] : [],
      contacts: flat?.contactInfo ? [flat.contactInfo] : [],
    };
  }
  const active = history
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      const from = getPeriodStart(item.from);
      const to = getPeriodEnd(item.to);
      return from <= date && to >= date;
    })
    .sort((a, b) => {
      const af = getPeriodStart(a.item.from);
      const bf = getPeriodStart(b.item.from);
      if (bf - af !== 0) return bf - af;
      // Tie-breaker: prefer most recently added entry.
      return b.index - a.index;
    });

  if (active.length) {
    const latestActive = active[0].item;
    return {
      owners: [...new Set(latestActive.owners || [])],
      contacts: [...new Set(latestActive.contacts || [])],
    };
  }

  const latest = history
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const af = getPeriodStart(a.item.from);
      const bf = getPeriodStart(b.item.from);
      if (bf - af !== 0) return bf - af;
      return b.index - a.index;
    })[0]?.item;

  return {
    owners: [...new Set(latest?.owners || [])],
    contacts: [...new Set(latest?.contacts || [])],
  };
};

const getOwnershipDisplayAtDate = (flat, date = new Date()) => {
  const history = getEffectiveOwnershipHistory(flat);
  if (!history.length) {
    const fallback = flat?.residentName ? [flat.residentName] : [];
    return fallback.map((name, index) => ({ name, rank: index + 1 }));
  }

  // Build stable owner rank across full timeline by first appearance.
  const timelineAsc = [...history]
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const af = getPeriodStart(a.item.from);
      const bf = getPeriodStart(b.item.from);
      if (af - bf !== 0) return af - bf;
      return a.index - b.index;
    });
  const ownerRankMap = new Map();
  let rankCounter = 1;
  timelineAsc.forEach(({ item }) => {
    (item.owners || []).forEach((owner) => {
      if (owner && !ownerRankMap.has(owner)) {
        ownerRankMap.set(owner, rankCounter);
        rankCounter += 1;
      }
    });
  });

  const active = history
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      const from = getPeriodStart(item.from);
      const to = getPeriodEnd(item.to);
      return from <= date && to >= date;
    })
    .sort((a, b) => {
      const af = getPeriodStart(a.item.from);
      const bf = getPeriodStart(b.item.from);
      if (bf - af !== 0) return bf - af;
      return b.index - a.index;
    });

  const selected = active.length
    ? active[0].item
    : history
        .map((item, index) => ({ item, index }))
        .sort((a, b) => {
          const af = getPeriodStart(a.item.from);
          const bf = getPeriodStart(b.item.from);
          if (bf - af !== 0) return bf - af;
          return b.index - a.index;
        })[0]?.item;

  const owners = selected?.owners || [];
  const seen = new Set();
  return owners
    .map((name, index) => ({ name, rank: ownerRankMap.get(name) || index + 1 }))
    .filter((entry) => {
      if (!entry.name || seen.has(entry.name)) return false;
      seen.add(entry.name);
      return true;
    });
};

function App() {
  const location = useLocation();
  const [data, setData] = useState(() => loadSocietyData());
  const [adminAuthed, setAdminAuthed] = useState(() => isAdminAuthed());
  const effectiveAdminAuthed = adminAuthed;
  const isFinanceRoute = location.pathname === "/finance";

  useEffect(() => {
    saveSocietyData(data);
  }, [data]);

  useEffect(() => {
    setAdminAuthed(isAdminAuthed());
  }, []);

  const context = useMemo(() => ({ data, setData, adminAuthed: effectiveAdminAuthed, setAdminAuthed }), [data, effectiveAdminAuthed]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="sticky top-0 z-20 border-b border-emerald-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold text-emerald-800">Nirmans Vrundavan Garden B-1/2</h1>
            <p className="text-xs text-slate-500">Society Management Portal</p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            {navItems.map((item) => (
              <Link key={item.to} className="rounded-md px-3 py-1.5 hover:bg-emerald-50 hover:text-emerald-700" to={item.to}>
                {item.label}
              </Link>
            ))}
            <Link className="rounded-md bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700" to={effectiveAdminAuthed ? "/admin/panel" : "/admin"}>
              {effectiveAdminAuthed ? "Admin Mode" : "Admin Login"}
            </Link>
          </div>
        </div>
      </header>
      <main className={`mx-auto px-4 py-5 ${isFinanceRoute ? "max-w-[98vw]" : "max-w-6xl"}`}>
        <Routes>
          <Route path="/" element={<DashboardPage data={data} />} />
          <Route path="/meetings" element={<MeetingsPage data={data} />} />
          <Route path="/flats" element={<FlatsPage data={data} setData={setData} adminAuthed={effectiveAdminAuthed} />} />
          <Route path="/finance" element={<FinancePage data={data} />} />
          <Route path="/requests" element={<RequestsPage ctx={context} />} />
          <Route path="/admin" element={<AdminLoginPage setAdminAuthed={setAdminAuthed} />} />
          <Route path="/admin/panel" element={<Protected adminAuthed={effectiveAdminAuthed}><AdminPanel ctx={context} /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Protected({ adminAuthed, children }) {
  return adminAuthed ? children : <Navigate to="/admin" replace />;
}

function DashboardPage({ data }) {
  return (
    <section className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Card icon={<IndianRupee className="h-5 w-5 text-emerald-700" />} title="Total Funds" value={`Rs. ${data.funds.toLocaleString()}`} />
        <Card icon={<Receipt className="h-5 w-5 text-emerald-700" />} title="Recent Spend" value={`Rs. ${data.recentSpend.toLocaleString()}`} />
        <Card icon={<CalendarDays className="h-5 w-5 text-emerald-700" />} title="Next Meeting Date" value={data.nextMeetingDate} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold"><Bell className="h-4 w-4 text-emerald-700" />Latest Activities</h3>
          <ul className="space-y-2 text-sm">
            {data.activities.map((item) => (
              <li key={item.id} className="rounded-md border border-slate-200 p-2">
                <p className="font-medium text-slate-700">{item.text}</p>
                <span className="text-xs text-slate-500">{item.date}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl bg-white p-4 shadow-sm">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold"><Leaf className="h-4 w-4 text-emerald-700" />Society at a Glance</h3>
          <p className="text-sm text-slate-600">28 flats with shared eco-garden spaces, digital maintenance receipts, and transparent monthly finance visibility for all residents.</p>
        </section>
      </div>
    </section>
  );
}

function MeetingsPage({ data }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-emerald-800">Meeting Notes & Expense Reports</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Meeting Notes</h3>
          {data.meetings.map((m) => (
            <article key={m.id} className="mb-2 rounded-md border border-slate-200 p-3 text-sm">
              <h4 className="font-medium">{m.title}</h4>
              <p className="text-xs text-slate-500">{m.date}</p>
              <p className="mt-1 text-slate-600">{m.notes}</p>
            </article>
          ))}
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Expense Reports</h3>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500"><th className="py-2">Item</th><th>Date</th><th>Amount</th></tr></thead>
            <tbody>
              {data.expenses.map((e) => (
                <tr key={e.id} className="border-t"><td className="py-2">{e.title}</td><td>{e.date}</td><td>Rs. {e.amount}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function FlatsPage({ data, setData, adminAuthed }) {
  const [filter, setFilter] = useState("All");
  const [editingFlat, setEditingFlat] = useState(null);
  const [editingResidencyEntryId, setEditingResidencyEntryId] = useState(null);
  const [editingOwnershipEntryId, setEditingOwnershipEntryId] = useState(null);
  const [entryEditForm, setEntryEditForm] = useState({
    residencyTag: "Owner Resident",
    residencyFrom: "",
    residencyTo: "",
    residencyNotes: "",
    ownersText: "",
    contactsText: "",
    ownershipFrom: "",
    ownershipTo: "",
    ownershipNotes: "",
  });
  const [editForm, setEditForm] = useState({
    residencyTag: "Owner Resident",
    residencyFrom: "",
    residencyTo: "",
    residencyNotes: "",
    ownersText: "",
    contactsText: "",
    ownershipFrom: "",
    ownershipTo: "",
    ownershipNotes: "",
  });

  const startEdit = (flat) => {
    setEditingFlat(flat.flatNumber);
    setEditForm({
      residencyTag: flat.residencyTag || "Owner Resident",
      residencyFrom: flat.residencyFrom || "",
      residencyTo: flat.residencyTo || "",
      residencyNotes: flat.residencyNotes || "",
      ownersText: "",
      contactsText: "",
      ownershipFrom: "",
      ownershipTo: "",
      ownershipNotes: "",
    });
  };

  const closeEditModal = () => {
    setEditingFlat(null);
    setEditingResidencyEntryId(null);
    setEditingOwnershipEntryId(null);
  };

  const addFlatResidencyPeriod = (flatNumber) => {
    if (!editForm.residencyTag) return;
    setData((prev) => ({
      ...prev,
      flats: prev.flats.map((flat) =>
        flat.flatNumber === flatNumber
          ? {
              ...flat,
              residencyTag: editForm.residencyTag,
              residencyFrom: editForm.residencyFrom,
              residencyTo: editForm.residencyTo,
              residencyNotes: editForm.residencyNotes,
              residencyHistory: [
                ...(flat.residencyHistory || []),
                {
                  id: crypto.randomUUID(),
                  type: editForm.residencyTag,
                  from: editForm.residencyFrom,
                  to: editForm.residencyTo,
                  notes: editForm.residencyNotes,
                },
              ],
              occupancyStatus: editForm.residencyTag === "Rented" || editForm.residencyTag === "Partial Tenant" ? "Rented" : "Owner-Occupied",
            }
          : flat
      ),
    }));
    setEditingFlat(null);
  };

  const addFlatOwnershipPeriod = (flatNumber) => {
    const owners = editForm.ownersText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const contacts = editForm.contactsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!owners.length) return;
    setData((prev) => ({
      ...prev,
      flats: prev.flats.map((flat) => {
        if (flat.flatNumber !== flatNumber) return flat;
        const updatedOwnershipHistory = [
          ...(flat.ownershipHistory || []),
          {
            id: crypto.randomUUID(),
            owners,
            contacts,
            from: editForm.ownershipFrom,
            to: editForm.ownershipTo,
            notes: editForm.ownershipNotes,
          },
        ];
        return {
          ...flat,
          ownershipHistory: updatedOwnershipHistory,
          residentName: owners.join(", "),
          contactInfo: contacts.join(", "),
        };
      }),
    }));
    setEditForm((prev) => ({
      ...prev,
      ownersText: "",
      contactsText: "",
      ownershipFrom: "",
      ownershipTo: "",
      ownershipNotes: "",
    }));
  };

  const deleteFlatOwnershipPeriod = (flatNumber, ownershipId) => {
    const shouldDelete = window.confirm("Delete this ownership period?");
    if (!shouldDelete) return;
    setData((prev) => ({
      ...prev,
      flats: prev.flats.map((flat) => {
        if (flat.flatNumber !== flatNumber) return flat;
        const updatedOwnershipHistory = (flat.ownershipHistory || []).filter((entry) => entry.id !== ownershipId);
        const latest = updatedOwnershipHistory[updatedOwnershipHistory.length - 1];
        return {
          ...flat,
          ownershipHistory: updatedOwnershipHistory,
          residentName: (latest?.owners || []).join(", "),
          contactInfo: (latest?.contacts || []).join(", "),
        };
      }),
    }));
  };

  const deleteOwnerNameFromCurrentList = (flatNumber, ownerName) => {
    const shouldDelete = window.confirm(`Remove "${ownerName}" from current resident list?`);
    if (!shouldDelete) return;
    setData((prev) => ({
      ...prev,
      flats: prev.flats.map((flat) => {
        if (flat.flatNumber !== flatNumber) return flat;
        const current = getOwnershipAtDate(flat);
        const history = flat.ownershipHistory || [];
        const activeEntry = history.find((item) => {
          const from = getPeriodStart(item.from);
          const to = getPeriodEnd(item.to);
          const now = new Date();
          return from <= now && to >= now && (item.owners || []).includes(ownerName);
        }) || sortByFromDateDesc(history).find((item) => (item.owners || []).includes(ownerName));

        if (!activeEntry) return flat;

        const updatedOwners = (activeEntry.owners || []).filter((name) => name !== ownerName);
        const updatedHistory = history.map((item) =>
          item.id === activeEntry.id
            ? {
                ...item,
                owners: updatedOwners,
              }
            : item
        );

        return {
          ...flat,
          ownershipHistory: updatedHistory,
          residentName: updatedOwners.length ? updatedOwners.join(", ") : (current.owners || []).join(", "),
        };
      }),
    }));
  };

  const deleteFlatResidencyPeriod = (flatNumber, periodId) => {
    const shouldDelete = window.confirm("Delete this residency period?");
    if (!shouldDelete) return;
    setData((prev) => ({
      ...prev,
      flats: prev.flats.map((flat) => {
        if (flat.flatNumber !== flatNumber) return flat;
        const updatedHistory = (flat.residencyHistory || []).filter((entry) => entry.id !== periodId);
        const latest = updatedHistory[updatedHistory.length - 1];
        const nextTag = latest?.type || "Owner Resident";
        return {
          ...flat,
          residencyHistory: updatedHistory,
          residencyTag: nextTag,
          residencyFrom: latest?.from || "",
          residencyTo: latest?.to || "",
          residencyNotes: latest?.notes || "",
          occupancyStatus: nextTag === "Rented" || nextTag === "Partial Tenant" ? "Rented" : "Owner-Occupied",
        };
      }),
    }));
  };

  const startEditResidencyEntry = (entry) => {
    setEditingResidencyEntryId(entry.id);
    setEntryEditForm((prev) => ({
      ...prev,
      residencyTag: entry.type || "Owner Resident",
      residencyFrom: entry.from || "",
      residencyTo: entry.to || "",
      residencyNotes: entry.notes || "",
    }));
  };

  const saveEditResidencyEntry = (flatNumber) => {
    setData((prev) => ({
      ...prev,
      flats: prev.flats.map((flat) => {
        if (flat.flatNumber !== flatNumber) return flat;
        const updatedHistory = (flat.residencyHistory || []).map((entry) =>
          entry.id === editingResidencyEntryId
            ? {
                ...entry,
                type: entryEditForm.residencyTag,
                from: entryEditForm.residencyFrom,
                to: entryEditForm.residencyTo,
                notes: entryEditForm.residencyNotes,
              }
            : entry
        );
        const latest = sortByFromDateDesc(updatedHistory)[0];
        const nextTag = latest?.type || "Owner Resident";
        return {
          ...flat,
          residencyHistory: updatedHistory,
          residencyTag: nextTag,
          residencyFrom: latest?.from || "",
          residencyTo: latest?.to || "",
          residencyNotes: latest?.notes || "",
          occupancyStatus: nextTag === "Rented" || nextTag === "Partial Tenant" ? "Rented" : "Owner-Occupied",
        };
      }),
    }));
    setEditingResidencyEntryId(null);
  };

  const startEditOwnershipEntry = (entry) => {
    setEditingOwnershipEntryId(entry.id);
    setEntryEditForm((prev) => ({
      ...prev,
      ownersText: (entry.owners || []).join("\n"),
      contactsText: (entry.contacts || []).join("\n"),
      ownershipFrom: entry.from || "",
      ownershipTo: entry.to || "",
      ownershipNotes: entry.notes || "",
    }));
  };

  const saveEditOwnershipEntry = (flatNumber) => {
    const owners = entryEditForm.ownersText.split("\n").map((s) => s.trim()).filter(Boolean);
    const contacts = entryEditForm.contactsText.split("\n").map((s) => s.trim()).filter(Boolean);
    setData((prev) => ({
      ...prev,
      flats: prev.flats.map((flat) => {
        if (flat.flatNumber !== flatNumber) return flat;
        const updatedHistory = (flat.ownershipHistory || []).map((entry) =>
          entry.id === editingOwnershipEntryId
            ? {
                ...entry,
                owners,
                contacts,
                from: entryEditForm.ownershipFrom,
                to: entryEditForm.ownershipTo,
                notes: entryEditForm.ownershipNotes,
              }
            : entry
        );
        const current = getOwnershipAtDate({ ...flat, ownershipHistory: updatedHistory });
        return {
          ...flat,
          ownershipHistory: updatedHistory,
          residentName: (current.owners || []).join(", "),
          contactInfo: (current.contacts || []).join(", "),
        };
      }),
    }));
    setEditingOwnershipEntryId(null);
  };

  const getHoverSummary = (flat) => {
    const ownership = sortByFromDateDesc(getEffectiveOwnershipHistory(flat))
      .map((item) => `${(item.owners || []).join(", ")} (${item.from || "01-Sep-2021"} to ${item.to || "Present"})`)
      .join(" | ");
    const residency = sortByFromDateDesc(flat.residencyHistory || [])
      .map((item) => `${item.type} (${item.from || "01-Sep-2021"} to ${item.to || "Present"})`)
      .join(" | ");
    return `Ownership: ${ownership || "NA"}\nResidency: ${residency || "NA"}`;
  };

  const flats = data.flats
    .filter((f) => filter === "All" || f.occupancyStatus === filter)
    .sort((a, b) => Number(a.flatNumber) - Number(b.flatNumber));
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-emerald-800">Flats Directory</h2>
        <div className="flex items-center gap-2">
          <select className="rounded-md border px-2 py-1" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option><option>Owner-Occupied</option><option>Rented</option>
          </select>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {flats.map((flat) => (
          <article key={flat.id} className="rounded-xl bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-start justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Flat Number</p>
                <p className="font-semibold text-emerald-800">{flat.flatNumber}</p>
              </div>
              {adminAuthed ? (
                <button
                  type="button"
                  onClick={() => startEdit(flat)}
                  className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                >
                  Edit
                </button>
              ) : null}
            </div>
            <p className="mt-2 text-xs uppercase tracking-wide text-slate-500">Resident Name (Current by Date)</p>
            <div className="space-y-1 text-sm text-slate-700">
              {getOwnershipDisplayAtDate(flat).map((owner) => (
                <p key={`${flat.flatNumber}-owner-${owner.rank}-${owner.name}`}>
                  <span className="font-semibold">{owner.rank}.</span> {owner.name}
                </p>
              ))}
            </div>
            <p className="mt-2 flex items-center gap-2 text-xs uppercase tracking-wide text-slate-500">
              <Phone className="h-3.5 w-3.5" />
              Contact Number
            </p>
            <div className="space-y-1 text-sm font-medium text-slate-700">
              {(getOwnershipAtDate(flat).contacts || []).map((contact, idx) => (
                <p key={`${flat.flatNumber}-contact-${idx}`}>{contact}</p>
              ))}
            </div>
            <div className="mt-3 border-t border-slate-100 pt-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Residency Type</p>
              <p className="text-sm font-semibold text-slate-700">{getCurrentResidencyType(flat)}</p>
              {!adminAuthed ? (
                <p className="mt-2 cursor-help text-xs text-slate-500 underline decoration-dotted" title={getHoverSummary(flat)}>
                  Hover to view full timeline details
                </p>
              ) : null}
            </div>
            {!adminAuthed ? (
              <div className="mt-3">
                <Link
                  to="/admin"
                  className="inline-flex rounded-md border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Login as Admin to Edit
                </Link>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      {adminAuthed && editingFlat ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-emerald-800">Edit Flat {editingFlat}</h3>
              <button type="button" onClick={closeEditModal} className="rounded border px-2 py-1 text-sm hover:bg-slate-50">Close</button>
            </div>
            <div className="space-y-3 rounded-lg border border-emerald-100 bg-emerald-50/40 p-3">
              <p className="text-sm font-semibold text-slate-700">Residency</p>
              <select
                className="w-full rounded-md border px-2 py-1 text-sm"
                value={editForm.residencyTag}
                onChange={(e) => setEditForm((prev) => ({ ...prev, residencyTag: e.target.value }))}
              >
                {residencyOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" className="rounded-md border px-2 py-1 text-sm" value={editForm.residencyFrom} onChange={(e) => setEditForm((prev) => ({ ...prev, residencyFrom: e.target.value }))} />
                <input type="date" className="rounded-md border px-2 py-1 text-sm" value={editForm.residencyTo} onChange={(e) => setEditForm((prev) => ({ ...prev, residencyTo: e.target.value }))} />
              </div>
              <input className="w-full rounded-md border px-2 py-1 text-sm" placeholder="Notes (optional)" value={editForm.residencyNotes} onChange={(e) => setEditForm((prev) => ({ ...prev, residencyNotes: e.target.value }))} />
              <button type="button" onClick={() => addFlatResidencyPeriod(editingFlat)} className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700">Add Residency Period</button>
              <div className="space-y-1 rounded-md bg-white p-2">
                <p className="text-[11px] font-semibold text-slate-600">Residency Timeline</p>
                {sortByFromDateDesc((data.flats.find((f) => f.flatNumber === editingFlat)?.residencyHistory) || []).map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-2 rounded border border-slate-200 px-2 py-1 text-[11px]">
                    <div className="flex-1">
                      {editingResidencyEntryId === item.id ? (
                        <div className="space-y-1">
                          <select className="w-full rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.residencyTag} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, residencyTag: e.target.value }))}>
                            {residencyOptions.map((option) => <option key={option}>{option}</option>)}
                          </select>
                          <div className="grid grid-cols-2 gap-1">
                            <input type="date" className="rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.residencyFrom} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, residencyFrom: e.target.value }))} />
                            <input type="date" className="rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.residencyTo} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, residencyTo: e.target.value }))} />
                          </div>
                          <input className="w-full rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.residencyNotes} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, residencyNotes: e.target.value }))} />
                          <div className="flex gap-1">
                            <button type="button" onClick={() => saveEditResidencyEntry(editingFlat)} className="rounded border border-emerald-200 px-1.5 py-0.5 text-[10px] text-emerald-700">Save</button>
                            <button type="button" onClick={() => setEditingResidencyEntryId(null)} className="rounded border px-1.5 py-0.5 text-[10px]">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <p>{item.type} ({item.from || "01-Sep-2021"} to {item.to || "Present"}){item.notes ? ` - ${item.notes}` : ""}</p>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => startEditResidencyEntry(item)} className="rounded border border-slate-300 px-1.5 py-0.5 text-[10px]">Edit</button>
                      <button type="button" onClick={() => deleteFlatResidencyPeriod(editingFlat, item.id)} className="rounded border border-rose-200 px-1.5 py-0.5 text-[10px] font-medium text-rose-600 hover:bg-rose-50">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 space-y-3 rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-slate-700">Ownership</p>
              <textarea rows={3} className="w-full rounded-md border px-2 py-1 text-sm" placeholder={"Owner names (one per line)\nFirst Owner\nSecond Owner\nThird Owner"} value={editForm.ownersText} onChange={(e) => setEditForm((prev) => ({ ...prev, ownersText: e.target.value }))} />
              <textarea rows={2} className="w-full rounded-md border px-2 py-1 text-sm" placeholder={"Contact numbers (one per line)\n98xxxxxxxx\n99xxxxxxxx"} value={editForm.contactsText} onChange={(e) => setEditForm((prev) => ({ ...prev, contactsText: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <input type="date" className="rounded-md border px-2 py-1 text-sm" value={editForm.ownershipFrom} onChange={(e) => setEditForm((prev) => ({ ...prev, ownershipFrom: e.target.value }))} />
                <input type="date" className="rounded-md border px-2 py-1 text-sm" value={editForm.ownershipTo} onChange={(e) => setEditForm((prev) => ({ ...prev, ownershipTo: e.target.value }))} />
              </div>
              <input className="w-full rounded-md border px-2 py-1 text-sm" placeholder="Ownership change notes" value={editForm.ownershipNotes} onChange={(e) => setEditForm((prev) => ({ ...prev, ownershipNotes: e.target.value }))} />
              <button type="button" onClick={() => addFlatOwnershipPeriod(editingFlat)} className="rounded-md bg-slate-700 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800">Add Ownership Period</button>
              <div className="space-y-1 rounded-md bg-slate-50 p-2">
                <p className="text-[11px] font-semibold text-slate-600">Ownership Timeline</p>
                {sortByFromDateDesc(getEffectiveOwnershipHistory(data.flats.find((f) => f.flatNumber === editingFlat))).map((item) => (
                  <div key={item.id} className="rounded border border-slate-200 bg-white p-2 text-[11px]">
                    {editingOwnershipEntryId === item.id ? (
                      <div className="space-y-1">
                        <textarea rows={2} className="w-full rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.ownersText} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, ownersText: e.target.value }))} />
                        <textarea rows={2} className="w-full rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.contactsText} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, contactsText: e.target.value }))} />
                        <div className="grid grid-cols-2 gap-1">
                          <input type="date" className="rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.ownershipFrom} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, ownershipFrom: e.target.value }))} />
                          <input type="date" className="rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.ownershipTo} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, ownershipTo: e.target.value }))} />
                        </div>
                        <input className="w-full rounded border px-1 py-0.5 text-[11px]" value={entryEditForm.ownershipNotes} onChange={(e) => setEntryEditForm((prev) => ({ ...prev, ownershipNotes: e.target.value }))} />
                        <div className="flex gap-1">
                          <button type="button" onClick={() => saveEditOwnershipEntry(editingFlat)} className="rounded border border-emerald-200 px-1.5 py-0.5 text-[10px] text-emerald-700">Save</button>
                          <button type="button" onClick={() => setEditingOwnershipEntryId(null)} className="rounded border px-1.5 py-0.5 text-[10px]">Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <p>{(item.owners || []).join(", ")} ({item.from || "01-Sep-2021"} to {item.to || "Present"}){item.notes ? ` - ${item.notes}` : ""}</p>
                          <div className="flex gap-1">
                            <button type="button" onClick={() => startEditOwnershipEntry(item)} className="rounded border border-slate-300 px-1.5 py-0.5 text-[10px]">Edit</button>
                            <button type="button" onClick={() => deleteFlatOwnershipPeriod(editingFlat, item.id)} className="rounded border border-rose-200 px-1.5 py-0.5 text-[10px] font-medium text-rose-600 hover:bg-rose-50">Delete</button>
                          </div>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {(item.contacts || []).map((contact) => (
                            <span key={`${item.id}-${contact}`} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">{contact}</span>
                          ))}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {(item.owners || []).map((owner) => (
                            <button key={`${item.id}-${owner}`} type="button" onClick={() => deleteOwnerNameFromCurrentList(editingFlat, owner)} className="rounded border border-rose-200 px-1.5 py-0.5 text-[10px] text-rose-600 hover:bg-rose-50">Remove {owner}</button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function FinancePage({ data }) {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("flatAsc");
  const [viewMode, setViewMode] = useState("normalized");
  const [tableLayout, setTableLayout] = useState("detailed");
  const rows = data.bills.filter((b) => !query || b.flatNumber.toLowerCase().includes(query.toLowerCase()));
  const flatMetaMap = Object.fromEntries((data.flats || []).map((flat) => [flat.flatNumber, flat]));

  const fyStart = new Date(2023, 3, 1);
  const fyEnd = new Date(2024, 2, 31);
  const getResidencyForSheet = (flatMeta) => {
    const history = flatMeta?.residencyHistory || [];
    if (!history.length) return getCurrentResidencyType(flatMeta);
    const overlapping = history.filter((h) => {
      const from = getPeriodStart(h.from);
      const to = getPeriodEnd(h.to);
      return from <= fyEnd && to >= fyStart;
    });
    if (!overlapping.length) return getCurrentResidencyType(flatMeta);
    const unique = [...new Set(overlapping.map((h) => h.type || "Owner Resident"))];
    if (unique.length > 1) return "Partial Tenant";
    return unique[0];
  };

  const getResidencyTypeAtDate = (flatMeta, date) => {
    const history = flatMeta?.residencyHistory || [];
    if (!history.length) return getCurrentResidencyType(flatMeta);
    const matches = history.filter((item) => {
      const from = getPeriodStart(item.from);
      const to = getPeriodEnd(item.to);
      return from <= date && to >= date;
    });
    if (!matches.length) return getCurrentResidencyType(flatMeta);
    const sorted = [...matches].sort((a, b) => {
      const af = getPeriodStart(a.from);
      const bf = getPeriodStart(b.from);
      return bf - af;
    });
    return sorted[0].type || "Owner Resident";
  };

  const parseEntryParts = (amountText, dateText) => {
    const amountParts = String(amountText || "")
      .split("/")
      .map((part) => part.replace(/,/g, "").trim())
      .filter(Boolean);
    const dateParts = String(dateText || "")
      .split(/\s+/)
      .map((part) => part.trim())
      .filter(Boolean);
    return amountParts.map((part, idx) => ({
      amount: Number(part) || 0,
      date: dateParts[idx] || dateParts[0] || "",
      raw: part,
    }));
  };

  const getOwnershipForSheet = (flatMeta, fallbackName, fallbackContact) => {
    const atFyEnd = getOwnershipAtDate(flatMeta, fyEnd);
    return {
      names: atFyEnd.owners?.length ? atFyEnd.owners.join(", ") : fallbackName,
      contacts: atFyEnd.contacts?.length ? atFyEnd.contacts.join(", ") : fallbackContact,
    };
  };

  const buildNormalizedMonths = (sheetRow, flatMeta) => {
    const paid = Array.from({ length: 12 }, () => 0);
    const other = Array.from({ length: 12 }, () => 0);
    const rawPartsByMonth = sheetRow.monthEntries.map((entry) => parseEntryParts(entry.amount, entry.date));
    const parseAmount = (val) => {
      const n = Number(String(val ?? "").replace(/,/g, "").trim());
      return Number.isFinite(n) ? n : 0;
    };

    rawPartsByMonth.forEach((parts, idx) => {
      parts.forEach((part) => {
        if (part.amount === 2400) {
          for (let k = 0; k < 3; k += 1) {
            if (idx + k < 12) paid[idx + k] += 800;
          }
          return;
        }
        if (part.amount === 2700) {
          for (let k = 0; k < 3; k += 1) {
            if (idx + k < 12) paid[idx + k] += 900;
          }
          return;
        }
        if (part.amount === 800 || part.amount === 900) {
          paid[idx] += part.amount;
          return;
        }
        if (part.amount === 0) return;
        other[idx] += part.amount;
      });
    });

    let rollingBalance = parseAmount(sheetRow.previousYearPending);
    const normalized = sheetRow.monthEntries.map((entry, idx) => {
      const monthDate = new Date(2023, 3 + idx, 1);
      const residencyAtMonth = getResidencyTypeAtDate(flatMeta, monthDate);
      const expected = residencyAtMonth === "Rented" || residencyAtMonth === "Partial Tenant" ? 900 : 800;
      const basePaid = paid[idx];
      const baseOther = other[idx];
      // If lump-sum/adjustment exists, first consume it toward monthly maintenance.
      const topUpFromAdjustment = Math.min(Math.max(expected - basePaid, 0), baseOther);
      const effectivePaid = basePaid + topUpFromAdjustment;
      const effectiveOther = baseOther - topUpFromAdjustment;
      const availableFunds = rollingBalance + effectivePaid + effectiveOther;
      const monthEndBalance = availableFunds - expected;
      return {
        month: entry.month,
        paid: effectivePaid,
        expected,
        other: effectiveOther,
        // Running balance after adjusting with previous month carry.
        balance: monthEndBalance,
        carryIn: rollingBalance,
        rawParts: rawPartsByMonth[idx],
      };
    });

    // Re-run once to mutate rolling carry in sequence.
    rollingBalance = parseAmount(sheetRow.previousYearPending);
    normalized.forEach((item) => {
      const availableFunds = rollingBalance + item.paid + item.other;
      item.carryIn = rollingBalance;
      item.balance = availableFunds - item.expected;
      rollingBalance = item.balance;
      item.carryOut = rollingBalance;
    });

    return normalized;
  };

  const sheetRows = (data.maintenanceSheetFY2324 || [])
    .filter(
      (row) =>
        !query ||
        row.flatNumber.toLowerCase().includes(query.toLowerCase()) ||
        row.residentName.toLowerCase().includes(query.toLowerCase()) ||
        row.contactInfo.includes(query)
    )
    .map((row) => {
      const flatMeta = flatMetaMap[row.flatNumber] || {};
      const residencyTag = getResidencyForSheet(flatMeta);
      const normalizedMonths = buildNormalizedMonths(row, flatMeta);
      const ownershipForSheet = getOwnershipForSheet(flatMeta, row.residentName, row.contactInfo);
      return {
        ...row,
        residencyTag,
        normalizedMonths,
        computedCurrentBalance: normalizedMonths[normalizedMonths.length - 1]?.carryOut ?? 0,
        displayResidentName: ownershipForSheet.names,
        displayContactInfo: ownershipForSheet.contacts,
      };
    })
    .sort((a, b) => {
      if (sortBy === "flatDesc") return Number(b.flatNumber) - Number(a.flatNumber);
      if (sortBy === "balanceHigh") return Number(b.totalBalance) - Number(a.totalBalance);
      if (sortBy === "balanceLow") return Number(a.totalBalance) - Number(b.totalBalance);
      if (sortBy === "residency") return a.residencyTag.localeCompare(b.residencyTag);
      return Number(a.flatNumber) - Number(b.flatNumber);
    });

  const months = ["Apr-23", "May-23", "Jun-23", "Jul-23", "Aug-23", "Sep-23", "Oct-23", "Nov-23", "Dec-23", "Jan-24", "Feb-24", "Mar-24"];

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-emerald-800">Maintenance & Finance</h2>
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium"><Search className="h-4 w-4 text-emerald-700" />Search Flat / Name / Contact</label>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. 101 or सुचिता or 9892..." className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none" />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium">Sort Maintenance Sheet</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              >
                <option value="flatAsc">Flat Number (Ascending)</option>
                <option value="flatDesc">Flat Number (Descending)</option>
                <option value="balanceHigh">Balance (High to Low)</option>
                <option value="balanceLow">Balance (Low to High)</option>
                <option value="residency">Residency Type</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">View Mode</label>
              <select
                value={viewMode}
                onChange={(e) => setViewMode(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              >
                <option value="normalized">Normalized Monthly</option>
                <option value="raw">Raw PDF Entries</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Table Layout</label>
              <select
                value={tableLayout}
                onChange={(e) => setTableLayout(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              >
                <option value="crunched">Crunched</option>
                <option value="detailed">Detailed</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold">Maintenance Sheet (FY 2023-24)</h3>
            <p className="text-xs text-slate-500">
              Positive balance = extra with society, negative = pending with society.
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
              <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-700">Owner Resident</span>
              <span className="rounded-full bg-amber-100 px-2 py-1 text-amber-700">Rented</span>
              <span className="rounded-full bg-sky-100 px-2 py-1 text-sky-700">Occasional Visitor</span>
              <span className="rounded-full bg-slate-200 px-2 py-1 text-slate-700">Empty</span>
              <span className="rounded-full bg-indigo-100 px-2 py-1 text-indigo-700">Partial Tenant</span>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            {sheetRows.length} flats
          </span>
        </div>
        <p className="mb-3 text-xs text-slate-500 md:hidden">
          Total Balance: positive means extra amount with society, negative means pending with society.
        </p>
        <div className={`hidden rounded-lg border border-slate-200 md:block ${tableLayout === "detailed" ? "overflow-x-auto" : "overflow-x-hidden"}`}>
          <table className={`${tableLayout === "detailed" ? "min-w-[1800px]" : "w-full table-fixed"} text-xs`}>
            <thead>
              <tr className="border-b bg-slate-50 text-left text-slate-600">
                <th className={`${tableLayout === "detailed" ? "sticky left-0 z-20 w-16 bg-slate-50" : "w-16"} px-3 py-2`}>Flat</th>
                {tableLayout === "detailed" ? <th className="sticky left-16 z-20 w-24 bg-slate-50 px-3 py-2">Balance</th> : null}
                <th className={`${tableLayout === "detailed" ? "sticky left-40 z-20 w-48 bg-slate-50" : "w-44"} px-3 py-2`}>Name</th>
                {tableLayout === "detailed" ? <th className="sticky left-88 z-20 w-32 bg-slate-50 px-3 py-2">Contact</th> : null}
                {tableLayout === "detailed" ? <th className="sticky left-[120px] z-20 w-24 bg-slate-50 px-3 py-2">Prev</th> : null}
                {tableLayout === "detailed" ? <th className="sticky left-[144px] z-20 w-24 bg-slate-50 px-3 py-2">Current</th> : null}
                {months.map((m) => (
                  <th key={m} className="w-24 px-2 py-2 text-center">{m}</th>
                ))}
                {tableLayout === "detailed" ? <th className="w-44 px-3 py-2">Note</th> : null}
              </tr>
            </thead>
            <tbody>
              {sheetRows.map((sheetRow) => (
                <tr key={sheetRow.flatNumber} className={`border-b align-top ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>
                  <td className={`${tableLayout === "detailed" ? "sticky left-0 z-10" : ""} px-3 py-2 font-semibold text-emerald-800 ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>{sheetRow.flatNumber}</td>
                  {tableLayout === "detailed" ? (
                    <td className={`sticky left-16 z-10 px-3 py-2 ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>
                      <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${Number(sheetRow.totalBalance) < 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                        {sheetRow.totalBalance}
                      </span>
                    </td>
                  ) : null}
                  <td className={`${tableLayout === "detailed" ? "sticky left-40 z-10" : ""} px-3 py-2 font-medium ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>
                    <div>{sheetRow.displayResidentName}</div>
                    <div className="mt-1 text-[10px] font-semibold text-slate-500">{sheetRow.residencyTag}</div>
                  </td>
                  {tableLayout === "detailed" ? <td className={`sticky left-88 z-10 px-3 py-2 ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>{sheetRow.displayContactInfo}</td> : null}
                  {tableLayout === "detailed" ? <td className={`sticky left-[120px] z-10 px-3 py-2 ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>{sheetRow.previousYearPending}</td> : null}
                  {tableLayout === "detailed" ? <td className={`sticky left-[144px] z-10 px-3 py-2 ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>
                    <div className="font-semibold">{sheetRow.computedCurrentBalance}</div>
                    <div className="text-[10px] text-slate-500">raw {sheetRow.currentYearPending}</div>
                  </td> : null}
                  {(viewMode === "normalized" ? sheetRow.normalizedMonths : sheetRow.monthEntries).map((entry, idx) => (
                    <td key={`${sheetRow.flatNumber}-${entry.month}`} className="px-2 py-2">
                      <div className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-center">
                        {viewMode === "normalized" ? (
                          <>
                            <div className="font-semibold text-slate-700">Paid {entry.paid}</div>
                            <div className="text-[10px] text-slate-500">Exp {entry.expected}</div>
                            <div className={`text-[10px] font-semibold ${entry.balance < 0 ? "text-rose-600" : "text-emerald-700"}`}>Bal {entry.balance}</div>
                            {entry.other ? <div className="text-[10px] text-sky-700">Adj {entry.other}</div> : null}
                          </>
                        ) : (
                          <>
                            {(parseEntryParts(entry.amount, entry.date).length ? parseEntryParts(entry.amount, entry.date) : [{ raw: "-", date: "-" }]).map((part, pIdx) => (
                              <div key={`${sheetRow.flatNumber}-${idx}-${pIdx}`} className="mb-0.5 text-[10px]">
                                <span className="font-semibold text-slate-700">{part.raw}</span>
                                <span className="text-slate-500"> on {part.date || "-"}</span>
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    </td>
                  ))}
                  {tableLayout === "detailed" ? <td className="px-3 py-2 text-slate-600">{sheetRow.note || "-"}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-3 md:hidden">
          {sheetRows.map((sheetRow) => (
            <article key={sheetRow.flatNumber} className={`rounded-lg border border-slate-200 p-3 ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">Flat {sheetRow.flatNumber}</p>
                  <p className="font-semibold text-slate-800">{sheetRow.displayResidentName}</p>
                  <p className="text-[10px] font-semibold text-slate-600">{sheetRow.residencyTag}</p>
                  <p className="text-xs text-slate-500">{sheetRow.displayContactInfo}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${Number(sheetRow.totalBalance) < 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                  {sheetRow.totalBalance}
                </span>
              </div>
              <div className="mb-2 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-slate-50 px-2 py-1">Prev: {sheetRow.previousYearPending}</div>
                <div className="rounded bg-slate-50 px-2 py-1">Current: {sheetRow.computedCurrentBalance}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(viewMode === "normalized" ? sheetRow.normalizedMonths : sheetRow.monthEntries).map((entry, idx) => (
                  <div key={`${sheetRow.flatNumber}-m-${entry.month}`} className="rounded border border-slate-200 p-2">
                    <p className="text-[10px] uppercase text-slate-500">{entry.month}</p>
                    {viewMode === "normalized" ? (
                      <>
                        <p className="font-semibold text-slate-700">Paid {entry.paid}</p>
                        <p className="text-[10px] text-slate-500">Exp {entry.expected}</p>
                        <p className={`text-[10px] font-semibold ${entry.balance < 0 ? "text-rose-600" : "text-emerald-700"}`}>Bal {entry.balance}</p>
                        {entry.other ? <p className="text-[10px] text-sky-700">Adj {entry.other}</p> : null}
                      </>
                    ) : (
                      <>
                        {(parseEntryParts(entry.amount, entry.date).length ? parseEntryParts(entry.amount, entry.date) : [{ raw: "-", date: "-" }]).map((part, pIdx) => (
                          <p key={`${sheetRow.flatNumber}-raw-${idx}-${pIdx}`} className="text-[10px] text-slate-600">
                            <span className="font-semibold">{part.raw}</span> on {part.date || "-"}
                          </p>
                        ))}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <h3 className="mb-2 font-semibold">Bills & Receipts Lookup</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500"><th>Flat</th><th>Month</th><th>Amount</th><th>Status</th><th>Receipt</th><th>Action</th></tr></thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} className="border-t">
                  <td className="py-2">{item.flatNumber}</td><td>{item.month}</td><td>Rs. {item.amount}</td><td>{item.status}</td><td>{item.receiptNo || "-"}</td>
                  <td><button onClick={() => window.print()} className="rounded bg-slate-100 px-2 py-1 text-xs hover:bg-slate-200">Print Receipt</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function RequestsPage({ ctx }) {
  const [form, setForm] = useState({ flatNumber: "", issueType: "Plumbing", details: "" });
  const submit = (e) => {
    e.preventDefault();
    if (!form.flatNumber || !form.details) return;
    ctx.setData((prev) => ({
      ...prev,
      requests: [{ id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10), ...form }, ...prev.requests],
      activities: [{ id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10), text: `Service request logged for ${form.flatNumber} (${form.issueType}).` }, ...prev.activities].slice(0, 8),
    }));
    setForm({ flatNumber: "", issueType: "Plumbing", details: "" });
  };
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-emerald-800">Maintenance Request Section</h2>
      <form onSubmit={submit} className="rounded-xl bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2">
          <input className="rounded-md border px-3 py-2 text-sm" placeholder="Flat Number" value={form.flatNumber} onChange={(e) => setForm((p) => ({ ...p, flatNumber: e.target.value }))} />
          <select className="rounded-md border px-3 py-2 text-sm" value={form.issueType} onChange={(e) => setForm((p) => ({ ...p, issueType: e.target.value }))}>
            <option>Plumbing</option><option>Electrical</option><option>Cleaning</option><option>Other</option>
          </select>
        </div>
        <textarea className="mt-3 w-full rounded-md border px-3 py-2 text-sm" rows={4} placeholder="Describe the issue..." value={form.details} onChange={(e) => setForm((p) => ({ ...p, details: e.target.value }))} />
        <button className="mt-3 rounded-md bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700" type="submit">Submit Request</button>
      </form>
    </section>
  );
}

function AdminLoginPage({ setAdminAuthed }) {
  const [creds, setCreds] = useState({ user: "", pass: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const submit = (e) => {
    e.preventDefault();
    if (creds.user === "treasurer" && creds.pass === "nvgb12@admin") {
      setAdminSession(true);
      setAdminAuthed(true);
      navigate("/admin/panel");
      return;
    }
    setError("Invalid credentials");
  };
  return (
    <section className="mx-auto max-w-md rounded-xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold text-emerald-800"><ShieldCheck className="h-5 w-5" />Admin Login</h2>
      <form onSubmit={submit} className="space-y-3">
        <input className="w-full rounded-md border px-3 py-2 text-sm" placeholder="Username" value={creds.user} onChange={(e) => setCreds((p) => ({ ...p, user: e.target.value }))} />
        <input type="password" className="w-full rounded-md border px-3 py-2 text-sm" placeholder="Password" value={creds.pass} onChange={(e) => setCreds((p) => ({ ...p, pass: e.target.value }))} />
        {error ? <p className="text-sm text-rose-600">{error}</p> : <p className="text-xs text-slate-500">Demo: treasurer / nvgb12@admin</p>}
        <button className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700" type="submit">Login</button>
      </form>
    </section>
  );
}

function AdminPanel({ ctx }) {
  const [flatForm, setFlatForm] = useState({ flatNumber: "", residentName: "", occupancyStatus: "Owner-Occupied", car: 1, bike: 1, parkingCharges: 900, contactInfo: "" });
  const [billForm, setBillForm] = useState({ flatNumber: "", month: "", amount: 0, status: "Paid" });
  const logout = () => {
    setAdminSession(false);
    ctx.setAdminAuthed(false);
  };
  const addFlat = (e) => {
    e.preventDefault();
    ctx.setData((prev) => ({
      ...prev,
      flats: [{ id: flatForm.flatNumber, flatNumber: flatForm.flatNumber, residentName: flatForm.residentName, occupancyStatus: flatForm.occupancyStatus, vehicles: { car: Number(flatForm.car), bike: Number(flatForm.bike), parkingCharges: Number(flatForm.parkingCharges) }, maintenanceStatus: "Pending", contactInfo: flatForm.contactInfo }, ...prev.flats],
    }));
  };
  const addBill = (e) => {
    e.preventDefault();
    const receiptNo = billForm.status === "Paid" ? `NVGB12-${Math.floor(Math.random() * 100000)}` : "";
    ctx.setData((prev) => ({
      ...prev,
      bills: [{ id: crypto.randomUUID(), flatNumber: billForm.flatNumber, month: billForm.month, amount: Number(billForm.amount), status: billForm.status, receiptNo, paidOn: billForm.status === "Paid" ? new Date().toISOString().slice(0, 10) : "" }, ...prev.bills],
      activities: [{ id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10), text: `Maintenance entry added for ${billForm.flatNumber} (${billForm.month}).` }, ...prev.activities].slice(0, 8),
    }));
  };
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-emerald-800"><Building2 className="h-5 w-5" />Admin/Treasurer Panel</h2>
        <button onClick={logout} className="flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm hover:bg-slate-50"><LogOut className="h-4 w-4" />Logout</button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={addFlat} className="rounded-xl bg-white p-4 shadow-sm">
          <h3 className="mb-2 font-semibold">Add / Edit Flat Data</h3>
          <div className="grid gap-2">
            <input className="rounded-md border px-3 py-2 text-sm" placeholder="Flat Number" value={flatForm.flatNumber} onChange={(e) => setFlatForm((p) => ({ ...p, flatNumber: e.target.value }))} />
            <input className="rounded-md border px-3 py-2 text-sm" placeholder="Resident Name" value={flatForm.residentName} onChange={(e) => setFlatForm((p) => ({ ...p, residentName: e.target.value }))} />
            <select className="rounded-md border px-3 py-2 text-sm" value={flatForm.occupancyStatus} onChange={(e) => setFlatForm((p) => ({ ...p, occupancyStatus: e.target.value }))}><option>Owner-Occupied</option><option>Rented</option></select>
            <input className="rounded-md border px-3 py-2 text-sm" type="number" placeholder="Car count" value={flatForm.car} onChange={(e) => setFlatForm((p) => ({ ...p, car: e.target.value }))} />
            <input className="rounded-md border px-3 py-2 text-sm" type="number" placeholder="Bike count" value={flatForm.bike} onChange={(e) => setFlatForm((p) => ({ ...p, bike: e.target.value }))} />
            <input className="rounded-md border px-3 py-2 text-sm" type="number" placeholder="Parking charges" value={flatForm.parkingCharges} onChange={(e) => setFlatForm((p) => ({ ...p, parkingCharges: e.target.value }))} />
            <input className="rounded-md border px-3 py-2 text-sm" placeholder="Contact Info" value={flatForm.contactInfo} onChange={(e) => setFlatForm((p) => ({ ...p, contactInfo: e.target.value }))} />
          </div>
          <button className="mt-3 rounded-md bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700">Save Flat</button>
        </form>
        <form onSubmit={addBill} className="rounded-xl bg-white p-4 shadow-sm">
          <h3 className="mb-2 flex items-center gap-2 font-semibold"><Wrench className="h-4 w-4 text-emerald-700" />Monthly Maintenance Entry</h3>
          <div className="grid gap-2">
            <input className="rounded-md border px-3 py-2 text-sm" placeholder="Flat Number" value={billForm.flatNumber} onChange={(e) => setBillForm((p) => ({ ...p, flatNumber: e.target.value }))} />
            <input className="rounded-md border px-3 py-2 text-sm" placeholder="Month (e.g. Apr-2026)" value={billForm.month} onChange={(e) => setBillForm((p) => ({ ...p, month: e.target.value }))} />
            <input type="number" className="rounded-md border px-3 py-2 text-sm" placeholder="Amount" value={billForm.amount} onChange={(e) => setBillForm((p) => ({ ...p, amount: e.target.value }))} />
            <select className="rounded-md border px-3 py-2 text-sm" value={billForm.status} onChange={(e) => setBillForm((p) => ({ ...p, status: e.target.value }))}><option>Paid</option><option>Pending</option></select>
          </div>
          <button className="mt-3 rounded-md bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700">Generate Digital Receipt</button>
        </form>
      </div>
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <h3 className="mb-2 font-semibold">Activity Logs</h3>
        <ul className="space-y-1 text-sm">
          {ctx.data.activities.map((a) => <li key={a.id} className="rounded border p-2">{a.date} - {a.text}</li>)}
        </ul>
      </div>
    </section>
  );
}

function Card({ icon, title, value }) {
  return (
    <article className="rounded-xl bg-white p-4 shadow-sm">
      <div className="mb-2">{icon}</div>
      <p className="text-sm text-slate-500">{title}</p>
      <p className="text-lg font-semibold">{value}</p>
    </article>
  );
}

export default App;
