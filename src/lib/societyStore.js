const STORAGE_KEY = "nvgb12_society_data_v4";
const ADMIN_SESSION_KEY = "nvgb12_admin_session_v1";

const fyMonths = ["Apr-23", "May-23", "Jun-23", "Jul-23", "Aug-23", "Sep-23", "Oct-23", "Nov-23", "Dec-23", "Jan-24", "Feb-24", "Mar-24"];

const pdfFlatProfiles = [
  { flatNumber: "101", residentName: "सुचिता संदीप कोरे", contactInfo: "9892670608" },
  { flatNumber: "102", residentName: "सुनील देविदत्त जोशी", contactInfo: "9850790133" },
  { flatNumber: "103", residentName: "सोनल पुरुषोत्तम कौजलगी", contactInfo: "7887866084" },
  { flatNumber: "104", residentName: "मुकुंद चिंतामण देवरे", contactInfo: "9326524100" },
  { flatNumber: "201", residentName: "विश्वास रघुनाथ करपे", contactInfo: "9502333816" },
  { flatNumber: "202", residentName: "सुरज राऊत", contactInfo: "9284178781" },
  { flatNumber: "203", residentName: "मोनाली श्रीकांत पाटणकर", contactInfo: "8805296606" },
  { flatNumber: "204", residentName: "गोरख पंढरीनाथ तांबे", contactInfo: "8888865133" },
  { flatNumber: "301", residentName: "सुलभा प्रकाश कुलकर्णी", contactInfo: "9322852694" },
  { flatNumber: "302", residentName: "मौमिता अंकित गुप्ता", contactInfo: "6591451192" },
  { flatNumber: "303", residentName: "सजेराव रामभाऊ चव्हाण", contactInfo: "9766607376" },
  { flatNumber: "304", residentName: "उज्ज्वला संजय निकुंभ", contactInfo: "9923878901" },
  { flatNumber: "401", residentName: "गणेश सीताराम सोमवंशी", contactInfo: "9850054283" },
  { flatNumber: "402", residentName: "संजय विठ्ठल आंबोडकर", contactInfo: "9420110977" },
  { flatNumber: "403", residentName: "चंद्रकुमार नरसिंग क्षत्रिय", contactInfo: "9850888348" },
  { flatNumber: "404", residentName: "महिपत सिंह", contactInfo: "9405176749" },
  { flatNumber: "501", residentName: "डॅनिश मोईन राणा", contactInfo: "9527996163" },
  { flatNumber: "502", residentName: "श्री वाधवानी", contactInfo: "8433939748" },
  { flatNumber: "503", residentName: "चंद्रकांत विष्णू रोकडे", contactInfo: "9850169857" },
  { flatNumber: "504", residentName: "अभिषेक सुधाकर काळे", contactInfo: "7350328228" },
  { flatNumber: "601", residentName: "रोनक सी. नाडकर्णी", contactInfo: "8847707341" },
  { flatNumber: "602", residentName: "श्री मधुकर निभर्वणे", contactInfo: "8976489424" },
  { flatNumber: "603", residentName: "प्रतिक राजेंद्र जाधव", contactInfo: "9892826932" },
  { flatNumber: "604", residentName: "वृषसेन ढेरे", contactInfo: "9004083343" },
  { flatNumber: "701", residentName: "श्री चौबे / Cap R Kumar", contactInfo: "7700053252" },
  { flatNumber: "702", residentName: "लोकमत मीडिया प्रा. लि. (Suhas Bidwai)", contactInfo: "9922910730" },
  { flatNumber: "703", residentName: "उमेश बी टिपणीस", contactInfo: "9822070699" },
  { flatNumber: "704", residentName: "सुवर्णा बी. गुरसाळ", contactInfo: "9422182059" },
];

