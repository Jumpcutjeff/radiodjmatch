import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db, storage } from "../firebase";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { User, Building, Upload, AlertCircle, CheckCircle, Mic } from "lucide-react";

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

export default function EditProfile() {
  const { user, userDoc, isAdmin } = useAuth();
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const [searchParams] = useSearchParams();
  const paramUid = searchParams.get("uid");
  const targetUid = (isAdmin && paramUid) ? paramUid : user?.uid;

  // Messages from navigation state (like "complete profile to continue")
  const [infoMessage, setInfoMessage] = useState(routeLocation.state?.infoMessage || "");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  // Station/Mode specific states
  const [stationId, setStationId] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Common Profile States
  const [displayName, setDisplayName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [bioOrAbout, setBioOrAbout] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState("");

  // DJ Profile Specific States
  const [formats, setFormats] = useState([]);
  const [location, setLocation] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [availability, setAvailability] = useState("available");
  const [allowContact, setAllowContact] = useState(true);

  // Station Profile Specific States
  const [callLetters, setCallLetters] = useState("");
  const [stationMarket, setStationMarket] = useState("");
  const [stationFormat, setStationFormat] = useState("CHR");
  const [websiteContactUrl, setWebsiteContactUrl] = useState("");
  
  // Track targeted user's account type (for admin editing)
  const [targetAccountType, setTargetAccountType] = useState(null);

  // Load existing profile details on page mount
  useEffect(() => {
    async function loadProfileData() {
      if (!user || !userDoc || !targetUid) return;

      setLoading(true);
      try {
        const paramStationId = searchParams.get("stationId");
        const action = searchParams.get("action");
        
        let accountType = userDoc.accountType;
        let authDisplayName = userDoc.displayName || user.displayName || "";
        let authEmail = user.email || "";

        // If admin is editing another user, load their user doc first
        if (isAdmin && paramUid) {
          const userMetaRef = doc(db, "users", paramUid);
          const userMetaSnap = await getDoc(userMetaRef);
          if (userMetaSnap.exists()) {
            const metaData = userMetaSnap.data();
            accountType = metaData.accountType;
            authDisplayName = metaData.displayName || "";
            authEmail = metaData.email || "";
          }
        }

        setTargetAccountType(accountType);

        if (accountType === "dj") {
          setIsEditMode(true);
          const collectionName = "djProfiles";
          const docId = targetUid;

          // Fetch Public Profile
          const publicDocRef = doc(db, collectionName, docId);
          const publicSnap = await getDoc(publicDocRef);

          // Fetch Private Contact Email
          const privateDocRef = doc(db, collectionName, docId, "private", "contact");
          const privateSnap = await getDoc(privateDocRef);

          if (publicSnap.exists()) {
            const data = publicSnap.data();
            setImageUrl(data.photo || "");
            setDisplayName(data.name || authDisplayName);
            setBioOrAbout(data.bio || "");
            setFormats(data.formats || []);
            setLocation(data.location || "");
            setDemoUrl(data.demoUrl || "");
            setAvailability(data.availability || "available");
            setAllowContact(data.allowContact !== false);
          } else {
            setDisplayName(authDisplayName);
          }

          if (privateSnap.exists()) {
            setContactEmail(privateSnap.data().contactEmail || authEmail);
          } else {
            setContactEmail(authEmail);
          }
        } else {
          // Station accounts: 1-to-many model
          let resolvedStationId = paramStationId;
          
          // If no stationId is provided, search if they already have stations
          if (!resolvedStationId && action !== "new") {
            // Check legacy profile first
            const legacyRef = doc(db, "stationProfiles", targetUid);
            const legacySnap = await getDoc(legacyRef);
            if (legacySnap.exists()) {
              resolvedStationId = targetUid;
            } else {
              // Check new profiles
              const q = query(collection(db, "stationProfiles"), where("ownerUid", "==", targetUid));
              const snap = await getDocs(q);
              if (!snap.empty) {
                // Default to first station found
                resolvedStationId = snap.docs[0].id;
              }
            }
          }

          if (resolvedStationId) {
            setStationId(resolvedStationId);
            setIsEditMode(true);

            // Fetch Station Profile
            const publicDocRef = doc(db, "stationProfiles", resolvedStationId);
            const publicSnap = await getDoc(publicDocRef);
            
            // Fetch Private Contact
            const privateDocRef = doc(db, "stationProfiles", resolvedStationId, "private", "contact");
            const privateSnap = await getDoc(privateDocRef);

            if (publicSnap.exists()) {
              const data = publicSnap.data();
              
              // Security check: must be owner or admin
              const ownerUid = data.ownerUid || resolvedStationId;
              if (ownerUid !== user.uid && !isAdmin) {
                setErrorMessage("You do not have permission to edit this station profile.");
                setLoading(false);
                return;
              }

              setImageUrl(data.logo || "");
              setDisplayName(data.stationName || authDisplayName);
              setCallLetters(data.callLetters || "");
              setStationMarket(data.market || "");
              setStationFormat(data.format || "CHR");
              setBioOrAbout(data.about || "");
              setWebsiteContactUrl(data.websiteContactUrl || "");
            }

            if (privateSnap.exists()) {
              setContactEmail(privateSnap.data().contactEmail || authEmail);
            } else {
              setContactEmail(authEmail);
            }
          } else {
            // New Station Mode
            setIsEditMode(false);
            setStationId(null);
            
            // Reset fields to empty/default
            setImageUrl("");
            setDisplayName(authDisplayName);
            setCallLetters("");
            setStationMarket("");
            setStationFormat("CHR");
            setBioOrAbout("");
            setWebsiteContactUrl("");
            setContactEmail(authEmail);
          }
        }
      } catch (err) {
        console.error("Error loading profile: ", err);
        setErrorMessage("Failed to load profile details.");
      } finally {
        setLoading(false);
      }
    }

    loadProfileData();
  }, [user, userDoc, targetUid, searchParams]);

  // Handle image selection & upload
  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check size < 2MB
    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage("Image file is too large. Max size is 2MB.");
      return;
    }

    // Check content type is image
    if (!file.type.match("image.*")) {
      setErrorMessage("Only JPG or PNG images are supported.");
      return;
    }

    setImageFile(file);
    setErrorMessage("");
    setImageUploading(true);

    try {
      const currentTargetAccountType = targetAccountType || userDoc?.accountType;
      const isDJ = currentTargetAccountType === "dj";
      
      let resolvedStationId = stationId;
      if (!isDJ && !resolvedStationId) {
        const newDocRef = doc(collection(db, "stationProfiles"));
        resolvedStationId = newDocRef.id;
        setStationId(resolvedStationId);
      }

      const storageRef = isDJ
        ? ref(storage, `users/${targetUid}/profile_photo`)
        : ref(storage, `users/${targetUid}/stations/${resolvedStationId}/logo`);

      // Upload file to storage
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);

      setImageUrl(downloadUrl);
      setSuccessMessage("Image uploaded successfully!");
    } catch (err) {
      console.error(err);
      setErrorMessage("Failed to upload image.");
    } finally {
      setImageUploading(false);
    }
  };

  // Handle format checkbox change (DJs only)
  const handleFormatCheckbox = (format) => {
    if (formats.includes(format)) {
      setFormats(formats.filter((f) => f !== format));
    } else {
      setFormats([...formats, format]);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");
    setLoading(true);

    if (!displayName.trim()) {
      setErrorMessage("Name is required.");
      setLoading(false);
      return;
    }

    if (!contactEmail.trim()) {
      setErrorMessage("Contact Email is required.");
      setLoading(false);
      return;
    }

    try {
      const currentTargetAccountType = targetAccountType || userDoc?.accountType;
      const isDJ = currentTargetAccountType === "dj";
      const collectionName = isDJ ? "djProfiles" : "stationProfiles";
      
      let docId = targetUid;
      if (!isDJ) {
        if (stationId) {
          docId = stationId;
        } else {
          const newDocRef = doc(collection(db, "stationProfiles"));
          docId = newDocRef.id;
        }
      }

      // 1. Write public profile document
      const publicData = isDJ
        ? {
          uid: docId,
          name: displayName.trim(),
          photo: imageUrl,
          bio: bioOrAbout.trim(),
          formats,
          location: location.trim(),
          markets: [location.trim()],
          demoUrl: demoUrl.trim(),
          availability,
          allowContact,
          createdAt: new Date(), // Stored on initial create or update
          updatedAt: new Date()
        }
        : {
          stationId: docId,
          ownerUid: targetUid,
          uid: targetUid, // Legacy compatibility fallback
          stationName: displayName.trim(),
          callLetters: callLetters.trim().toUpperCase(),
          logo: imageUrl,
          market: stationMarket.trim(),
          format: stationFormat,
          about: bioOrAbout.trim(),
          websiteContactUrl: websiteContactUrl.trim(),
          createdAt: new Date(),
          updatedAt: new Date()
        };

      // Set/Merge Firestore document
      await setDoc(doc(db, collectionName, docId), publicData, { merge: true });

      // 2. Write private contact email sub-collection document
      const contactData = {
        contactEmail: contactEmail.trim(),
        ownerUid: targetUid, // Store here so firestore security rules can read it without parent lookup
        updatedAt: new Date()
      };
      await setDoc(doc(db, collectionName, docId, "private", "contact"), contactData, { merge: true });

      // 3. Mark account metadata collection profileComplete to true
      await updateDoc(doc(db, "users", targetUid), {
        profileComplete: true,
        displayName: isDJ ? displayName.trim() : userDoc?.displayName || displayName.trim()
      });

      setSuccessMessage("Profile saved successfully!");
      setInfoMessage("");

      // Redirect user to their public profile/dashboard view after a short delay
      setTimeout(() => {
        if (isAdmin && paramUid) {
          navigate("/admin");
        } else {
          const dest = isDJ ? `/djs/${user.uid}` : `/dashboard`;
          navigate(dest);
        }
      }, 1500);

    } catch (err) {
      console.error(err);
      setErrorMessage(err.message || "Failed to save profile.");
    } finally {
      setLoading(false);
    }
  };

  const isDJ = targetAccountType ? (targetAccountType === "dj") : (userDoc?.accountType === "dj");
  const [deletingProfile, setDeletingProfile] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleDeleteProfile = async () => {
    if (!window.confirm("Are you sure you want to delete your profile? This will permanently erase your public listing, contact info, and any listed job opportunities from RadioDJ Match. This action cannot be undone.")) {
      return;
    }

    setDeletingProfile(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const resolvedStationId = isDJ ? user.uid : (stationId || targetUid);
      const collectionName = isDJ ? "djProfiles" : "stationProfiles";

      // 1. Delete private contact email sub-collection document
      await deleteDoc(doc(db, collectionName, resolvedStationId, "private", "contact"));

      // 2. Delete public profile document
      await deleteDoc(doc(db, collectionName, resolvedStationId));

      // 3. If station, delete all job postings for this station
      if (!isDJ) {
        const oppsRef = collection(db, "opportunities");
        
        // Query new-style listings
        const qNew = query(oppsRef, where("stationId", "==", resolvedStationId));
        const newSnap = await getDocs(qNew);
        for (const d of newSnap.docs) {
          await deleteDoc(d.ref);
        }

        // Query legacy-style listings if this was a legacy station ID (equal to owner's UID)
        const isLegacyId = resolvedStationId === targetUid;
        if (isLegacyId) {
          const qLegacy = query(oppsRef, where("stationUid", "==", targetUid));
          const legacySnap = await getDocs(qLegacy);
          for (const d of legacySnap.docs) {
            await deleteDoc(d.ref);
          }
        }
      }

      // 4. Reset profile completion status only if no profiles remain
      if (!isDJ) {
        const qRemaining = query(collection(db, "stationProfiles"), where("ownerUid", "==", targetUid));
        const remainingSnap = await getDocs(qRemaining);
        const remainingCount = remainingSnap.docs.filter(d => d.id !== resolvedStationId).length;
        if (remainingCount === 0) {
          await updateDoc(doc(db, "users", targetUid), {
            profileComplete: false
          });
        }
      } else {
        await updateDoc(doc(db, "users", targetUid), {
          profileComplete: false
        });
      }

      setSuccessMessage("Your profile has been deleted successfully.");

      setTimeout(() => {
        window.location.href = isDJ ? "/" : "/dashboard";
      }, 1500);

    } catch (err) {
      console.error("Error deleting profile: ", err);
      setErrorMessage("Failed to delete profile: " + err.message);
    } finally {
      setDeletingProfile(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Are you sure you want to delete your entire account? This will permanently delete your login, your profile, and all listings. This action cannot be undone.")) {
      return;
    }

    setDeletingAccount(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (user) {
        await user.delete();
        setSuccessMessage("Your account has been deleted successfully.");
        setTimeout(() => {
          window.location.href = "/";
        }, 1500);
      }
    } catch (err) {
      console.error("Error deleting account: ", err);
      if (err.code === "auth/requires-recent-login") {
        setErrorMessage("To delete your account, you must have logged in recently. Please log out, log back in, and try again.");
      } else {
        setErrorMessage("Failed to delete account: " + err.message);
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  if (loading || !user || !userDoc) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-accent-red"></div>
      </div>
    );
  }



  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* Messages */}
      {infoMessage && (
        <div className="mb-6 bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-xl flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-semibold">{infoMessage}</p>
        </div>
      )}
      {successMessage && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl flex items-start gap-2.5">
          <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-semibold">{successMessage}</p>
        </div>
      )}
      {errorMessage && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-semibold">{errorMessage}</p>
        </div>
      )}

      <div className="bg-white border border-gray-150 rounded-2xl shadow-sm overflow-hidden">
        {/* Header banner */}
        <div className="bg-gradient-to-r from-primary-navy to-slate-800 px-6 py-8 text-white">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              {isDJ ? <Mic className="h-8 w-8 text-accent-red" /> : <Building className="h-8 w-8 text-accent-red" />}
            </div>
            <div>
              <h1 className="text-2xl font-bold font-display">Edit Profile</h1>
              <p className="text-xs text-slate-300 mt-1 uppercase tracking-wider font-semibold">
                Logged in as a {isDJ ? "On-Air DJ / Talent" : "Radio Station / Network"}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 sm:p-8 space-y-6">
          {/* Photo/Logo Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {isDJ ? "Profile Photo" : "Station Logo"}
            </label>
            <div className="flex items-center gap-6">
              <div className="relative h-24 w-24 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center">
                {imageUrl ? (
                  <img src={imageUrl} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-10 w-10 text-gray-400" />
                )}
                {imageUploading && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
                  </div>
                )}
              </div>
              <div>
                <label className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 cursor-pointer transition-colors">
                  <Upload size={16} />
                  Choose File
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
                <p className="text-xs text-gray-500 mt-1.5">Max file size 2MB. JPG or PNG only.</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Display Name */}
            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-gray-700">
                {isDJ ? "Professional DJ Name" : "Station Name"}
              </label>
              <input
                id="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                placeholder={isDJ ? "e.g. Kid Carter" : "e.g. 102.5 The Edge"}
              />
            </div>

            {/* Contact Email (Never shared publicly) */}
            <div>
              <label htmlFor="contactEmail" className="block text-sm font-medium text-gray-700">
                Contact Email
              </label>
              <input
                id="contactEmail"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                placeholder="you@email.com"
              />
              <span className="text-[10px] text-gray-400 block mt-1">
                🔒 Protected: This is never displayed publicly. Messages are routed via Cloud Functions.
              </span>
            </div>

            {/* STATION SPECIFIC: Call Letters */}
            {!isDJ && (
              <div>
                <label htmlFor="callLetters" className="block text-sm font-medium text-gray-700">
                  Call Letters
                </label>
                <input
                  id="callLetters"
                  type="text"
                  required
                  value={callLetters}
                  onChange={(e) => setCallLetters(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="e.g. KHKS"
                />
              </div>
            )}

            {/* STATION SPECIFIC: Station Market */}
            {!isDJ && (
              <div>
                <label htmlFor="stationMarket" className="block text-sm font-medium text-gray-700">
                  Metro/Market or Internet
                </label>
                <input
                  id="stationMarket"
                  type="text"
                  required
                  value={stationMarket}
                  onChange={(e) => setStationMarket(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="e.g. Seattle-Tacoma"
                />
              </div>
            )}

            {/* STATION SPECIFIC: Station Format */}
            {!isDJ && (
              <div>
                <label htmlFor="stationFormat" className="block text-sm font-medium text-gray-700">
                  Format
                </label>
                <select
                  id="stationFormat"
                  value={stationFormat}
                  onChange={(e) => setStationFormat(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm bg-white"
                >
                  {FORMAT_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* STATION SPECIFIC: Website Contact URL */}
            {!isDJ && (
              <div>
                <label htmlFor="websiteContactUrl" className="block text-sm font-medium text-gray-700">
                  Station Website URL (Optional)
                </label>
                <input
                  id="websiteContactUrl"
                  type="url"
                  value={websiteContactUrl}
                  onChange={(e) => setWebsiteContactUrl(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="https://station.com"
                />
              </div>
            )}

            {/* DJ SPECIFIC: Location */}
            {isDJ && (
              <div>
                <label htmlFor="location" className="block text-sm font-medium text-gray-700">
                  Location
                </label>
                <input
                  id="location"
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="e.g. Los Angeles"
                />
              </div>
            )}

            {/* DJ SPECIFIC: Demo Reel Link */}
            {isDJ && (
              <div>
                <label htmlFor="demoUrl" className="block text-sm font-medium text-gray-700">
                  Demo Link (SoundCloud, Dropbox, Drive)
                </label>
                <input
                  id="demoUrl"
                  type="url"
                  required
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="https://soundcloud.com/you/demo"
                />
                <span className="text-xs text-gray-500 block mt-1.5">
                  ⚠️ Please submit edited/scoped demo. Full shows aren't recommended.
                </span>
              </div>
            )}

            {/* DJ SPECIFIC: Availability */}
            {isDJ && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Availability
                </label>
                <div className="flex gap-4">
                  {["available", "open", "not-looking"].map((status) => (
                    <label key={status} className="flex items-center gap-2 text-sm cursor-pointer capitalize">
                      <input
                        type="radio"
                        name="availability"
                        value={status}
                        checked={availability === status}
                        onChange={(e) => setAvailability(e.target.value)}
                        className="text-accent-red focus:ring-accent-red h-4 w-4 border-gray-300"
                      />
                      <span>{status === "open" ? "open to offers" : status.replace("-", " ")}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* DJ SPECIFIC: Add Contact button toggle */}
            {isDJ && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contact Visibility
                </label>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer mt-2">
                  <input
                    type="checkbox"
                    checked={allowContact}
                    onChange={(e) => setAllowContact(e.target.checked)}
                    className="rounded text-accent-red focus:ring-accent-red h-4 w-4 border-gray-300"
                  />
                  <span className="font-medium text-gray-700">Add 'Contact DJ' to Profile?</span>
                </label>
              </div>
            )}
          </div>

          {/* Bio / About */}
          <div>
            <label htmlFor="bioOrAbout" className="block text-sm font-medium text-gray-700">
              {isDJ ? "DJ Bio" : "About the Station"} (Max 300 Characters)
            </label>
            <textarea
              id="bioOrAbout"
              rows={4}
              maxLength={300}
              required
              value={bioOrAbout}
              onChange={(e) => setBioOrAbout(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
              placeholder={isDJ ? "Brief pitch about your on-air history, styles, and strengths..." : "Brief description of the station operations, ownership, and audience..."}
            />
            <span className="text-xs text-gray-400 block text-right mt-1">
              {bioOrAbout.length}/300 characters
            </span>
          </div>

          {/* DJ SPECIFIC: Formats Multiselect */}
          {isDJ && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Formats You Work
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {FORMAT_OPTIONS.map((f) => (
                  <label
                    key={f}
                    className={`flex items-center justify-center p-2.5 border rounded-lg text-xs font-semibold select-none cursor-pointer transition-all ${formats.includes(f)
                        ? "border-accent-red bg-red-50 text-accent-red"
                        : "border-gray-200 text-gray-500 hover:bg-gray-50"
                      }`}
                  >
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={formats.includes(f)}
                      onChange={() => handleFormatCheckbox(f)}
                    />
                    {f}
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="border-t border-gray-150 pt-6 flex justify-end">
            <button
              type="submit"
              disabled={loading || imageUploading}
              className="px-6 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-accent-red hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent-red disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? "Saving Profile..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>

      {/* Danger Zone */}
      {!paramUid && (
        <div className="mt-8 bg-white border border-red-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-red-50 border-b border-red-150 px-6 py-4">
            <h2 className="text-sm font-bold text-red-800 uppercase tracking-wider flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-500" />
              Danger Zone
            </h2>
          </div>
          <div className="p-6 divide-y divide-gray-100 space-y-6">
            {/* Delete Profile */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
              <div className="max-w-xl">
                <h3 className="text-sm font-bold text-gray-900">Delete Profile</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Wipes your public profile directory listing, deletes private contact information, and sets your profile completion status to incomplete. {!isDJ ? "All listed job opportunities will be permanently removed." : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={handleDeleteProfile}
                disabled={deletingProfile}
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-red-200 text-sm font-semibold rounded-lg text-red-650 hover:bg-red-50 hover:border-red-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                {deletingProfile ? "Deleting Profile..." : "Delete Profile"}
              </button>
            </div>

            {/* Delete Account */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-6">
              <div className="max-w-xl">
                <h3 className="text-sm font-bold text-gray-900">Delete Account</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Permanently close your RadioDJ Match account and remove all your data. This action is irreversible.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deletingAccount}
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-red-200 text-sm font-semibold rounded-lg text-white bg-red-600 hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                {deletingAccount ? "Deleting Account..." : "Delete Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
