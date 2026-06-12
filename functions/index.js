const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const functions = require("firebase-functions/v1");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { Resend } = require("resend");

initializeApp();
const db = getFirestore();

/**
 * Cloud Function: sendContactMessage
 * Triggers when a message is added to /contactMessages.
 * Looks up the recipient's private contact email and routes the message using Resend.
 */
exports.sendContactMessage = onDocumentCreated("contactMessages/{messageId}", async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;
  const data = snapshot.data();

  const { senderUid, senderName, senderEmail, recipientUid, subject, message } = data;

  try {
    // 1. Fetch user account metadata to determine account role
    const userSnap = await db.collection("users").doc(recipientUid).get();
    if (!userSnap.exists) {
      console.error(`User metadata document not found for recipient UID: ${recipientUid}`);
      return;
    }
    const userMeta = userSnap.data();
    const collectionName = userMeta.accountType === "dj" ? "djProfiles" : "stationProfiles";
    const isStation = userMeta.accountType === "station";
    const recipientStationId = data.recipientStationId;

    // Use recipientStationId for stations (if present) for multi-station support, fallback to recipientUid
    const targetDocId = (isStation && recipientStationId) ? recipientStationId : recipientUid;

    // 2. Fetch the target contact email from the private sub-collection
    const privateSnap = await db
      .collection(collectionName)
      .doc(targetDocId)
      .collection("private")
      .doc("contact")
      .get();

    if (!privateSnap.exists) {
      console.error(`Private contact email document not found for recipient: ${recipientUid}`);
      return;
    }
    const recipientEmail = privateSnap.data().contactEmail;

    if (!recipientEmail) {
      console.error(`Recipient email field is missing for UID: ${recipientUid}`);
      return;
    }

    // 3. Send email relay
    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
      console.warn("RESEND_API_KEY is not configured in functions environment variables.");
      return;
    }
    
    const resend = new Resend(resendApiKey);

    // Determine sender profile link path (if recipient is dj, sender is station, and vice versa)
    const senderProfilePath = userMeta.accountType === "dj" ? "stations" : "djs";
    const senderRole = userMeta.accountType === "dj" ? "Radio Station" : "Radio DJ / Talent";
    
    let emailText = `Hello,\n\nYou have received a new connection request on RadioDJ Match from ${senderName} (${senderRole}).\n\nSender Details:\n- Name: ${senderName}\n- Email: ${senderEmail}\n`;
    
    if (senderUid) {
      emailText += `- Profile Link: https://radiodjmatch.com/${senderProfilePath}/${senderUid}\n`;
    }
    
    emailText += `\nMessage Content:\n--------------------------------------------------\n${message}\n--------------------------------------------------\n\n⚠️ IMPORTANT: Do NOT reply directly to this notification email (it is sent from an unmonitored mailbox). To reply to ${senderName}, please send your response directly to their email address at: ${senderEmail}\n\nBest,\nRadioDJ Match Team\nhttps://radiodjmatch.com`;

    // Send the relayed message, routing through default onboarding sender for dev or customized domain for prod
    await resend.emails.send({
      from: "RadioDJ Match <notifications@radiodjmatch.com>",
      to: recipientEmail,
      subject: subject || "RadioDJ Match Connection Request",
      replyTo: senderEmail,
      text: emailText,
    });

    console.log(`Relay email successfully sent to recipient: ${recipientUid}`);

  } catch (error) {
    console.error("Error sending connection email:", error);
  }
});

/**
 * Cloud Function: sendSiteContactMessage
 * Triggers when a general message is added to /siteContactMessages.
 * Forwards site inquiries to Jeff's admin email.
 */
