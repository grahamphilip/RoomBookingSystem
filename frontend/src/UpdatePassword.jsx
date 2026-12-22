import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient'; // Adjust path if necessary
import { Lock, Building2 } from 'lucide-react';
import { validatePassword } from './lib/validation';

export default function UpdatePassword() {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState({ type: '', message: '' });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleUpdate = async (e) => {
        e.preventDefault();

        const pwCheck = validatePassword(password);
        if (!pwCheck.isValid) {
            setStatus({ type: 'error', message: pwCheck.error });
            return;
        }

        if (password !== confirmPassword) {
            setStatus({ type: 'error', message: 'Passwords must match.' });
            return;
        }

        setLoading(true);
        setStatus({ type: '', message: '' });

        const { error } = await supabase.auth.updateUser({
            password: password
        });

        if (error) {
            setStatus({ type: 'error', message: error.message });
            setLoading(false);
        } else {
            setStatus({ type: 'success', message: 'Password updated successfully! Redirecting...' });
            // Log out the temporary session and send to login
            setTimeout(async () => {
                await supabase.auth.signOut();
                navigate('/login');
            }, 2000);
        }
    };

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-surface-50 p-4">
            <div className="w-full max-w-md bg-surface-0 border border-border-200 rounded-2xl p-8 animate-slide-up">
                <div className="text-center mb-6">
                    <div className="w-11 h-11 rounded-xl bg-brand-600 text-white flex items-center justify-center mx-auto mb-4">
                        <Building2 size={20} />
                    </div>
                    <h2 className="text-2xl font-bold text-text-900 tracking-tight">Set New Password</h2>
                    <p className="text-sm text-text-500 mt-1">Choose a strong password for your account.</p>
                </div>

                <form onSubmit={handleUpdate} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-700 mb-1.5">New Password</label>
                        <div className="flex items-center border border-border-200 hover:border-border-300 rounded-lg bg-surface-0 focus-within:border-brand-500 overflow-hidden px-3.5 py-2.5 transition-all">
                            <Lock size={16} className="text-text-500 mr-2.5 shrink-0" />
                            <input
                                type="password"
                                placeholder="••••••••"
                                maxLength={100}
                                className="bg-transparent outline-none w-full text-sm text-text-900 placeholder:text-text-500"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                        <p className="text-[11px] text-text-500 mt-1.5">Requires 8+ characters with uppercase, lowercase, number, and special character.</p>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-text-700 mb-1.5">Confirm New Password</label>
                        <div className="flex items-center border border-border-200 hover:border-border-300 rounded-lg bg-surface-0 focus-within:border-brand-500 overflow-hidden px-3.5 py-2.5 transition-all">
                            <Lock size={16} className="text-text-500 mr-2.5 shrink-0" />
                            <input
                                type="password"
                                placeholder="••••••••"
                                maxLength={100}
                                className="bg-transparent outline-none w-full text-sm text-text-900 placeholder:text-text-500"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {status.message && (
                        <div className={`p-3 rounded-lg border text-xs font-semibold ${status.type === 'error' ? 'bg-danger-bg border-danger-border text-danger-text' : 'bg-success-bg border-success-border text-success-text'}`}>
                            {status.message}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors disabled:opacity-50"
                    >
                        {loading ? 'Updating...' : 'Update Password'}
                    </button>
                </form>
            </div>
        </div>
    );
}