const defaultFlats = () =>
  pdfFlatProfiles.map((item) => ({
    id: item.flatNumber,
    flatNumber: item.flatNumber,
    residentName: item.residentName,
    occupancyStatus: "Owner-Occupied",
    residencyTag: "Owner Resident",
    residencyFrom: "",
    residencyTo: "",
    residencyNotes: "",
    residencyHistory: [
      {
        id: `${item.flatNumber}-h1`,
        type: "Owner Resident",
        from: "",
        to: "",
        notes: "Initial default profile",
      },
    ],
    ownershipHistory: [
      {
        id: `${item.flatNumber}-o1`,
        owners: [item.residentName],
        contacts: [item.contactInfo],
        from: "",
        to: "",
        notes: "Initial owner profile",
      },
    ],
    vehicles: {
      car: 1,
      bike: 1,
      parkingCharges: 800,
    },
    maintenanceStatus: "Paid",
    contactInfo: item.contactInfo,
  }));

const row = (flatNumber, totalBalance, residentName, contactInfo, previousYearPending, currentYearPending, amounts, dates, note = "extra") => ({
  flatNumber,
  totalBalance,
  residentName,
  contactInfo,
  previousYearPending,
  currentYearPending,
  monthEntries: fyMonths.map((month, idx) => ({
    month,
    amount: amounts[idx] ?? "",
    date: dates[idx] ?? "",
  })),
  note,
});

