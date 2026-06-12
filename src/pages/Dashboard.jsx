import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { collection, query, where, getDocs, getDoc, doc, updateDoc, deleteDoc, orderBy } from "firebase/firestore";
import { Edit2, CheckCircle2, Trash2, Plus, Calendar, MapPin, DollarSign, X, AlertCircle, Building2, Briefcase, Radio, Eye } from "lucide-react";

const FORMAT_OPTIONS = ["CHR", "Country", "AC", "Rock", "News/Talk", "Sports", "Gospel", "Classic Hits", "Urban", "Other"];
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

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();

  const [stations, setStations] = useState([]);
  const [postings, setPostings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("stations");
  const [successMessage, setSuccessMessage] = useState(location.state?.successMessage || "");
  const [errorMessage, setErrorMessage] = useState("");

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editJobType, setEditJobType] = useState("");
  const [editMarket, setEditMarket] = useState("");
  const [editFormat, setEditFormat] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCompensation, setEditCompensation] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Fetch stations and postings on mount
  const fetchDashboardData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Fetch stations where ownerUid == user.uid
      const qStations = query(
        collection(db, "stationProfiles"),
        where("ownerUid", "==", user.uid)
      );
      const stationsSnap = await getDocs(qStations);
      let stationsList = stationsSnap.docs.map(doc => ({ stationId: doc.id, ...doc.data() }));

      // Fetch legacy station profile if it exists and is not already in the list
      const legacyRef = doc(db, "stationProfiles", user.uid);
      const legacySnap = await getDoc(legacyRef);
      if (legacySnap.exists() && !stationsList.some(s => s.stationId === user.uid)) {
        stationsList.push({ stationId: user.uid, ...legacySnap.data() });
      }
      setStations(stationsList);

      // 2. Fetch postings where stationUid == user.uid
      const qPostings = query(
        collection(db, "opportunities"),
        where("stationUid", "==", user.uid)
      );
      const postingsSnap = await getDocs(qPostings);
      const list = postingsSnap.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => {
          const dateA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const dateB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return dateB - dateA;
        });
      setPostings(list);
    } catch (err) {
      console.error("Error loading dashboard data:", err);
      setErrorMessage("Failed to load dashboard details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  // Automatically open edit modal if routed from Station Profile with editOppId state
  useEffect(() => {
    if (location.state?.editOppId && postings.length > 0) {
      const oppToEdit = postings.find(p => p.id === location.state.editOppId);
      if (oppToEdit) {
        // Clear history state to avoid reopening on refresh/re-render
        window.history.replaceState({}, document.title);
        openEditModal(oppToEdit);
      }
    }
  }, [postings, location.state]);

  // Mark status as filled
  const handleMarkAsFilled = async (id) => {
    setSuccessMessage("");
    setErrorMessage("");
    try {
      await updateDoc(doc(db, "opportunities", id), {
        status: "filled",
        updatedAt: new Date()
      });
      setSuccessMessage("Opportunity status updated to 'Filled'!");
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to update status.");
    }
  };

  // Delete opportunity
  const handleDeleteOpp = async (id) => {
    if (!window.confirm("Are you sure you want to delete this posting? This action cannot be undone.")) return;
    setSuccessMessage("");
    setErrorMessage("");
    try {
      await deleteDoc(doc(db, "opportunities", id));
      setSuccessMessage("Opportunity deleted successfully.");
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to delete posting.");
    }
  };

  // Open Edit Modal
  const openEditModal = (opp) => {
    setEditingOpp(opp);
    setEditTitle(opp.title);
    setEditJobType(opp.jobType);
    setEditMarket(opp.market);
    setEditFormat(opp.format);
    setEditDescription(opp.description);
    setEditCompensation(opp.compensation);
    setEditModalOpen(true);
  };

  // Save Edit
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTitle.trim() || !editMarket.trim() || !editDescription.trim()) {
      setErrorMessage("All fields are required.");
      return;
    }

    setSavingEdit(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await updateDoc(doc(db, "opportunities", editingOpp.id), {
        title: editTitle.trim(),
        jobType: editJobType,
        market: editMarket.trim(),
        format: editFormat,
        description: editDescription.trim(),
        compensation: editCompensation,
        updatedAt: new Date()
      });

      setSuccessMessage("Opportunity updated successfully!");
      setEditModalOpen(false);
      setEditingOpp(null);
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to save changes.");
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete Station Profile and its listings
  const handleDeleteStation = async (stationId) => {
    if (!window.confirm("Are you sure you want to delete this station? All active and filled job postings for this station will be permanently deleted. This action cannot be undone.")) return;

    setSuccessMessage("");
    setErrorMessage("");
    setLoading(true);

    try {
      // 1. Delete private contact email sub-collection document
      await deleteDoc(doc(db, "stationProfiles", stationId, "private", "contact"));

      // 2. Delete public profile document
      await deleteDoc(doc(db, "stationProfiles", stationId));

      // 3. Delete all opportunities associated with this stationId
      const oppsRef = collection(db, "opportunities");
      const qNew = query(oppsRef, where("stationId", "==", stationId));
      const snapNew = await getDocs(qNew);
      for (const d of snapNew.docs) {
        await deleteDoc(d.ref);
      }

      // If legacy station, also delete postings matching stationUid
      if (stationId === user.uid) {
        const qLegacy = query(oppsRef, where("stationUid", "==", user.uid));
        const snapLegacy = await getDocs(qLegacy);
        for (const d of snapLegacy.docs) {
          await deleteDoc(d.ref);
        }
      }

      // 4. Update profileComplete if no stations left
      const remainingStations = stations.filter(s => s.stationId !== stationId);
      if (remainingStations.length === 0) {
        await updateDoc(doc(db, "users", user.uid), {
          profileComplete: false
        });
      }

      setSuccessMessage("Station and its listings deleted successfully.");
      await fetchDashboardData();
    } catch (err) {
      console.error("Error deleting station:", err);
      setErrorMessage("Failed to delete station: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "active":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">Active</span>;
      case "filled":
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">Filled</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">Closed</span>;
    }
  };

  const activeCount = postings.filter(p => p.status === "active").length;

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-6">
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-primary-navy font-display">Station Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Manage your radio stations and list job opportunities.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/profile/edit?action=new"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-gray-350 hover:border-primary-navy text-primary-navy bg-white hover:bg-slate-50 rounded-xl text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Building2 size={16} />
            Add Station
          </Link>
          <Link
            to="/post-opportunity"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-accent-red hover:bg-red-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Plus size={16} />
            Post Opportunity
          </Link>
        </div>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="bg-green-50 border border-green-250 text-green-800 px-4 py-3 rounded-xl flex items-center justify-between">
          <span className="text-sm font-semibold">{successMessage}</span>
          <button onClick={() => setSuccessMessage("")} className="text-green-500 hover:text-green-700 cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center justify-between">
          <span className="text-sm font-semibold flex items-center gap-1.5"><AlertCircle size={16} /> {errorMessage}</span>
          <button onClick={() => setErrorMessage("")} className="text-red-500 hover:text-red-700 cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab("stations")}
          className={`py-3 px-6 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "stations"
              ? "border-accent-red text-accent-red"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          <Building2 size={16} />
          My Stations ({stations.length})
        </button>
        <button
          onClick={() => setActiveTab("postings")}
          className={`py-3 px-6 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "postings"
              ? "border-accent-red text-accent-red"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          <Briefcase size={16} />
          Job Opportunities ({postings.length})
        </button>
      </div>

      {/* Tab: Stations */}
      {activeTab === "stations" && (
        <div>
          {loading ? (
            <div className="flex items-center justify-center min-h-[30vh]">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-accent-red"></div>
            </div>
          ) : stations.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {stations.map((station) => (
                <div
                  key={station.stationId}
                  className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-xs hover:border-accent-red hover:shadow transition-all duration-200 flex flex-col justify-between"
                >
                  <div className="p-5 space-y-4">
                    {/* Logo and Station details */}
                    <div className="flex items-center gap-3.5">
                      <div className="h-14 w-14 rounded-xl bg-slate-50 border border-gray-200 overflow-hidden flex items-center justify-center text-primary-navy font-bold text-sm flex-shrink-0">
                        {station.logo ? (
                          <img src={station.logo} alt={station.stationName} className="h-full w-full object-cover" />
                        ) : (
                          <Building2 className="h-7 w-7 text-gray-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-primary-navy truncate">{station.stationName}</h3>
                        {station.callLetters && (
                          <span className="text-xs font-semibold text-gray-400 uppercase">
                            {station.callLetters}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bio snippet */}
                    <p className="text-gray-650 text-sm line-clamp-2 leading-relaxed">
                      {station.about || "No details provided yet."}
                    </p>

                    {/* Metadata tags */}
                    <div className="space-y-2.5 pt-2.5 text-xs text-gray-500 border-t border-gray-50">
                      <div className="flex items-center gap-2 truncate">
                        <MapPin size={14} className="text-accent-red flex-shrink-0" />
                        <span className="truncate"><strong>Market:</strong> {station.market}</span>
                      </div>
                      <div className="flex items-center gap-2 truncate">
                        <Radio size={14} className="text-accent-red flex-shrink-0" />
                        <span className="truncate"><strong>Format:</strong> {station.format}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="border-t border-gray-100 p-4 bg-gray-50/50 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleDeleteStation(station.stationId)}
                      className="p-2 border border-transparent hover:border-red-200 text-red-500 hover:bg-red-50/70 rounded-lg transition-colors cursor-pointer"
                      title="Delete Station"
                    >
                      <Trash2 size={16} />
                    </button>
                    <div className="flex gap-2">
                      <Link
                        to={`/profile/edit?stationId=${station.stationId}`}
                        className="px-3 py-1.5 border border-gray-300 hover:border-primary-navy rounded-lg text-xs font-semibold shadow-xs bg-white text-gray-700 hover:text-primary-navy transition-colors flex items-center gap-1"
                      >
                        <Edit2 size={12} />
                        Edit
                      </Link>
                      <Link
                        to={`/stations/${station.stationId}`}
                        className="px-3 py-1.5 bg-primary-navy hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors flex items-center gap-1"
                      >
                        <Eye size={12} />
                        View
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white border border-gray-150 rounded-2xl shadow-sm text-gray-400">
              <Building2 size={48} className="mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold">You have not added any stations yet.</p>
              <Link to="/profile/edit?action=new" className="mt-3 text-xs text-accent-red hover:underline font-bold inline-block">
                Add your first station profile now
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Tab: Job Postings */}
      {activeTab === "postings" && (
        <div className="space-y-6">
          {/* Analytics stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Postings</span>
              <div className="text-3xl font-bold font-display text-primary-navy mt-1">{activeCount}</div>
            </div>
            <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Postings</span>
              <div className="text-3xl font-bold font-display text-primary-navy mt-1">{postings.length}</div>
            </div>
            <div className="bg-white border border-gray-150 rounded-2xl p-5 shadow-xs">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Filled Listings</span>
              <div className="text-3xl font-bold font-display text-primary-navy mt-1">
                {postings.filter(p => p.status === "filled").length}
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-150 rounded-2xl shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center min-h-[30vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-accent-red"></div>
              </div>
            ) : postings.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-150">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest font-display">Title & Info</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest font-display">Date Posted</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest font-display">Status</th>
                      <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-widest font-display">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150 bg-white">
                    {postings.map((opp) => (
                      <tr key={opp.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-bold text-primary-navy flex items-center gap-2">
                              <span>{opp.title}</span>
                              <span className="text-[10px] text-gray-400 font-semibold px-1.5 py-0.5 bg-gray-100 rounded">
                                {opp.stationName}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                              <span className="capitalize">{opp.jobType.replace("-", " ")}</span>
                              <span>&bull;</span>
                              <span>{opp.format}</span>
                              <span>&bull;</span>
                              <span>{opp.market}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-400">
                          <span className="flex items-center gap-1">
                            <Calendar size={12} />
                            {new Date(opp.createdAt.toMillis()).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(opp.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end gap-3.5">
                            {opp.status === "active" && (
                              <button
                                onClick={() => handleMarkAsFilled(opp.id)}
                                title="Mark as Filled"
                                className="text-green-600 hover:text-green-800 transition-colors cursor-pointer"
                              >
                                <CheckCircle2 size={18} />
                              </button>
                            )}
                            <button
                              onClick={() => openEditModal(opp)}
                              title="Edit Posting"
                              className="text-primary-navy hover:text-accent-red transition-colors cursor-pointer"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => handleDeleteOpp(opp.id)}
                              title="Delete Posting"
                              className="text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Briefcase className="mx-auto text-gray-300 mb-2 h-12 w-12" />
                <p className="text-sm font-semibold">You have not posted any opportunities yet.</p>
                <Link to="/post-opportunity" className="mt-3 text-xs text-accent-red hover:underline font-bold inline-block">
                  Post your first opening now
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Opportunity Modal */}
      {editModalOpen && editingOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden border border-gray-150">
            <div className="bg-gradient-to-r from-primary-navy to-slate-800 px-6 py-4 text-white flex justify-between items-center">
              <h3 className="text-lg font-bold font-display">Edit Opportunity</h3>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-300 hover:text-white cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Title */}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700">Opportunity Title</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  />
                </div>

                {/* Job Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Job Type</label>
                  <select
                    value={editJobType}
                    onChange={(e) => setEditJobType(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                  >
                    {JOB_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                {/* Format */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Format</label>
                  <select
                    value={editFormat}
                    onChange={(e) => setEditFormat(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                  >
                    {FORMAT_OPTIONS.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                {/* Market */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Market / Metro</label>
                  <input
                    type="text"
                    required
                    value={editMarket}
                    onChange={(e) => setEditMarket(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  />
                </div>

                {/* Compensation */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Compensation</label>
                  <select
                    value={editCompensation}
                    onChange={(e) => setEditCompensation(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                  >
                    {COMP_OPTIONS.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700">Description (Max 500 Characters)</label>
                <textarea
                  rows={4}
                  maxLength={500}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                />
                <span className="text-xs text-gray-400 block text-right mt-1">
                  {editDescription.length}/500 characters
                </span>
              </div>

              {/* Footer */}
              <div className="border-t border-gray-150 pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 bg-accent-red hover:bg-red-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
