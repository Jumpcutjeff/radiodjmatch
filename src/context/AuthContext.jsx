import React, { createContext, useContext, useEffect, useState } from "react";
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  signInWithPopup 
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "../firebase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userDoc, setUserDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [needsAccountTypeSelection, setNeedsAccountTypeSelection] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setNeedsAccountTypeSelection(false);
      
      if (currentUser) {
        try {
          const docRef = doc(db, "users", currentUser.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            setUserDoc(docSnap.data());
          } else {
            // If userDoc is already set for this user (e.g. from registerWithEmail), don't overwrite it with null!
            setUserDoc(prev => {
              if (prev && prev.uid === currentUser.uid) {
                return prev;
              }
              // Otherwise, it really doesn't exist (Google OAuth new user)
              setNeedsAccountTypeSelection(true);
              return null;
            });
          }
        } catch (error) {
          console.error("Error fetching user document:", error);
          setUserDoc(null);
        }
      } else {
        setUserDoc(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const registerWithEmail = async (email, password, displayName, accountType) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const u = userCredential.user;
    
    // Create users doc
    const userData = {
      uid: u.uid,
      email: email,
      accountType: accountType,
      displayName: displayName,
      createdAt: new Date(),
      profileComplete: false
    };
    
    await setDoc(doc(db, "users", u.uid), userData);
    setUserDoc(userData);
    return userCredential;
  };

  const loginWithGoogle = () => {
    return signInWithPopup(auth, googleProvider);
  };

  const completeGoogleRegistration = async (accountType, displayName) => {
    if (!user) throw new Error("No active user session");
    
    const userData = {
      uid: user.uid,
      email: user.email,
      accountType: accountType,
      displayName: displayName || user.displayName || "",
      createdAt: new Date(),
      profileComplete: false
    };
    
    await setDoc(doc(db, "users", user.uid), userData);
    setUserDoc(userData);
    setNeedsAccountTypeSelection(false);
  };

  const logout = () => {
    return signOut(auth);
  };

  const isAdmin = user && user.email === "jeff@radiodjmatch.com";

  const value = {
    user,
    userDoc,
    isAdmin,
    loading,
    needsAccountTypeSelection,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    completeGoogleRegistration,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
