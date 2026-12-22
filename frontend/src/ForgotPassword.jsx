import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from './supabaseClient'; // Adjust path if necessary
import { Mail, ArrowLeft, Building2 } from 'lucide-react';
import { validateEmail } from './lib/validation';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState({ type: '', message: '' });
    const [loading, setLoading] = useState(false);

    const handleReset = async (e) => {
        e.preventDefault();
        
        const emailCheck = validateEmail(email);
        if (!emailCheck.isValid) {
            setStatus({ type: 'error', message: emailCheck.error });
            return;
        }

        setLoading(true);
        setStatus({ type: '', message: '' });

        const { error } = await supabase.auth.resetPasswordForEmail(emailCheck.value, {
            redirectTo: `${window.location.origin}/update-password`,
        });

        if (error) {
            setStatus({ type: 'error', message: error.message });
        } else {
            setStatus({ type: 'success', message: 'If an account exists, a recovery link has been sent.' });
        }
        setLoading(false);
    };

    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-surface-50 p-4">
            <div className="w-full max-w-md bg-surface-0 border border-border-200 rounded-2xl p-8 animate-slide-up">
                <div className="text-center mb-6">
                    <div className="w-11 h-11 rounded-xl bg-brand-600 text-white flex items-center justify-center mx-auto mb-4">
                        <Building2 size={20} />
                    </div>
                    <h2 className="text-2xl font-bold text-text-900 tracking-tight">Reset Password</h2>
                    <p className="text-sm text-text-500 mt-1">Enter your email address to receive a recovery link.</p>
                </div>

                <form onSubmit={handleReset} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-700 mb-1.5">Email Address</label>
                        <div className="flex items-center border border-border-200 hover:border-border-300 rounded-lg bg-surface-0 focus-within:border-brand-500 overflow-hidden px-3.5 py-2.5 transition-all">
                            <Mail size={16} className="text-text-500 mr-2.5 shrink-0" />
                            <input
                                type="email"
                                placeholder="you@school.edu"
                                maxLength={254}
                                className="bg-transparent outline-none w-full text-sm text-text-900 placeholder:text-text-500"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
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
                        {loading ? 'Sending...' : 'Send Recovery Link'}
                    </button>
                </form>

                <div className="mt-6 pt-5 border-t border-border-200 text-center">
                    <Link to="/login" className="inline-flex items-center text-xs text-brand-500 hover:text-brand-600 font-semibold">
                        <ArrowLeft size={14} className="mr-1.5" />
                        Back to Sign In
                    </Link>
                </div>
            </div>
        </div>
    );
}