import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { collection, addDoc } from "firebase/firestore";
import { X, Mail, CheckCircle2, AlertCircle } from "lucide-react";

export default function ContactModal({ isOpen, onClose, recipientUid, recipientStationId, recipientType, recipientName, opportunityTitle }) {
  const { user, userDoc } = useAuth();

  const [senderName, setSenderName] = useState(userDoc?.displayName || user?.displayName || "");
  const [senderEmail, setSenderEmail] = useState(user?.email || "");
  const [message, setMessage] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      setError("Please write a message before sending.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const msgData = {
        senderUid: user.uid,
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(), // Stored in private firestore fields, serverless Cloud Function retrieves/uses it
        recipientUid,
        recipientStationId: recipientStationId || null,
        subject: opportunityTitle 
          ? `RadioDJ Match Inquiry: ${opportunityTitle}` 
          : `RadioDJ Match Connection: Message from ${senderName.trim()}`,
        message: message.trim(),
        type: opportunityTitle 
          ? "opportunity-contact" 
          : (recipientType === "dj" ? "dj-contact" : "station-contact"),
        createdAt: new Date()
      };

      // Write to Firestore contactMessages. Triggers Cloud Function sendContactMessage
      await addDoc(collection(db, "contactMessages"), msgData);
      setSuccess(true);
    } catch (err) {
      console.error("Error sending message: ", err);
      setError("Failed to send message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      {/* Click-away overlay */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* Modal Card */}
      <div className="relative bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-gray-150 z-10 transition-all duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-navy to-slate-800 px-6 py-4 text-white flex justify-between items-center">
          <h3 className="text-lg font-bold font-display flex items-center gap-2">
            <Mail size={18} className="text-accent-red" />
            <span>Send Secure Message</span>
          </h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white cursor-pointer transition-colors">
            <X size={22} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {success ? (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-500">
                <CheckCircle2 size={32} />
              </div>
              <h4 className="text-lg font-bold text-primary-navy font-display">Message Sent!</h4>
              <p className="text-sm text-gray-500 leading-relaxed px-4">
                Your message has been sent successfully. The recipient will receive an email relay notification from RadioDJ Match and can reply to you directly.
              </p>
              <div className="pt-4">
                <button
                  onClick={onClose}
                  className="px-6 py-2 bg-primary-navy hover:bg-slate-850 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Disclaimer */}
              <div className="bg-gray-50 border border-gray-150 p-3 rounded-xl flex gap-2 text-xs text-gray-500 leading-relaxed">
                <span className="text-accent-red font-bold shrink-0">🔒 Secure Relay:</span>
                <span>
                  We keep contact details private. Your message will be forwarded via email, protecting recipient addresses from scrapers/spammers.
                </span>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm flex items-center gap-1.5">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Sender Details (readonly/confirm) */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500">Sender Name</label>
                  <input
                    type="text"
                    disabled
                    value={senderName}
                    className="mt-1 block w-full px-3 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg text-sm font-medium focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500">Sender Email</label>
                  <input
                    type="text"
                    disabled
                    value={senderEmail}
                    className="mt-1 block w-full px-3 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg text-sm font-medium focus:outline-none"
                  />
                </div>
              </div>

              {/* Recipient info tag */}
              <div className="text-sm text-gray-500">
                To: <strong className="text-primary-navy">{recipientName}</strong>
                {opportunityTitle && (
                  <span> regarding <strong className="text-accent-red">{opportunityTitle}</strong></span>
                )}
              </div>

              {/* Message Content */}
              <div>
                <label htmlFor="modalMessage" className="block text-sm font-semibold text-gray-700 mb-1">
                  Message Content
                </label>
                <textarea
                  id="modalMessage"
                  rows={6}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm leading-relaxed"
                  placeholder="Write your email inquiry here..."
                />
              </div>

              {/* Actions */}
              <div className="border-t border-gray-100 pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-accent-red hover:bg-red-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50 transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  {loading ? "Sending..." : "Send Message"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
