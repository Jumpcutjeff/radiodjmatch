import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { db } from "../firebase";
import { collection, getDocs, doc, deleteDoc, updateDoc, writeBatch, query, where } from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useAuth } from "../context/AuthContext";
import { 
  Users, 
  Building2, 
  Briefcase, 
  Eye, 
  Edit, 
  Trash2, 
  ShieldAlert, 
  Search, 
  MapPin, 
  Radio, 
  DollarSign, 
  Calendar,
  AlertTriangle,
  X,
  Mail,
  ExternalLink,
  ShieldCheck
} from "lucide-react";

export default function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [djs, setDjs] = useState([]);
  const [stations, setStations] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [activeTab, setActiveTab] = useState("djs");
  const [searchTerm, setSearchTerm] = useState("");

  // Modals state
  const [deleteConfirmUser, setDeleteConfirmUser] = useState(null); // { uid, name, type }
  const [editOpp, setEditOpp] = useState(null); // opp object to edit
  const [oppEditLoading, setOppEditLoading] = useState(false);

  // Fetch all directories data
  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      // 1. DJs Profiles
      const djsSnap = await getDocs(collection(db, "djProfiles"));
      const djsList = djsSnap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
      setDjs(djsList);

      // 2. Stations Profiles
      const stationsSnap = await getDocs(collection(db, "stationProfiles"));
      const stationsList = stationsSnap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
      setStations(stationsList);

      // 3. Opportunities Postings
      const oppsSnap = await getDocs(collection(db, "opportunities"));
      const oppsList = oppsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort newest first
      oppsList.sort((a, b) => {
        const dateA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const dateB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return dateB - dateA;
      });
      setOpportunities(oppsList);

    } catch (err) {
      console.error("Error fetching admin data: ", err);
      setError("Failed to retrieve directory listings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    fetchData();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto text-center py-16">
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-8 rounded-2xl shadow-sm space-y-4">
          <ShieldAlert className="h-12 w-12 text-red-500 mx-auto" />
          <h2 className="text-xl font-bold font-display">403 - Access Denied</h2>
          <p className="text-sm text-gray-500">
            You do not have administrative access permissions to view this dashboard.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex px-4 py-2 bg-primary-navy hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // --- Deletion Handlers ---

  // 1. Delete Opportunity Posting
  const handleDeleteOpportunity = async (oppId) => {
    if (!window.confirm("Are you sure you want to permanently delete this job opportunity? This action cannot be undone.")) {
      return;
    }
    try {
      await deleteDoc(doc(db, "opportunities", oppId));
      setOpportunities(opportunities.filter(o => o.id !== oppId));
      showSuccessBanner("Opportunity posting successfully deleted.");
    } catch (err) {
      console.error(err);
      setError("Failed to delete the opportunity.");
    }
  };

  // 2. Delete Profile Only (Keep Login)
  const handleDeleteProfileOnly = async () => {
    if (!deleteConfirmUser) return;
    const { uid, name, type } = deleteConfirmUser;
    
    try {
      setLoading(true);
      const isDJ = type === "dj";

      if (isDJ) {
        const profileCollection = "djProfiles";
        // 1. Delete private email sub-collection document
        await deleteDoc(doc(db, profileCollection, uid, "private", "contact"));
        // 2. Delete public profile details
        await deleteDoc(doc(db, profileCollection, uid));
        // 3. Reset profile completion status
        await updateDoc(doc(db, "users", uid), {
          profileComplete: false
        });
      } else {
        const targetStationId = uid;
        const stationDoc = stations.find(s => s.uid === targetStationId);
        const ownerUid = (stationDoc && stationDoc.ownerUid) ? stationDoc.ownerUid : targetStationId;

        // 1. Delete private contact details
        await deleteDoc(doc(db, "stationProfiles", targetStationId, "private", "contact"));
        
        // 2. Delete station profile document
        await deleteDoc(doc(db, "stationProfiles", targetStationId));

        // 3. Delete all opportunities posted under this station profile
        const oppsRef = collection(db, "opportunities");
        
        const qNew = query(oppsRef, where("stationId", "==", targetStationId));
        const newSnap = await getDocs(qNew);
        const batch = writeBatch(db);
        newSnap.forEach((doc) => {
          batch.delete(doc.ref);
        });

        // Legacy fallback
        if (targetStationId === ownerUid) {
          const qLegacy = query(oppsRef, where("stationUid", "==", ownerUid));
          const legacySnap = await getDocs(qLegacy);
          legacySnap.forEach((doc) => {
            batch.delete(doc.ref);
          });
        }
        await batch.commit();

        // 4. Reset owner profileComplete if no stations left
        const qRemaining = query(collection(db, "stationProfiles"), where("ownerUid", "==", ownerUid));
        const remainingSnap = await getDocs(qRemaining);
        const remainingCount = remainingSnap.docs.filter(d => d.id !== targetStationId).length;
        if (remainingCount === 0) {
          await updateDoc(doc(db, "users", ownerUid), {
            profileComplete: false
          });
        }

        // Update local opportunities list
        setOpportunities(opportunities.filter(o => o.stationId !== targetStationId && o.stationUid !== ownerUid));
      }

      // Reload directories
      await fetchData();
      setDeleteConfirmUser(null);
      showSuccessBanner(`Successfully deleted ${name}'s public profile (Auth login remains active).`);
    } catch (err) {
      console.error(err);
      setError("Failed to delete user profile.");
      setLoading(false);
    }
  };

  // 3. Delete Account (Full Scrub via Admin SDK callable function)
  const handleDeleteAccountFull = async () => {
    if (!deleteConfirmUser) return;
    const { uid, name } = deleteConfirmUser;

    try {
      setLoading(true);
      const functions = getFunctions();
      const adminDeleteAuthAccount = httpsCallable(functions, "adminDeleteAuthAccount");
      
      // Call Cloud Function to delete Auth account (triggers Firestore automatic scrub)
      await adminDeleteAuthAccount({ targetUid: uid });

      // Reload directories
      await fetchData();
      setDeleteConfirmUser(null);
      showSuccessBanner(`Permanently deleted Auth account and all metadata for ${name}.`);
    } catch (err) {
      console.error(err);
      setError("Failed to perform complete account deletion scrub.");
      setLoading(false);
    }
  };

  // --- Opportunity Edit Handler ---
  const handleSaveOppEdit = async (e) => {
    e.preventDefault();
    if (!editOpp) return;
    setOppEditLoading(true);
    
    try {
      const oppRef = doc(db, "opportunities", editOpp.id);
      await updateDoc(oppRef, {
        title: editOpp.title.trim(),
        format: editOpp.format,
        jobType: editOpp.jobType,
        compensation: editOpp.compensation,
        market: editOpp.market.trim(),
        description: editOpp.description.trim()
      });

      // Update state
      setOpportunities(opportunities.map(o => o.id === editOpp.id ? { ...o, ...editOpp } : o));
      setEditOpp(null);
      showSuccessBanner("Opportunity details successfully updated.");
    } catch (err) {
      console.error(err);
      setError("Failed to update opportunity details.");
    } finally {
      setOppEditLoading(false);
    }
  };

  const showSuccessBanner = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 4000);
  };

  const getJobTypeLabel = (type) => {
    return type?.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  // Filter listings based on tab & search query
  const filteredDjs = djs.filter(dj => 
    dj.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (dj.location && dj.location.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredStations = stations.filter(s => 
    s.stationName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (s.callLetters && s.callLetters.toLowerCase().includes(searchTerm.toLowerCase())) || 
    (s.market && s.market.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredOpps = opportunities.filter(o => 
    o.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    o.stationName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    o.market.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-primary-navy font-display flex items-center gap-2">
            <ShieldCheck size={28} className="text-accent-red" />
            <span>Admin Console</span>
          </h1>
          <p className="text-gray-500 text-sm mt-1">Manage users, profiles, and job listings on RadioDJ Match.</p>
        </div>
      </div>

      {/* Success/Error Alerts */}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-green-600 flex-shrink-0" />
          <p className="text-sm font-semibold">{success}</p>
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-start gap-2.5">
          <ShieldAlert className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      {/* Main Container */}
      <div className="bg-white border border-gray-150 rounded-2xl shadow-sm overflow-hidden">
        
        {/* Navigation Tabs & Search */}
        <div className="border-b border-gray-150 bg-gray-50/50 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex bg-gray-150 rounded-xl p-1 max-w-xs w-full">
            <button
              onClick={() => { setActiveTab("djs"); setSearchTerm(""); }}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "djs" ? "bg-white text-primary-navy shadow-xs" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Users size={14} />
              DJs ({djs.length})
            </button>
            <button
              onClick={() => { setActiveTab("stations"); setSearchTerm(""); }}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "stations" ? "bg-white text-primary-navy shadow-xs" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Building2 size={14} />
              Stations ({stations.length})
            </button>
            <button
              onClick={() => { setActiveTab("opps"); setSearchTerm(""); }}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "opps" ? "bg-white text-primary-navy shadow-xs" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Briefcase size={14} />
              Jobs ({opportunities.length})
            </button>
          </div>

          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder={
                activeTab === "djs" ? "Search DJ name or location..." :
                activeTab === "stations" ? "Search station call letters or market..." :
                "Search jobs, stations, or markets..."
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-xs bg-white"
            />
          </div>
        </div>

        {/* Content Lists */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-accent-red"></div>
            </div>
          ) : (
            <>
              {/* TAB 1: DJs LIST */}
              {activeTab === "djs" && (
                <table className="min-w-full divide-y divide-gray-150 text-left">
                  <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                    <tr>
                      <th className="px-6 py-3.5">DJ Info</th>
                      <th className="px-6 py-3.5">Location</th>
                      <th className="px-6 py-3.5">Formats</th>
                      <th className="px-6 py-3.5">Availability</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                    {filteredDjs.length > 0 ? (
                      filteredDjs.map((dj) => (
                        <tr key={dj.uid} className="hover:bg-slate-50/50">
                          <td className="px-6 py-4 flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-gray-50 border border-gray-150 overflow-hidden flex-shrink-0 flex items-center justify-center font-bold text-primary-navy">
                              {dj.photo ? (
                                <img src={dj.photo} alt={dj.name} className="h-full w-full object-cover" />
                              ) : (
                                dj.name[0].toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-primary-navy">{dj.name}</div>
                              <div className="text-[10px] text-gray-400">UID: {dj.uid.slice(0, 8)}...</div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="flex items-center gap-1">
                              <MapPin size={12} className="text-gray-400" />
                              {dj.location || dj.markets?.[0] || "None"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {dj.formats?.map(f => (
                                <span key={f} className="px-1.5 py-0.5 rounded bg-red-50 text-accent-red text-[10px] font-semibold">{f}</span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 capitalize">{dj.availability?.replace("-", " ")}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                to={`/djs/${dj.uid}`}
                                title="View public profile"
                                className="p-1.5 hover:bg-gray-100 text-gray-600 hover:text-accent-red rounded-lg transition-colors"
                              >
                                <Eye size={14} />
                              </Link>
                              <Link
                                to={`/profile/edit?uid=${dj.uid}`}
                                title="Edit profile"
                                className="p-1.5 hover:bg-gray-100 text-gray-600 hover:text-blue-600 rounded-lg transition-colors"
                              >
                                <Edit size={14} />
                              </Link>
                              <button
                                onClick={() => setDeleteConfirmUser({ uid: dj.uid, name: dj.name, type: "dj" })}
                                title="Delete user"
                                className="p-1.5 hover:bg-red-50 text-gray-600 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-400 italic">
                          No DJs found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {/* TAB 2: STATIONS LIST */}
              {activeTab === "stations" && (
                <table className="min-w-full divide-y divide-gray-150 text-left">
                  <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                    <tr>
                      <th className="px-6 py-3.5">Station</th>
                      <th className="px-6 py-3.5">Call Letters</th>
                      <th className="px-6 py-3.5">Market</th>
                      <th className="px-6 py-3.5">Format</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                    {filteredStations.length > 0 ? (
                      filteredStations.map((station) => (
                        <tr key={station.uid} className="hover:bg-slate-50/50">
                          <td className="px-6 py-4 flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-gray-50 border border-gray-150 overflow-hidden flex-shrink-0 flex items-center justify-center font-bold text-primary-navy">
                              {station.logo ? (
                                <img src={station.logo} alt={station.stationName} className="h-full w-full object-cover" />
                              ) : (
                                <Building2 size={16} className="text-gray-400" />
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-primary-navy">{station.stationName}</div>
                              <div className="text-[10px] text-gray-400">UID: {station.uid.slice(0, 8)}...</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-semibold">{station.callLetters || "—"}</td>
                          <td className="px-6 py-4">
                            <span className="flex items-center gap-1">
                              <MapPin size={12} className="text-gray-400" />
                              {station.market}
                            </span>
                          </td>
                          <td className="px-6 py-4">{station.format}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                to={`/stations/${station.uid}`}
                                title="View public profile"
                                className="p-1.5 hover:bg-gray-100 text-gray-600 hover:text-accent-red rounded-lg transition-colors"
                              >
                                <Eye size={14} />
                              </Link>
                              <Link
                                to={`/profile/edit?stationId=${station.uid}&uid=${station.ownerUid || station.uid}`}
                                title="Edit profile"
                                className="p-1.5 hover:bg-gray-100 text-gray-600 hover:text-blue-600 rounded-lg transition-colors"
                              >
                                <Edit size={14} />
                              </Link>
                              <button
                                onClick={() => setDeleteConfirmUser({ uid: station.uid, name: station.stationName, type: "station" })}
                                title="Delete user"
                                className="p-1.5 hover:bg-red-50 text-gray-600 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-400 italic">
                          No Radio Stations found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {/* TAB 3: JOBS LIST */}
              {activeTab === "opps" && (
                <table className="min-w-full divide-y divide-gray-150 text-left">
                  <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                    <tr>
                      <th className="px-6 py-3.5">Job Title</th>
                      <th className="px-6 py-3.5">Station Name</th>
                      <th className="px-6 py-3.5">Type & Format</th>
                      <th className="px-6 py-3.5">Compensation</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                    {filteredOpps.length > 0 ? (
                      filteredOpps.map((opp) => (
                        <tr key={opp.id} className="hover:bg-slate-50/50">
                          <td className="px-6 py-4">
                            <div className="font-bold text-primary-navy">{opp.title}</div>
                            <div className="text-[10px] text-gray-400">Market: {opp.market}</div>
                          </td>
                          <td className="px-6 py-4">
                            <Link to={`/stations/${opp.stationUid}`} className="font-medium text-accent-red hover:underline flex items-center gap-1">
                              {opp.stationName}
                              <ExternalLink size={10} />
                            </Link>
                          </td>
                          <td className="px-6 py-4 space-y-0.5">
                            <div className="font-semibold text-primary-navy">{getJobTypeLabel(opp.jobType)}</div>
                            <div className="text-[10px] text-gray-400">Format: {opp.format}</div>
                          </td>
                          <td className="px-6 py-4 capitalize">{opp.compensation}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setEditOpp(opp)}
                                title="Edit job details"
                                className="p-1.5 hover:bg-gray-100 text-gray-600 hover:text-blue-600 rounded-lg transition-colors cursor-pointer"
                              >
                                <Edit size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteOpportunity(opp.id)}
                                title="Delete job listing"
                                className="p-1.5 hover:bg-red-50 text-gray-600 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-400 italic">
                          No open opportunities listings found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>

      {/* MODAL 1: USER DELETION OPTIONS (PROMPTS BOTH OPTIONS) */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="absolute inset-0" onClick={() => setDeleteConfirmUser(null)}></div>
          <div className="relative bg-white rounded-2xl max-w-md w-full shadow-2xl p-6 border border-gray-150 z-10">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-full bg-red-50 flex items-center justify-center text-red-500 flex-shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-primary-navy font-display">Delete {deleteConfirmUser.name}?</h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  How would you like to handle deleting this {deleteConfirmUser.type === "dj" ? "DJ" : "Station"} profile? Choose from the options below:
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {/* Option A: Delete Profile Only */}
              <button
                onClick={handleDeleteProfileOnly}
                className="w-full text-left p-3.5 border border-gray-250 hover:border-accent-red hover:bg-red-50/20 rounded-xl transition-all cursor-pointer group"
              >
                <div className="font-semibold text-xs text-primary-navy group-hover:text-accent-red">1. Delete Profile Details (Keep Login)</div>
                <div className="text-[10px] text-gray-400 mt-1">
                  Permanently deletes their directory profile, private contact records, and active job postings (if station). Their Auth user account remains active, letting them recreate a profile later if they log in.
                </div>
              </button>

              {/* Option B: Delete Account (Full Scrub) */}
              <button
                onClick={handleDeleteAccountFull}
                className="w-full text-left p-3.5 border border-red-200 bg-red-50/10 hover:border-red-500 hover:bg-red-50/50 rounded-xl transition-all cursor-pointer group"
              >
                <div className="font-semibold text-xs text-red-700">2. Delete Auth Account (Complete Scrub)</div>
                <div className="text-[10px] text-red-500/80 mt-1">
                  Wipes the user credentials from Firebase Auth completely. This triggers our background Cloud Function, scrubbing their entire database existence (profile, private contact, and postings).
                </div>
              </button>
            </div>

            <div className="mt-5 pt-3 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setDeleteConfirmUser(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-250 text-gray-800 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT OPPORTUNITY INLINE */}
      {editOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="absolute inset-0" onClick={() => setEditOpp(null)}></div>
          <div className="relative bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-gray-150 z-10">
            <div className="bg-gradient-to-r from-primary-navy to-slate-800 px-6 py-4 text-white flex justify-between items-center">
              <h3 className="text-lg font-bold font-display flex items-center gap-2">
                <Briefcase size={18} className="text-accent-red" />
                <span>Edit Opportunity (Admin)</span>
              </h3>
              <button onClick={() => setEditOpp(null)} className="text-slate-350 hover:text-white cursor-pointer transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveOppEdit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-700">Opportunity Title</label>
                  <input
                    type="text"
                    required
                    value={editOpp.title}
                    onChange={(e) => setEditOpp({ ...editOpp, title: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-xs bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700">Job Type</label>
                  <select
                    value={editOpp.jobType}
                    onChange={(e) => setEditOpp({ ...editOpp, jobType: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-xs bg-white"
                  >
                    <option value="full-time">Full-Time</option>
                    <option value="part-time">Part-Time</option>
                    <option value="voice-tracking">Voice Tracking</option>
                    <option value="imaging">Imaging</option>
                    <option value="fill-in">Fill-In</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700">Format</label>
                  <select
                    value={editOpp.format}
                    onChange={(e) => setEditOpp({ ...editOpp, format: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-xs bg-white"
                  >
                    <option value="CHR">CHR</option>
                    <option value="Country">Country</option>
                    <option value="AC">AC</option>
                    <option value="Rock">Rock</option>
                    <option value="News/Talk">News/Talk</option>
                    <option value="Sports">Sports</option>
                    <option value="Gospel">Gospel</option>
                    <option value="Classic Hits">Classic Hits</option>
                    <option value="Urban">Urban</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700">Compensation</label>
                  <select
                    value={editOpp.compensation}
                    onChange={(e) => setEditOpp({ ...editOpp, compensation: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-xs bg-white"
                  >
                    <option value="paid">Paid</option>
                    <option value="negotiable">Negotiable</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="undisclosed">Undisclosed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700">Metro / Market</label>
                  <input
                    type="text"
                    required
                    value={editOpp.market}
                    onChange={(e) => setEditOpp({ ...editOpp, market: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-xs bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={4}
                  required
                  value={editOpp.description}
                  onChange={(e) => setEditOpp({ ...editOpp, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-xs leading-relaxed bg-white"
                />
              </div>

              <div className="border-t border-gray-100 pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditOpp(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-250 text-gray-800 rounded-lg text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={oppEditLoading}
                  className="px-4 py-2 bg-accent-red hover:bg-red-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {oppEditLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
