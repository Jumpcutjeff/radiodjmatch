import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Radio, Music, Building2 } from "lucide-react";

export default function SelectAccountType() {
  const { user, completeGoogleRegistration } = useAuth();
  const navigate = useNavigate();
  
  const [accountType, setAccountType] = useState("dj");
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError("Display Name is required.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await completeGoogleRegistration(accountType, displayName.trim());
      navigate("/profile/edit", { state: { infoMessage: "Please complete your profile to continue!" } });
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to set account type.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center text-accent-red">
          <Radio className="h-12 w-12" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-display font-extrabold text-primary-navy">
          One Last Step!
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Tell us how you plan to use RadioDJ Match.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl rounded-2xl border border-gray-150 sm:px-10">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Display Name */}
            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-gray-700">
                Display Name / Name
              </label>
              <input
                id="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                placeholder="e.g. DJ Jeff, K-Hits FM"
              />
            </div>

            {/* Account Type Selector */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                I am a...
              </label>
              <div className="grid grid-cols-2 gap-4">
                {/* DJ Option */}
                <button
                  type="button"
                  onClick={() => setAccountType("dj")}
                  className={`flex flex-col items-center justify-center p-4 border rounded-xl transition-all cursor-pointer ${
                    accountType === "dj"
                      ? "border-accent-red bg-red-50/50 text-accent-red shadow-sm"
                      : "border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <Music className="h-6 w-6 mb-2" />
                  <span className="font-semibold text-sm">DJ / Talent</span>
                  <span className="text-[11px] text-gray-400 mt-1 text-center">Looking for radio work</span>
                </button>

                {/* Station Option */}
                <button
                  type="button"
                  onClick={() => setAccountType("station")}
                  className={`flex flex-col items-center justify-center p-4 border rounded-xl transition-all cursor-pointer ${
                    accountType === "station"
                      ? "border-accent-red bg-red-50/50 text-accent-red shadow-sm"
                      : "border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <Building2 className="h-6 w-6 mb-2" />
                  <span className="font-semibold text-sm">Radio Station</span>
                  <span className="text-[11px] text-gray-400 mt-1 text-center">Posting opportunities</span>
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-accent-red hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent-red disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? "Saving..." : "Continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