const maintenanceSheetFY2324 = [
  row("101", "0", "सुचिता संदीप कोरे", "9892670608", "0", "0", ["2400", "0", "0", "2400", "0 / 1500", "0", "3000", "0", "0", "300", "0", "0"], ["7/4", "7/4", "7/4", "3/7", "3/7 4/8", "3/7", "5/10", "17/10", "17/10", "12/1", "5/10", "5/10"]),
  row("102", "2400", "सुनील देविदत्त जोशी", "9850790133", "0", "2400", ["2700", "0", "0", "2700", "0 / 1500", "0", "900", "900", "900", "900", "2700", "0"], ["13/4", "13/4", "13/4", "16/7", "16/7 5/8", "16/7", "16/11", "11/11", "13/12", "9/1", "6/2", "6/2"]),
  row("103", "2300", "सोनल पुरुषोत्तम कौजलगी", "7887866084", "0", "2300", ["2400 / 800", "0", "0", "2400", "0 / 1500", "0", "2400", "0", "0", "2400", "0", "0"], ["14/4 16/4", "14/4", "14/4", "4/7", "4/7 13/8", "4/7", "15/10", "15/10", "15/10", "11/1", "11/1", "11/1"]),
  row("104", "1500", "मुकुंद चिंतामण देवरे", "9326524100", "0", "1500", ["800", "800", "800", "800", "2300", "800", "800", "800", "800", "800", "800", "800"], ["13/4", "10/5", "14/6", "15/7", "18/8", "18/9", "15/10", "7/11", "9/12", "12/1", "8/2", "23/3"]),
  row("201", "1500", "विश्वास रघुनाथ करपे", "9502333816", "0", "1500", ["2400", "0", "0", "2400", "0 / 1500", "0", "3150 / 100", "0", "0", "1550", "0", "0"], ["8/4", "8/4", "8/4", "9/7", "9/7 5/8", "9/7", "7/10 14/10", "7/10", "7/10", "7/1", "6/1", "6/1"]),
  row("202", "1500", "सुरज राऊत", "9284178781", "0", "1500", ["2400", "0", "0", "2400", "0", "0", "1500 / 2400", "0", "0", "2400", "0", "2400"], ["16/4", "16/4", "16/4", "6/7", "6/7", "6/7", "2/10 15/10", "15/10", "15/10", "31/1", "11/3", "11/3"]),
  row("203", "700", "मोनाली श्रीकांत पाटणकर", "8805296606", "0", "700", ["0", "800", "800", "800", "1500 / 800", "800", "800", "800", "800", "800", "800", "800"], ["-800", "15/5", "15/6", "16/7", "14/8", "14/9", "22/10", "21/11", "16/12", "7/1", "15/2", "30/3"]),
  row("204", "1500", "गोरख पंढरीनाथ तांबे", "8888865133", "0", "1500", ["2400", "0", "0", "2400", "0 / 1500", "0", "2400", "0", "0", "2400", "0", "0"], ["10/4", "10/4", "10/4", "9/7", "9/7 8/8", "9/7", "14/10", "14/10", "14/10", "12/1", "12/1", "12/1"]),
  row("301", "1500", "सुलभा प्रकाश कुलकर्णी", "9322852694", "0", "1500", ["2400", "0", "0", "2400", "1500", "0", "800", "800", "800", "2400", "0", "0"], ["14/4", "14/4", "14/4", "12/7", "12/7 8/8", "12/7", "15/10", "16/11", "15/12", "14/1", "14/1", "14/1"]),
  row("302", "3900", "मौमिता अंकित गुप्ता", "6591451192", "0", "3900", ["2400", "0", "0", "2400", "0 / 1500", "2400", "0", "0", "0", "2400 / 2400", "0", "0"], ["15/4", "15/4", "15/4", "17/7", "17/4 20/8", "15/9", "15/9", "15/9", "15/9", "12/1", "12/1", "12/1"]),
  row("303", "-1200", "सजेराव रामभाऊ चव्हाण", "9766607376", "0", "-1200", ["2400", "0", "0", "2700", "0 / 1500", "0", "2700", "0", "0", "0", "0", "0"], ["13/4", "13/4", "13/4", "6/7", "6/7 16/8", "6/7", "15/10", "15/10", "15/10", "-900", "-900", "-900"], "last quarter payment not done"),
  row("304", "1500", "उज्ज्वला संजय निकुंभ", "9923878901", "0", "1500", ["800", "800", "800", "800", "800 / 1500", "800", "800", "800", "800", "800", "800", "800"], ["8/4", "6/5", "12/6", "11/7", "7/8 15/8", "9/9", "6/10", "7/11", "6/12", "8/1", "7/2", "9/3"]),
  row("401", "1500", "गणेश सीताराम सोमवंशी", "9850054283", "0", "1500", ["900", "900", "900", "2700", "0 / 1500", "0", "900", "900", "900", "2700", "0", "0"], ["10/4", "12/5", "12/6", "13/7", "13/7 5/8", "13/7", "15/10", "11/11", "9/12", "12/1", "12/1", "12/1"]),
  row("402", "1500", "संजय विठ्ठल आंबोडकर", "9420110977", "0", "1500", ["800", "800", "800", "800", "2300", "800", "800", "800", "800", "800", "800", "800"], ["10/4", "11/5", "7/6", "5/7", "12/8", "12/9", "5/10", "9/11", "9/10", "8/1", "7/2", "11/3"]),
  row("403", "1350", "चंद्रकुमार नरसिंग क्षत्रिय", "9850888348", "0", "1350", ["2700", "0", "0", "2700", "0 / 1500", "0", "3300", "0", "0", "1950", "0", "0"], ["8/4", "8/4", "8/4", "6/7", "6/7 6/8", "6/7", "7/10", "7/10", "7/10", "11/1", "11/1", "11/1"]),
  row("404", "-900", "महिपत सिंह", "9405176749", "0", "-900", ["900", "1800", "0", "2700", "1500", "0", "0", "2400", "0", "0", "0", "0"], ["14/4", "31/5", "31/5", "4/7", "4/7 11/8", "4/7", "17/11", "17/11", "17/11", "-800", "-800", "-800"], "last quarter payment not done"),
  row("501", "600", "डॅनिश मोईन राणा", "9527996163", "0", "600", ["0", "900", "900", "900", "900 / 1500", "900", "1100", "900", "900", "900", "900", "900"], ["-900", "16/5", "7/6", "4/7", "3/8 8/8", "4/9", "8/10", "17/11", "9/12", "11/1", "7/2", "13/3"]),
  row("502", "-2400", "श्री वाधवानी", "8433939748", "0", "-2400", ["2400", "0", "0", "0", "0", "0", "3000", "0", "0", "200", "800", "800"], ["13/4", "13/4", "13/4", "7/10", "7/10", "7/10", "7/10 (-600)", "-800", "-800", "8/1 (-600)", "7/2", "9/3"]),
  row("503", "-15300", "चंद्रकांत विष्णू रोकडे", "9850169857", "-5700", "-9600", ["0", "0", "0", "0", "0", "0", "0", "0", "0", "0", "0", "0"], ["-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800"]),
  row("504", "474", "अभिषेक सुधाकर काळे", "7350328228", "0", "474", ["2400", "0", "0", "2424", "0 / 1500", "0", "3750", "0", "0", "0", "0", "0"], ["10/4", "10/4", "10/4", "11/7", "11/7 5/8", "11/7", "12/10", "12/10", "12/10", "12/10", "12/10", "12/10"]),
  row("601", "1500", "रोनक सी. नाडकर्णी", "8847707341", "0", "1500", ["900", "900", "900", "900", "1500 / 900", "900", "900", "900", "900", "900", "900", "900"], ["10/4", "1/5", "7/6", "4/7", "8/8 14/8", "15/9", "11/10", "7/11", "7/12", "2/1", "7/2", "5/3"]),
  row("602", "600", "श्री मधुकर निभर्वणे", "8976489424", "0", "600", ["2700", "0", "0", "2700", "0", "0 / 1500", "0", "900", "900", "2700", "0", "0"], ["12/4", "12/4", "12/4", "15/7", "15/7", "15/7 14/8", "0", "16/11", "15/12", "15/1", "15/1", "15/1"]),
  row("603", "2700", "प्रतिक राजेंद्र जाधव", "9892826932", "0", "2700", ["3000", "0", "0", "2700", "0 / 1500", "0", "900", "900", "900", "900", "0", "2700"], ["14/4", "14/4", "14/4", "13/7", "13/7 21/8", "13/7", "15/10", "16/11", "18/12", "15/1", "0", "23/3"]),
  row("604", "1950", "वृषसेन ढेरे", "9004083343", "0", "1950", ["2400", "0", "0", "2400", "0 / 1500", "0", "3750", "0", "0", "0", "0", "1500"], ["9/4", "9/4", "9/4", "6/7", "6/7 7/8", "6/7", "12/10", "3/10", "3/10", "7/1", "7/1", "11/3"]),
  row("701", "-17700", "श्री चौबे / Cap R Kumar", "7700053252", "-8100", "-9600", ["0", "0", "0", "0", "0", "0", "0", "0", "0", "0", "0", "0"], ["-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800", "-800"]),
  row("702", "1500", "लोकमत मीडिया प्रा. लि. / Suhas Bidwai", "9922910730", "0", "1500", ["4800", "0", "0", "0", "0 / 1500", "0", "0", "0", "4800", "0", "0", "0"], ["21/4", "21/4", "21/4", "21/4", "21/4 14/8", "21/4", "22/12", "22/12", "22/12", "22/12", "22/12", "22/12"]),
  row("703", "1500", "उमेश बी टिपणीस", "9822070699", "0", "1500", ["2700", "0", "0", "2700", "0 / 1500", "0", "0", "0", "2700", "0", "2700", "0"], ["13/4", "13/4", "13/4", "16/7", "16/7 19/8", "16/7", "10/11", "24/12", "24/12", "7/2", "7/2", "7/2"]),
  row("704", "1500", "सुवर्णा बी. गुरसाळ", "9422182059", "0", "1500", ["2400", "0", "0", "800", "800 / 1500", "0", "1600", "800", "800", "800", "800", "800"], ["11/4", "11/4", "11/4", "9/7", "11/8", "15/10", "15/10", "11/11", "13/12", "15/1", "16/2", "13/3"]),
];

