import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Bell, Building2, CalendarDays, IndianRupee, Leaf, LogOut, Phone, Receipt, Search, ShieldCheck, Wrench } from "lucide-react";
import { isAdminAuthed, loadSocietyData, resetSocietyData, saveSocietyData, setAdminSession } from "./lib/societyStore";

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

const getCurrentResidencyType = (flat) => {
  const history = flat?.residencyHistory || [];
  if (!history.length) return flat?.residencyTag || "Owner Resident";

  const today = new Date();
  const activePeriods = history.filter((item) => {
    const from = parseYmdDate(item.from) || new Date(1900, 0, 1);
    const to = parseYmdDate(item.to) || new Date(2100, 0, 1);
    return from <= today && to >= today;
  });

  if (activePeriods.length) {
    const sorted = [...activePeriods].sort((a, b) => {
      const aFrom = parseYmdDate(a.from) || new Date(1900, 0, 1);
      const bFrom = parseYmdDate(b.from) || new Date(1900, 0, 1);
      return bFrom - aFrom;
    });
    return sorted[0].type || "Owner Resident";
  }

  const latest = [...history].sort((a, b) => {
    const aFrom = parseYmdDate(a.from) || new Date(1900, 0, 1);
    const bFrom = parseYmdDate(b.from) || new Date(1900, 0, 1);
    return bFrom - aFrom;
  })[0];
  return latest?.type || flat?.residencyTag || "Owner Resident";
};

