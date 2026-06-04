import React, { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc } from "firebase/firestore";
import { Mail, CheckCircle2, AlertCircle, Send, Radio } from "lucide-react";

export default function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState(""); // Bot trap hidden field

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill out all required fields.");
      return;
    }

    setLoading(true);

    try {
      const contactData = {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim() || "General Inquiry",
        message: message.trim(),
        honeypot: honeypot.trim(), // Server-side checks this. If populated, it rejects as spam
        createdAt: new Date()
      };

      await addDoc(collection(db, "siteContactMessages"), contactData);
      setSuccess(true);
      
      // Clear form
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      console.error("Error writing contact message: ", err);
      setError("Something went wrong. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8">
      <div className="bg-white border border-gray-150 rounded-2xl shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="bg-gradient-to-r from-primary-navy to-slate-800 px-6 py-8 text-white text-center">
          <div className="flex justify-center text-accent-red mb-3">
            <Radio className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold font-display">Contact RadioDJ Match</h1>
          <p className="text-xs text-slate-300 mt-1">Have feedback, suggestions, or need admin support? Drop us a line.</p>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8">
          {success ? (
            <div className="text-center py-8 space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-500">
                <CheckCircle2 size={32} />
              </div>
              <h2 className="text-xl font-bold text-primary-navy font-display">Message Received!</h2>
              <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                Thank you for reaching out to us. We have received your inquiry and Jeff will get back to you as soon as possible.
              </p>
              <div className="pt-4">
                <button
                  onClick={() => setSuccess(false)}
                  className="px-6 py-2 bg-primary-navy hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Honeypot field (hidden from real users, spambots will auto-fill it) */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website Address</label>
                <input
                  id="website"
                  type="text"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  autoComplete="off"
                />
              </div>

              {/* Name */}
              <div>
                <label htmlFor="contactName" className="block text-sm font-medium text-gray-700">
                  Your Name
                </label>
                <input
                  id="contactName"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="e.g. Jeff Martin"
                />
              </div>

              {/* Email */}
              <div>
                <label htmlFor="contactEmail" className="block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <input
                  id="contactEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="you@example.com"
                />
              </div>

              {/* Subject */}
              <div>
                <label htmlFor="contactSubject" className="block text-sm font-medium text-gray-700">
                  Subject
                </label>
                <input
                  id="contactSubject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="e.g. Partnership Request, Feedback, Account Help"
                />
              </div>

              {/* Message */}
              <div>
                <label htmlFor="contactMessage" className="block text-sm font-medium text-gray-700">
                  Message
                </label>
                <textarea
                  id="contactMessage"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-accent-red focus:border-accent-red text-sm"
                  placeholder="Explain your inquiry in detail..."
                />
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-accent-red hover:bg-red-700 text-white rounded-lg font-semibold text-sm shadow disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Send size={16} />
                  {loading ? "Sending..." : "Submit Inquiry"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
