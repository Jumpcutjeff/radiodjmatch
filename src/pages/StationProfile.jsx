import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { db } from "../firebase";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import AdSlot from "../components/AdSlot";
import ContactModal from "../components/ContactModal";
import { Building2, MapPin, Radio, Globe, Mail, ChevronLeft, Briefcase, Edit, X } from "lucide-react";

export default function StationProfile() {
  const { stationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [selectedOpp, setSelectedOpp] = useState(null);
  const [oppDetailsModalOpen, setOppDetailsModalOpen] = useState(false);
  const [contactOppTitle, setContactOppTitle] = useState(null);

  const isOwner = user && (stationId === user.uid || (profile && profile.ownerUid === user.uid));

  const handleViewOppClick = (opp) => {
    setSelectedOpp(opp);
    setOppDetailsModalOpen(true);
  };

  useEffect(() => {
    async function fetchStationData() {
      if (!stationId) return;

      try {
        // 1. Fetch Station Profile
        const docRef = doc(db, "stationProfiles", stationId);
        const docSnap = await getDoc(docRef);

        let profileData = null;
        if (docSnap.exists()) {
          profileData = docSnap.data();
          setProfile(profileData);
        } else {
          setError("This Radio Station Profile does not exist or hasn't been created yet.");
          setLoading(false);
          return;
        }

        // 2. Fetch Station's Active Opportunities
        const oppsRef = collection(db, "opportunities");
        const qNew = query(oppsRef, where("stationId", "==", stationId), where("status", "==", "active"));
        
        let snaps = [await getDocs(qNew)];
        
        // If this is a legacy station (document ID is owner's uid)
        const isLegacyId = !profileData.ownerUid || profileData.ownerUid === stationId;
        if (isLegacyId) {
          const qLegacy = query(oppsRef, where("stationUid", "==", stationId), where("status", "==", "active"));
          snaps.push(await getDocs(qLegacy));
        }

        const mergedMap = new Map();
        snaps.forEach(snap => {
          snap.docs.forEach(doc => {
            mergedMap.set(doc.id, { id: doc.id, ...doc.data() });
          });
        });

        const oppsList = Array.from(mergedMap.values())
          .sort((a, b) => {
            const dateA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
            const dateB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
            return dateB - dateA;
          });
        setOpportunities(oppsList);

      } catch (err) {
        console.error("Error fetching station data: ", err);
        setError("Failed to fetch Radio Station details.");
      } finally {
        setLoading(false);
      }
    }

    fetchStationData();
  }, [stationId]);

  const handleContactClick = () => {
    setContactOppTitle(null);
    if (profile?.websiteContactUrl) {
      window.open(profile.websiteContactUrl, "_blank", "noopener,noreferrer");
    } else {
      setContactModalOpen(true);
    }
  };

  const getJobTypeLabel = (type) => {
    return type?.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-accent-red"></div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-md mx-auto text-center py-12">
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-8 rounded-2xl shadow-sm">
          <h2 className="text-xl font-bold font-display mb-2">Station Not Found</h2>
          <p className="text-sm text-gray-500 mb-6">{error || "Could not load profile details."}</p>
          <Link
            to="/stations"
            className="inline-flex items-center gap-1 text-sm font-semibold text-accent-red hover:underline"
          >
            <ChevronLeft size={16} /> Back to Station Directory
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Link
        to="/stations"
        className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-accent-red transition-colors"
      >
        <ChevronLeft size={16} /> Back to Station Directory
      </Link>

      {/* Main Profile Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Station Information */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-gray-150 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* Logo */}
              <div className="h-20 w-20 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center text-primary-navy font-bold text-xl overflow-hidden flex-shrink-0">
                {profile.logo ? (
                  <img src={profile.logo} alt={profile.stationName} className="h-full w-full object-cover" />
                ) : (
                  <Building2 className="h-10 w-10 text-gray-400" />
                )}
              </div>
              <div className="text-center sm:text-left space-y-1">
                <h1 className="text-2xl font-bold text-primary-navy font-display flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span>{profile.stationName}</span>
                  {profile.callLetters && (
                    <span className="text-sm font-semibold px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                      {profile.callLetters}
                    </span>
                  )}
                  {isOwner && (
                    <Link
                      to={`/profile/edit?stationId=${stationId}`}
                      className="inline-flex items-center gap-1 px-3 py-1 border border-gray-300 hover:border-accent-red hover:text-accent-red rounded-lg text-xs font-semibold transition-colors cursor-pointer text-gray-500 bg-white"
                    >
                      <Edit size={12} />
                      Edit Profile
                    </Link>
                  )}
                </h1>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <MapPin size={14} className="text-accent-red" />
                    {profile.market}
                  </span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1">
                    <Radio size={14} className="text-accent-red" />
                    Format: {profile.format}
                  </span>
                </div>
              </div>
            </div>

            {/* About Text */}
            <div className="border-t border-gray-100 pt-6">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3 font-display">About the Station</h2>
              <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                {profile.about || "No station description provided."}
              </p>
            </div>

            {/* Contact Action */}
            <div className="border-t border-gray-100 pt-6 flex flex-wrap gap-4">
              <button
                onClick={handleContactClick}
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-navy hover:bg-slate-800 text-white rounded-xl font-semibold text-sm shadow transition-colors cursor-pointer"
              >
                {profile.websiteContactUrl ? (
                  <>
                    <Globe size={16} /> Visit Station Website
                  </>
                ) : (
                  <>
                    <Mail size={16} /> Contact Station Directly
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Active Postings List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold font-display text-primary-navy flex items-center gap-2">
                <Briefcase size={20} className="text-accent-red" />
                <span>Active Opportunities ({opportunities.length})</span>
              </h2>
              {isOwner && (
                <Link
                  to="/dashboard"
                  className="text-xs font-semibold text-accent-red hover:underline flex items-center gap-1"
                >
                  Manage Opportunities &rarr;
                </Link>
              )}
            </div>

            {opportunities.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {opportunities.map((opp) => (
                  <div
                    key={opp.id}
                    className="bg-white border border-gray-150 p-6 rounded-2xl hover:border-accent-red hover:shadow-xs transition-all duration-200"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3
                          onClick={() => handleViewOppClick(opp)}
                          className="text-base font-bold text-primary-navy hover:text-accent-red transition-colors cursor-pointer"
                        >
                          {opp.title}
                        </h3>
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-accent-red uppercase tracking-wider">
                        {getJobTypeLabel(opp.jobType)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 mb-4">
                      <span><strong>Format:</strong> {opp.format}</span>
                      <span>&bull;</span>
                      <span><strong>Comp:</strong> <span className="capitalize">{opp.compensation}</span></span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-gray-400 mt-2">
                      <span>
                        Posted {new Date(opp.createdAt.toMillis()).toLocaleDateString()}
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleViewOppClick(opp)}
                          className="inline-flex items-center px-3 py-1.5 border border-gray-300 hover:border-accent-red hover:text-accent-red text-gray-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer bg-white"
                        >
                          View Details
                        </button>
                        {isOwner && (
                          <button
                            onClick={() => navigate("/dashboard", { state: { editOppId: opp.id } })}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-accent-red hover:text-red-700 transition-colors cursor-pointer bg-red-50 hover:bg-red-100/70 px-2 py-1 rounded"
                          >
                            <Edit size={10} />
                            Edit / Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white border border-gray-150 p-8 rounded-2xl text-center text-gray-400 text-sm">
                No active job opportunities listed at this time.
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Column: Sidebar & Ad Slots */}
        <div className="space-y-6">
          <AdSlot size="medium-rectangle" />
        </div>

      </div>

      <ContactModal
        isOpen={contactModalOpen}
        onClose={() => {
          setContactModalOpen(false);
          setContactOppTitle(null);
        }}
        recipientUid={profile.ownerUid || stationId}
        recipientStationId={stationId}
        recipientType="station"
        recipientName={profile.stationName}
        opportunityTitle={contactOppTitle}
      />

      {/* Opportunity Details Modal */}
      {oppDetailsModalOpen && selectedOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="absolute inset-0" onClick={() => setOppDetailsModalOpen(false)}></div>

          <div className="relative bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-gray-150 z-10 transition-all duration-200">
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-navy to-slate-800 px-6 py-4 text-white flex justify-between items-center">
              <h3 className="text-lg font-bold font-display flex items-center gap-2">
                <Briefcase size={18} className="text-accent-red" />
                <span>Job Opportunity Details</span>
              </h3>
              <button
                onClick={() => setOppDetailsModalOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer transition-colors"
              >
                <X size={22} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  {profile.stationName} {profile.callLetters && `(${profile.callLetters})`}
                </span>
                <h4 className="text-xl font-bold text-primary-navy mt-0.5">{selectedOpp.title}</h4>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-4 rounded-xl border border-gray-150 text-xs">
                <div>
                  <span className="block text-gray-400 font-medium">Job Type</span>
                  <span className="font-semibold text-primary-navy uppercase tracking-wider">
                    {getJobTypeLabel(selectedOpp.jobType)}
                  </span>
                </div>
                <div>
                  <span className="block text-gray-400 font-medium">Format</span>
                  <span className="font-semibold text-primary-navy">{selectedOpp.format}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-medium">Compensation</span>
                  <span className="font-semibold text-primary-navy capitalize">{selectedOpp.compensation}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-medium">Location / Market</span>
                  <span className="font-semibold text-primary-navy">{selectedOpp.market || profile.market}</span>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-widest font-display">Job Description</h5>
                <div className="max-h-60 overflow-y-auto pr-1">
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {selectedOpp.description || "No description provided."}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="border-t border-gray-100 pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setOppDetailsModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setContactOppTitle(selectedOpp.title);
                    setContactModalOpen(true);
                    setOppDetailsModalOpen(false);
                  }}
                  className="px-4 py-2 bg-accent-red hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Mail size={14} />
                  Apply / Contact Station
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