function App() {
  const [data, setData] = useState(() => loadSocietyData());
  const [adminAuthed, setAdminAuthed] = useState(() => isAdminAuthed());

  useEffect(() => {
    saveSocietyData(data);
  }, [data]);

  const context = useMemo(() => ({ data, setData, adminAuthed, setAdminAuthed }), [data, adminAuthed]);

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
            <Link className="rounded-md bg-emerald-600 px-3 py-1.5 text-white hover:bg-emerald-700" to={adminAuthed ? "/admin/panel" : "/admin"}>
              {adminAuthed ? "Admin Mode" : "Admin Login"}
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5">
        <Routes>
          <Route path="/" element={<DashboardPage data={data} />} />
          <Route path="/meetings" element={<MeetingsPage data={data} />} />
          <Route path="/flats" element={<FlatsPage data={data} setData={setData} adminAuthed={adminAuthed} />} />
          <Route path="/finance" element={<FinancePage data={data} />} />
          <Route path="/requests" element={<RequestsPage ctx={context} />} />
          <Route path="/admin" element={<AdminLoginPage setAdminAuthed={setAdminAuthed} />} />
          <Route path="/admin/panel" element={<Protected adminAuthed={adminAuthed}><AdminPanel ctx={context} /></Protected>} />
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
  const [editForm, setEditForm] = useState({
    residencyTag: "Owner Resident",
    residencyFrom: "",
    residencyTo: "",
    residencyNotes: "",
  });

  const startEdit = (flat) => {
    setEditingFlat(flat.flatNumber);
    setEditForm({
      residencyTag: flat.residencyTag || "Owner Resident",
      residencyFrom: flat.residencyFrom || "",
      residencyTo: flat.residencyTo || "",
      residencyNotes: flat.residencyNotes || "",
    });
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

  const deleteFlatResidencyPeriod = (flatNumber, periodId) => {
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

  const flats = data.flats
    .filter((f) => filter === "All" || f.occupancyStatus === filter)
    .sort((a, b) => Number(a.flatNumber) - Number(b.flatNumber));
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-emerald-800">Flats Directory</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setData(resetSocietyData())}
            className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
          >
            Reset to PDF Flat Data
          </button>
          <select className="rounded-md border px-2 py-1" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option><option>Owner-Occupied</option><option>Rented</option>
          </select>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {flats.map((flat) => (
          <article key={flat.id} className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-slate-500">Flat Number</p>
            <p className="font-semibold text-emerald-800">{flat.flatNumber}</p>
            <p className="mt-2 text-xs uppercase tracking-wide text-slate-500">Resident Name</p>
            <p className="text-sm text-slate-700">{flat.residentName}</p>
            <p className="mt-2 flex items-center gap-2 text-xs uppercase tracking-wide text-slate-500">
              <Phone className="h-3.5 w-3.5" />
              Contact Number
            </p>
            <p className="text-sm font-medium text-slate-700">{flat.contactInfo}</p>
            <div className="mt-3 border-t border-slate-100 pt-3">
              <p className="text-xs uppercase tracking-wide text-slate-500">Residency Type</p>
              <p className="text-sm font-semibold text-slate-700">{getCurrentResidencyType(flat)}</p>
              {(flat.residencyFrom || flat.residencyTo) ? (
                <p className="text-xs text-slate-500">
                  {flat.residencyFrom || "NA"} to {flat.residencyTo || "NA"}
                </p>
              ) : null}
              {flat.residencyNotes ? <p className="mt-1 text-xs text-slate-500">{flat.residencyNotes}</p> : null}
              {(flat.residencyHistory || []).length > 0 ? (
                <div className="mt-2 space-y-1 rounded-md bg-slate-50 p-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Residency Timeline</p>
                  {flat.residencyHistory.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-2 rounded border border-slate-200 bg-white px-2 py-1">
                      <p className="text-[11px] text-slate-600">
                        {item.type} ({item.from || "NA"} to {item.to || "Present"}){item.notes ? ` - ${item.notes}` : ""}
                      </p>
                      {adminAuthed ? (
                        <button
                          type="button"
                          onClick={() => deleteFlatResidencyPeriod(flat.flatNumber, item.id)}
                          className="rounded border border-rose-200 px-1.5 py-0.5 text-[10px] font-medium text-rose-600 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            {adminAuthed ? (
              <div className="mt-3">
                {editingFlat === flat.flatNumber ? (
                  <div className="space-y-2 rounded-lg border border-emerald-100 bg-emerald-50/40 p-2">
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
                      <input
                        type="date"
                        className="rounded-md border px-2 py-1 text-sm"
                        value={editForm.residencyFrom}
                        onChange={(e) => setEditForm((prev) => ({ ...prev, residencyFrom: e.target.value }))}
                      />
                      <input
                        type="date"
                        className="rounded-md border px-2 py-1 text-sm"
                        value={editForm.residencyTo}
                        onChange={(e) => setEditForm((prev) => ({ ...prev, residencyTo: e.target.value }))}
                      />
                    </div>
                    <input
                      className="w-full rounded-md border px-2 py-1 text-sm"
                      placeholder="Notes (optional)"
                      value={editForm.residencyNotes}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, residencyNotes: e.target.value }))}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => addFlatResidencyPeriod(flat.flatNumber)}
                        className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                      >
                        Add Period
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingFlat(null)}
                        className="rounded-md border px-3 py-1 text-xs font-medium hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEdit(flat)}
                    className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                  >
                    Edit Residency
                  </button>
                )}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function FinancePage({ data }) {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("flatAsc");
  const rows = data.bills.filter((b) => !query || b.flatNumber.toLowerCase().includes(query.toLowerCase()));
  const flatMetaMap = Object.fromEntries((data.flats || []).map((flat) => [flat.flatNumber, flat]));

  const fyStart = new Date(2023, 3, 1);
  const fyEnd = new Date(2024, 2, 31);
  const getResidencyForSheet = (flatMeta) => {
    const history = flatMeta?.residencyHistory || [];
    if (!history.length) return getCurrentResidencyType(flatMeta);
    const overlapping = history.filter((h) => {
      const from = parseYmdDate(h.from) || new Date(1900, 0, 1);
      const to = parseYmdDate(h.to) || new Date(2100, 0, 1);
      return from <= fyEnd && to >= fyStart;
    });
    if (!overlapping.length) return getCurrentResidencyType(flatMeta);
    const unique = [...new Set(overlapping.map((h) => h.type || "Owner Resident"))];
    if (unique.length > 1) return "Partial Tenant";
    return unique[0];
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
      return {
        ...row,
        residencyTag,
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
        <div className="hidden overflow-x-auto rounded-lg border border-slate-200 md:block">
          <table className="min-w-[1800px] text-xs">
            <thead>
              <tr className="border-b bg-slate-50 text-left text-slate-600">
                <th className="sticky left-0 z-20 w-16 bg-slate-50 px-3 py-2">Flat</th>
                <th className="sticky left-16 z-20 w-24 bg-slate-50 px-3 py-2">Balance</th>
                <th className="sticky left-40 z-20 w-48 bg-slate-50 px-3 py-2">Name</th>
                <th className="w-32 px-3 py-2">Contact</th>
                <th className="w-24 px-3 py-2">Prev</th>
                <th className="w-24 px-3 py-2">Current</th>
                {months.map((m) => (
                  <th key={m} className="w-24 px-2 py-2 text-center">{m}</th>
                ))}
                <th className="w-44 px-3 py-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {sheetRows.map((sheetRow) => (
                <tr key={sheetRow.flatNumber} className={`border-b align-top ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>
                  <td className={`sticky left-0 z-10 px-3 py-2 font-semibold text-emerald-800 ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>{sheetRow.flatNumber}</td>
                  <td className={`sticky left-16 z-10 px-3 py-2 ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>
                    <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${Number(sheetRow.totalBalance) < 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                      {sheetRow.totalBalance}
                    </span>
                  </td>
                  <td className={`sticky left-40 z-10 px-3 py-2 font-medium ${residencyThemeMap[sheetRow.residencyTag] || "bg-white"}`}>
                    <div>{sheetRow.residentName}</div>
                    <div className="mt-1 text-[10px] font-semibold text-slate-500">{sheetRow.residencyTag}</div>
                  </td>
                  <td className="px-3 py-2">{sheetRow.contactInfo}</td>
                  <td className="px-3 py-2">{sheetRow.previousYearPending}</td>
                  <td className="px-3 py-2">{sheetRow.currentYearPending}</td>
                  {sheetRow.monthEntries.map((entry) => (
                    <td key={`${sheetRow.flatNumber}-${entry.month}`} className="px-2 py-2">
                      <div className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-center">
                        <div className="font-semibold text-slate-700">{entry.amount || "-"}</div>
                        <div className="text-[10px] text-slate-500">{entry.date || "-"}</div>
                      </div>
                    </td>
                  ))}
                  <td className="px-3 py-2 text-slate-600">{sheetRow.note || "-"}</td>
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
                  <p className="font-semibold text-slate-800">{sheetRow.residentName}</p>
                  <p className="text-[10px] font-semibold text-slate-600">{sheetRow.residencyTag}</p>
                  <p className="text-xs text-slate-500">{sheetRow.contactInfo}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${Number(sheetRow.totalBalance) < 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                  {sheetRow.totalBalance}
                </span>
              </div>
              <div className="mb-2 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded bg-slate-50 px-2 py-1">Prev: {sheetRow.previousYearPending}</div>
                <div className="rounded bg-slate-50 px-2 py-1">Current: {sheetRow.currentYearPending}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {sheetRow.monthEntries.map((entry) => (
                  <div key={`${sheetRow.flatNumber}-m-${entry.month}`} className="rounded border border-slate-200 p-2">
                    <p className="text-[10px] uppercase text-slate-500">{entry.month}</p>
                    <p className="font-semibold text-slate-700">{entry.amount || "-"}</p>
                    <p className="text-[10px] text-slate-500">{entry.date || "-"}</p>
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
