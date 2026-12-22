import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import { cacheClear } from './lib/cache';

import MainScreen from './MainScreen';
import LoginPage from './LoginPage';
import SignUpPage from './SignUp'; 
import ForgotPassword from './ForgotPassword'; 
import UpdatePassword from './UpdatePassword'; 

function AuthFlow() {
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const activeUserIdRef = useRef(null);

    useEffect(() => {
        // 1. Check for active session on load
        supabase.auth.getSession().then(({ data: { session } }) => {
            activeUserIdRef.current = session?.user?.id || null;
            setSession(session);
            setLoading(false);
        });

        // 2. Listen for changes (Login, Logout, User switch) and wipe memory cache on sign-out or user change
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            const nextUserId = session?.user?.id || null;
            if (event === 'SIGNED_OUT' || (activeUserIdRef.current && activeUserIdRef.current !== nextUserId)) {
                cacheClear();
            }
            activeUserIdRef.current = nextUserId;
            setSession(session);
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    // 3. Loading Screen (Crucial for Invite Links)
    if (loading) {
        return (
            <div className="flex h-screen flex-col items-center justify-center bg-surface-50 gap-3">
                <div className="animate-spin rounded-full h-9 w-9 border-2 border-border-200 border-t-brand-600" />
                <div className="text-sm font-medium text-text-500">Loading workspace...</div>
            </div>
        );
    }

    return (
            <Routes>
                {/* ROOT PATH (/): 
                   If logged in -> MainScreen
                   If not -> LoginPage 
                */}
                <Route 
                    path="/" 
                    element={session ? <MainScreen /> : <Navigate to="/LoginPage" />} 
                />

                {/* LOGIN PATH: 
                   If logged in -> Redirect to MainScreen
                   If not -> Show Login Page
                */}
                <Route 
                    path="/LoginPage" 
                    element={!session ? <LoginPage /> : <Navigate to="/MainScreen" />} 
                />

                {/* SIGNUP PATH (For Invites): 
                   This must be accessible even if'session' is null initially,
                   because the Invite Token is processed on this page.
                */}
                <Route 
                    path="/SignUp" 
                    element={<SignUpPage />} 
                />

                {/* --- NEW: PASSWORD RESET PATHS --- */}
                
                {/* FORGOT PASSWORD:
                   Accessible when not logged in to request a reset link.
                */}
                <Route 
                    path="/forgot-password" 
                    element={!session ? <ForgotPassword /> : <Navigate to="/MainScreen" />} 
                />

                {/* UPDATE PASSWORD:
                   Must be accessible unconditionally because Supabase creates a 
                   temporary session the moment the user clicks the email link.
                */}
                <Route 
                    path="/update-password" 
                    element={<UpdatePassword />} 
                />

                {/* MAIN APP PATH:
                   Protected. Only accessible if session exists.
                */}
                <Route 
                    path="/MainScreen" 
                    element={session ? <MainScreen /> : <Navigate to="/LoginPage" />} 
                />

                {/* Catch-all Redirect */}
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
    );
}

export default AuthFlow;