const defaultBills = () => {
  const months = ["Jan-2026", "Feb-2026", "Mar-2026"];
  const flats = defaultFlats();
  let counter = 100;
  return flats.flatMap((flat) =>
    months.map((month, idx) => {
      const paid = idx < 2 || flat.flatNumber.endsWith("01");
      counter += 1;
      return {
        id: `${flat.flatNumber}-${month}`,
        flatNumber: flat.flatNumber,
        month,
        amount: 2200 + flat.vehicles.parkingCharges,
        status: paid ? "Paid" : "Pending",
        receiptNo: paid ? `NVGB12-${counter}` : "",
        paidOn: paid ? `2026-0${idx + 1}-18` : "",
      };
    })
  );
};

const defaultData = {
  societyName: "Nirmans Vrundavan Garden B-1/2",
  funds: 684500,
  recentSpend: 25600,
  nextMeetingDate: "2026-05-11",
  flats: defaultFlats(),
  bills: defaultBills(),
  meetings: [
    { id: "m1", title: "Water Tank Cleaning", date: "2026-03-12", notes: "Approved quarterly vendor contract." },
    { id: "m2", title: "Security Review", date: "2026-02-14", notes: "Installed new gate camera and visitor log process." },
  ],
  expenses: [
    { id: "e1", title: "Lift AMC Renewal", amount: 18000, date: "2026-03-07" },
    { id: "e2", title: "Garden Maintenance", amount: 7600, date: "2026-03-20" },
  ],
  activities: [
    { id: "a1", date: "2026-03-22", text: "Common area LED lights replaced on all floors." },
    { id: "a2", date: "2026-03-18", text: "Rainwater harvesting pit cleaning completed." },
    { id: "a3", date: "2026-03-11", text: "March maintenance receipts generated for paid flats." },
  ],
  maintenanceSheetFY2324,
  requests: [],
};

