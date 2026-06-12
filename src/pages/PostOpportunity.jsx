import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { collection, addDoc, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { Radio, AlertCircle, FileText, ArrowLeft } from "lucide-react";

const FORMAT_OPTIONS = [
  "CHR",
  "Country",
  "AC",
  "Rock",
  "News/Talk",
  "Sports",
  "Gospel",
  "Classic Hits",
  "Urban",
  "Other"
];

const JOB_TYPES = [
  { value: "full-time", label: "Full-Time" },
  { value: "part-time", label: "Part-Time" },
  { value: "voice-tracking", label: "Voice Tracking" },
  { value: "imaging", label: "Imaging" },
  { value: "fill-in", label: "Fill-In" },
  { value: "other", label: "Other" }
];

const COMP_OPTIONS = [
  { value: "paid", label: "Paid" },
  { value: "negotiable", label: "Negotiable" },
  { value: "unpaid", label: "Unpaid" },
  { value: "undisclosed", label: "Prefer Not to Say / Undisclosed" }
];

export default function PostOpportunity() {
  const { user, userDoc } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [jobType, setJobType] = useState("full-time");
  const [market, setMarket] = useState("");
  const [format, setFormat] = useState("CHR");
  const [description, setDescription] = useState("");
  const [compensation, setCompensation] = useState("paid");

  const [stations, setStations] = useState([]);
  const [selectedStationId, setSelectedStationId] = useState("");
  const [stationsLoading, setStationsLoading] = useState(true);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchStations() {
      if (!user) return;
      try {
        const q = query(
          collection(db, "stationProfiles"),
          where("ownerUid", "==", user.uid)
        );
        const snap = await getDocs(q);
        let list = snap.docs.map(doc => ({ stationId: doc.id, ...doc.data() }));

        // Include legacy fallback station if exists
        const legacyRef = doc(db, "stationProfiles", user.uid);
        const legacySnap = await getDoc(legacyRef);
        if (legacySnap.exists() && !list.some(s => s.stationId === user.uid)) {
          list.push({ stationId: user.uid, ...legacySnap.data() });
        }

        setStations(list);
        if (list.length > 0) {
          setSelectedStationId(list[0].stationId);
          setMarket(list[0].market || "");
          setFormat(list[0].format || "CHR");
        }
      } catch (err) {
        console.error("Error loading station profiles:", err);
        setError("Failed to load your station profiles.");
      } finally {
        setStationsLoading(false);
      }
    }
    fetchStations();
  }, [user]);

  const handleStationChange = (stationId) => {
    setSelectedStationId(stationId);
    const station = stations.find(s => s.stationId === stationId);
    if (station) {
      setMarket(station.market || "");
      setFormat(station.format || "CHR");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!selectedStationId) {
      setError("Please select a radio station.");
      setLoading(false);
      return;
    }

    if (!title.trim()) {
      setError("Opportunity Title is required.");
      setLoading(false);
      return;
    }

    if (!market.trim()) {
      setError("Market location is required.");
      setLoading(false);
      return;
    }

    if (!description.trim()) {
      setError("Description is required.");
      setLoading(false);
      return;
    }

    const selectedStation = stations.find(s => s.stationId === selectedStationId);
    if (!selectedStation) {
      setError("The selected radio station does not exist.");
      setLoading(false);
      return;
    }

    try {
      const oppData = {
        stationId: selectedStationId,
        stationUid: user.uid,
        stationName: selectedStation.stationName || "Unknown Station",
        callLetters: selectedStation.callLetters || "",
        market: market.trim(),
        format,
        jobType,
        title: title.trim(),
        description: description.trim(),
        compensation,
        status: "active",
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await addDoc(collection(db, "opportunities"), oppData);
      navigate("/dashboard", { state: { successMessage: "Opportunity posted successfully!" } });
    } catch (err) {
      console.error("Error posting opportunity: ", err);
      setError(err.message || "Failed to post opportunity.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <button
        onClick={() => navigate(-1)}
        className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-accent-red transition-colors cursor-pointer"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div className="bg-white border border-gray-150 rounded-2xl shadow-sm overflow-hidden">
        {/* Banner header */}
        <div className="bg-gradient-to-r from-primary-navy to-slate-800 px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 text-accent-red">
              <FileText size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold font-display">Post an Opportunity</h1>
              <p className="text-xs text-slate-300 mt-0.5">Let the DJ community know you are looking for talent.</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="m-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {stationsLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-accent-red"></div>
          </div>
        ) : stations.length === 0 ? (
          <div className="p-8 text-center space-y-4">
            <AlertCircle className="mx-auto h-12 w-12 text-red-550" />
            <h2 className="text-lg font-bold text-primary-navy font-display">No Registered Stations Found</h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              You must register at least one radio station profile under your account before you can list job opportunities.
            </p>
            <div className="pt-2">
              <Link
                to="/profile/edit?action=new"
                className="inline-flex px-4 py-2 bg-accent-red hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-xs"
              >
                Register a Station Profile
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Select Radio Station */}
              <div className="sm:col-span-2">
                <label htmlFor="stationSelect" className="block text-sm font-medium text-gray-700">
                  Select Radio Station
                </label>
                <select
                  id="stationSelect"
                  value={selectedStationId}
                  onChange={(e) => handleStationChange(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                >
                  {stations.map((s) => (
                    <option key={s.stationId} value={s.stationId}>
                      {s.stationName} {s.callLetters ? `(${s.callLetters})` : ""} — {s.market}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div className="sm:col-span-2">
                <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                  Opportunity Title
                </label>
                <input
                  id="title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="e.g. Morning Drive Co-Host, Afternoon Voice Tracker"
                />
              </div>

              {/* Job Type Dropdown */}
              <div>
                <label htmlFor="jobType" className="block text-sm font-medium text-gray-700">
                  Job Type
                </label>
                <select
                  id="jobType"
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                >
                {JOB_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Format Dropdown */}
            <div>
              <label htmlFor="format" className="block text-sm font-medium text-gray-700">
                Format
              </label>
              <select
                id="format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
              >
                {FORMAT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            {/* Market */}
            <div>
              <label htmlFor="market" className="block text-sm font-medium text-gray-700">
                Market / Metro
              </label>
              <input
                id="market"
                type="text"
                required
                value={market}
                onChange={(e) => setMarket(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                placeholder="e.g. Dallas-Fort Worth, Seattle, Remote"
              />
            </div>

            {/* Compensation */}
            <div>
              <label htmlFor="compensation" className="block text-sm font-medium text-gray-700">
                Compensation
              </label>
              <select
                id="compensation"
                value={compensation}
                onChange={(e) => setCompensation(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
              >
                {COMP_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">
              Description (Max 500 Characters)
            </label>
            <textarea
              id="description"
              rows={5}
              maxLength={500}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
              placeholder="Describe the opportunity details, qualifications, schedule requirements, and how to apply..."
            />
            <span className="text-xs text-gray-400 block text-right mt-1">
              {description.length}/500 characters
            </span>
          </div>

          {/* Submit */}
          <div className="border-t border-gray-150 pt-6 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-accent-red hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent-red disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? "Posting..." : "Post Opportunity"}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