exports.sendSiteContactMessage = onDocumentCreated("siteContactMessages/{messageId}", async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;
  const data = snapshot.data();

  const { name, email, subject, message, honeypot } = data;

  // Spam protection: honeypot bot trap check
  if (honeypot) {
    console.warn("Honeypot field was populated. Rejecting message as spam bot behavior.");
    return;
  }

  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const resendApiKey = process.env.RESEND_API_KEY;

    if (!adminEmail || !resendApiKey) {
      console.warn("ADMIN_EMAIL or RESEND_API_KEY is missing in functions environment variables.");
      return;
    }

    const resend = new Resend(resendApiKey);

    await resend.emails.send({
      from: "RadioDJ Match Contact Page <contact@radiodjmatch.com>",
      to: adminEmail,
      subject: `RadioDJ Match Site Inquiry: ${subject || "General Contact"}`,
      replyTo: email,
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n-----------------\n${message}\n-----------------`,
    });

    console.log("Successfully forwarded contact form inquiry to site admin.");

  } catch (error) {
    console.error("Error sending admin contact email:", error);
  }
});

/**
 * Cloud Function: deleteUserData
 * Triggers on Firebase Auth user account deletion.
 * Cleans up associated Firestore records and open postings.
 */
exports.deleteUserData = functions.region("us-central1").auth.user().onDelete(async (user) => {
  const uid = user.uid;
  console.log(`Account deletion detected. Commencing cleanup for user UID: ${uid}`);

  try {
    const userRef = db.collection("users").doc(uid);
    const userSnap = await userRef.get();

    if (userSnap.exists) {
      const userData = userSnap.data();
      const isDJ = userData.accountType === "dj";
      if (isDJ) {
        // DJs (1-to-1)
        await db.collection("djProfiles").doc(uid).collection("private").doc("contact").delete();
        await db.collection("djProfiles").doc(uid).delete();
        console.log(`Successfully purged DJ profile for UID: ${uid}`);
      } else {
        // Stations (1-to-many)
        const stationsQuery = db.collection("stationProfiles").where("ownerUid", "==", uid);
        const stationsSnap = await stationsQuery.get();
        
        const stationDocIds = new Set();
        stationsSnap.forEach((doc) => {
          stationDocIds.add(doc.id);
        });
        
        // Include legacy fallback doc ID
        stationDocIds.add(uid);

        const batch = db.batch();
        for (const docId of stationDocIds) {
          // Delete private contact
          const privateContactRef = db.collection("stationProfiles").doc(docId).collection("private").doc("contact");
          const privateSnap = await privateContactRef.get();
          if (privateSnap.exists) {
            batch.delete(privateContactRef);
          }
          
          // Delete station profile
          const stationRef = db.collection("stationProfiles").doc(docId);
          const stationSnap = await stationRef.get();
          if (stationSnap.exists) {
            batch.delete(stationRef);
          }
        }

        // Delete all opportunities associated with this owner
        const oppsQuery = db.collection("opportunities").where("stationUid", "==", uid);
        const oppsSnap = await oppsQuery.get();
        oppsSnap.forEach((doc) => {
          batch.delete(doc.ref);
        });

        await batch.commit();
        console.log(`Successfully purged all stations and opportunities for owner UID: ${uid}`);
      }
    }

    // 4. Delete user account metadata document
    await userRef.delete();
    console.log(`Purged user metadata document for UID: ${uid}`);

  } catch (error) {
    console.error(`Error scrubbing data for deleted user UID: ${uid}:`, error);
  }
});

/**
 * Cloud Function: adminDeleteAuthAccount
 * Callable function for admins to delete another user's Firebase Auth account.
 * This will trigger the onDelete background function (deleteUserData) to scrub Firestore records.
 */
exports.adminDeleteAuthAccount = onCall(async (request) => {
  // Check authentication
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Request must be authenticated.");
  }

  // Check admin permission
  if (request.auth.token.email !== "jeff@radiodjmatch.com") {
    throw new HttpsError("permission-denied", "Only administrators can perform this action.");
  }

  const { targetUid } = request.data;
  if (!targetUid) {
    throw new HttpsError("invalid-argument", "The 'targetUid' parameter is required.");
  }

  try {
    const { getAuth } = require("firebase-admin/auth");
    await getAuth().deleteUser(targetUid);
    console.log(`Successfully deleted user Auth account for UID: ${targetUid}`);
    return { success: true };
  } catch (error) {
    console.error(`Error deleting Auth account for user UID: ${targetUid}:`, error);
    throw new HttpsError("internal", error.message || "Failed to delete user account.");
  }
});
