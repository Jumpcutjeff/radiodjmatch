import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { db } from "../firebase";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";
import AdSlot from "../components/AdSlot";
import ContactModal from "../components/ContactModal";
import { Music, MapPin, Play, Mail, ChevronLeft, Calendar, Edit } from "lucide-react";

export default function DjProfile() {
  const { uid } = useParams();
  const { user } = useAuth();
  const isOwner = user && user.uid === uid;
  
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [contactModalOpen, setContactModalOpen] = useState(false);

  useEffect(() => {
    async function fetchDjProfile() {
      if (!uid) return;

      try {
        const docRef = doc(db, "djProfiles", uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setProfile(docSnap.data());
        } else {
          setError("This DJ Profile does not exist or hasn't been created yet.");
        }
      } catch (err) {
        console.error("Error fetching DJ Profile: ", err);
        setError("Failed to fetch DJ Profile details.");
      } finally {
        setLoading(false);
      }
    }

    fetchDjProfile();
  }, [uid]);

  const getAvailabilityBadge = (status) => {
    switch (status) {
      case "available":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">Available</span>;
      case "open":
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800 border border-yellow-250">Open to Offers</span>;
      default:
        return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 border border-gray-200">Not Looking</span>;
    }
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
          <h2 className="text-xl font-bold font-display mb-2">Profile Not Found</h2>
          <p className="text-sm text-gray-500 mb-6">{error || "Could not load profile details."}</p>
          <Link
            to="/djs"
            className="inline-flex items-center gap-1 text-sm font-semibold text-accent-red hover:underline"
          >
            <ChevronLeft size={16} /> Back to DJ Directory
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/djs"
        className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-accent-red transition-colors"
      >
        <ChevronLeft size={16} /> Back to DJ Directory
      </Link>

      {/* Leaderboard Ad Slot above profile */}
      <AdSlot size="leaderboard" />

      {/* Main DJ Profile Card */}
      <div className="bg-white border border-gray-150 rounded-3xl overflow-hidden shadow-sm flex flex-col md:flex-row">
        {/* Left Side: Avatar/Photo */}
        <div className="w-full md:w-80 bg-slate-900 flex flex-col items-center justify-center p-8 text-white relative">
          <div className="h-56 w-56 rounded-2xl border-4 border-white/10 shadow-lg overflow-hidden bg-slate-800 flex items-center justify-center mb-4">
            {profile.photo ? (
              <img src={profile.photo} alt={profile.name} className="h-full w-full object-cover" />
            ) : (
              <Music className="h-16 w-16 text-white/40" />
            )}
          </div>
           <h1 className="text-xl font-bold font-display text-center truncate w-full">{profile.name}</h1>
          <div className="mt-3">{getAvailabilityBadge(profile.availability)}</div>
          {isOwner && (
            <Link
              to="/profile/edit"
              className="mt-6 inline-flex items-center gap-1.5 px-4 py-2 border border-slate-700 hover:border-accent-red hover:text-accent-red rounded-xl text-xs font-semibold transition-all cursor-pointer text-slate-350 bg-slate-800/50"
            >
              <Edit size={14} />
              Edit Profile
            </Link>
          )}
        </div>

        {/* Right Side: DJ Details */}
        <div className="flex-1 p-6 sm:p-8 space-y-6">
          {/* Bio */}
          <div>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2 font-display">Biography</h2>
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
              {profile.bio || "No biography provided yet."}
            </p>
          </div>

          {/* Location */}
          <div>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2.5 font-display">Location</h2>
            <div>
              {profile.location || (profile.markets && profile.markets.length > 0) ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                  <MapPin size={12} className="text-accent-red" />
                  {profile.location || profile.markets[0]}
                </span>
              ) : (
                <span className="text-gray-400 text-xs italic">No location specified.</span>
              )}
            </div>
          </div>

          {/* Formats */}
          <div>
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2.5 font-display">Formats</h2>
            <div className="flex flex-wrap gap-2">
              {profile.formats && profile.formats.length > 0 ? (
                profile.formats.map((f) => (
                  <span
                    key={f}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-red-50 text-accent-red border border-red-100"
                  >
                    {f}
                  </span>
                ))
              ) : (
                <span className="text-gray-400 text-xs italic">No formats listed.</span>
              )}
            </div>
          </div>

          {/* Interactive CTAs */}
          <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row gap-4">
            {profile.demoUrl && (
              <a
                href={profile.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-primary-navy hover:bg-slate-800 text-white rounded-xl font-semibold text-sm shadow transition-colors cursor-pointer"
              >
                <Play size={16} fill="white" />
                Listen to Demo Reel
              </a>
            )}
            
            {profile.allowContact !== false && (
              <button
                onClick={() => setContactModalOpen(true)}
                className="flex items-center justify-center gap-2 px-5 py-2.5 border border-gray-300 hover:border-accent-red hover:text-accent-red text-gray-700 rounded-xl font-semibold text-sm transition-all cursor-pointer"
              >
                <Mail size={16} />
                Contact This DJ
              </button>
            )}
          </div>
        </div>
      </div>

      {/* DJ Profile Edit prompt (if owner) */}
      <div className="text-xs text-gray-400 flex items-center justify-between px-2 pt-2">
        <span className="flex items-center gap-1">
          <Calendar size={12} />
          Profile last updated: {profile.updatedAt ? new Date(profile.updatedAt.toMillis()).toLocaleDateString() : "Recently"}
        </span>
      </div>

      <ContactModal
        isOpen={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        recipientUid={uid}
        recipientType="dj"
        recipientName={profile.name}
      />
    </div>
  );
}