export const getDefaultData = () => JSON.parse(JSON.stringify(defaultData));

export const loadSocietyData = () => {
  if (typeof window === "undefined") return getDefaultData();
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return getDefaultData();
  }
  if (!raw) return getDefaultData();
  try {
    const parsed = JSON.parse(raw);
    return {
      ...parsed,
      flats: (parsed.flats || []).map((flat) => {
        let nextFlat = { ...flat };
        if (!Array.isArray(nextFlat.residencyHistory) || nextFlat.residencyHistory.length === 0) {
          nextFlat = {
            ...nextFlat,
            residencyHistory: [
              {
                id: `${flat.flatNumber}-legacy-1`,
                type: flat.residencyTag || "Owner Resident",
                from: flat.residencyFrom || "",
                to: flat.residencyTo || "",
                notes: flat.residencyNotes || "Migrated from single residency entry",
              },
            ],
          };
        }
        if (!Array.isArray(nextFlat.ownershipHistory) || nextFlat.ownershipHistory.length === 0) {
          const ownerName = flat.residentName || "";
          const primaryContact = flat.contactInfo || "";
          nextFlat = {
            ...nextFlat,
            ownershipHistory: [
              {
                id: `${flat.flatNumber}-owner-legacy-1`,
                owners: ownerName ? [ownerName] : [],
                contacts: primaryContact ? [primaryContact] : [],
                from: "",
                to: "",
                notes: "Migrated from single owner/contact",
              },
            ],
          };
        }
        return nextFlat;
      }),
    };
  } catch {
    return getDefaultData();
  }
};

export const saveSocietyData = (data) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors and keep app usable.
  }
};

export const resetSocietyData = () => {
  const fresh = getDefaultData();
  saveSocietyData(fresh);
  return fresh;
};

export const isAdminAuthed = () => {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(ADMIN_SESSION_KEY) === "true";
  } catch {
    return false;
  }
};

export const setAdminSession = (flag) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ADMIN_SESSION_KEY, flag ? "true" : "false");
  } catch {
    // Ignore storage errors and keep app usable.
  }
};

