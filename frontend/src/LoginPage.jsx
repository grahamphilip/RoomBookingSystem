import React, { useState } from 'react';
import { Mail, Lock, LogIn, Building2, Calendar, Repeat, BarChart3 } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from './supabaseClient';
import ErrorPopUp from './PopUps/ErrorPopUp.jsx';
import { validateEmail } from './lib/validation';

const INPUT_CONTAINER = "relative w-full";
const ICON_STYLE = "absolute left-3.5 top-1/2 -translate-y-1/2 text-text-500";
const INPUT_STYLE = `
  w-full pl-10 pr-4 py-2.5 bg-surface-0 border border-border-200 hover:border-border-300
  rounded-lg focus:border-brand-500
  outline-none transition-all text-sm placeholder:text-text-500
  text-text-900 caret-brand-600
`;

const HIGHLIGHTS = [
    { icon: Calendar, title: 'Live Availability', desc: 'See open rooms in real time across day and week views.' },
    { icon: Repeat, title: 'Recurring Series', desc: 'Schedule daily, weekly, or monthly reservations in one step.' },
    { icon: BarChart3, title: 'Space Insights', desc: 'Track room utilization and peak demand effortlessly.' },
];

function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const [popupConfig, setPopupConfig] = useState({
        isOpen: false,
        type: 'error',
        title: '',
        message: ''
    });

    const handleLogin = async (e) => {
        e.preventDefault();

        const emailCheck = validateEmail(email);
        if (!emailCheck.isValid) {
            setPopupConfig({
                isOpen: true,
                type: 'error',
                title: 'Invalid Email',
                message: emailCheck.error
            });
            return;
        }

        if (!password || typeof password !== 'string') {
            setPopupConfig({
                isOpen: true,
                type: 'error',
                title: 'Password Required',
                message: 'Please enter your password.'
            });
            return;
        }

        if (password.length > 128) {
            setPopupConfig({
                isOpen: true,
                type: 'error',
                title: 'Invalid Password',
                message: 'Password cannot exceed 128 characters.'
            });
            return;
        }

        setIsLoading(true);

        try {
            const { data, error: networkError } = await supabase.functions.invoke('login', {
                body: { email: emailCheck.value, password }
            });

            if (networkError) throw networkError;

            if (data && data.error) {
                setPopupConfig({
                    isOpen: true,
                    type: 'error',
                    title: 'Login Issue',
                    message: data.error
                });
                setIsLoading(false);
                return;
            }

            if (data && data.session) {
                await supabase.auth.setSession(data.session);
                navigate('/');
            }
        } catch (err) {
            console.error("Login Error: ", err);
            setPopupConfig({
                isOpen: true,
                type: 'error',
                title: 'System Error',
                message: err.message || "An unexpected error occurred."
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-surface-50 p-4 sm:p-6">
            <div className="w-full max-w-4xl bg-surface-0 rounded-2xl overflow-hidden border border-border-200 flex flex-col md:flex-row animate-slide-up">
                {/* LEFT SIDE: Editorial Brand Panel */}
                <div className="hidden md:flex md:w-[46%] bg-brand-600 p-10 flex-col justify-between text-white">

                    <div className="relative z-10">
                        <h1 className="text-3xl font-bold tracking-tight text-white leading-snug mb-3">
                            Space scheduling, simplified.
                        </h1>
                        <p className="text-sm text-brand-200 leading-relaxed">
                            Book classrooms, meeting spaces, and shared facilities with real-time clarity.
                        </p>
                    </div>

                    <div className="relative z-10 space-y-4 mt-8">
                        {HIGHLIGHTS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div key={item.title} className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                                        <Icon size={15} className="text-white" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-white">{item.title}</p>
                                        <p className="text-xs text-brand-200/90 leading-relaxed">{item.desc}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* RIGHT SIDE: Login Form */}
                <div className="w-full md:w-[54%] p-8 sm:p-10 md:p-12 flex flex-col justify-center">
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-text-900 tracking-tight">Sign in to your account</h2>
                        <p className="text-sm text-text-500 mt-1">
                            Enter your institutional credentials to continue.
                        </p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-5">
                        <div>
                            <label className="block text-xs font-semibold text-text-700 mb-1.5">Email Address</label>
                            <div className={INPUT_CONTAINER}>
                                <Mail size={16} className={ICON_STYLE} />
                                <input
                                    type="email"
                                    placeholder="you@school.edu"
                                    maxLength={254}
                                    className={INPUT_STYLE}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between items-center mb-1.5">
                                <label className="text-xs font-semibold text-text-700">Password</label>
                                <Link
                                    to="/forgot-password"
                                    className="text-xs text-brand-500 hover:text-brand-600 font-semibold transition-colors"
                                >
                                    Forgot password?
                                </Link>
                            </div>
                            <div className={INPUT_CONTAINER}>
                                <Lock size={16} className={ICON_STYLE} />
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    maxLength={128}
                                    className={INPUT_STYLE}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold text-white transition-all ${
                                isLoading
                                    ? 'bg-border-300 cursor-not-allowed'
                                    : 'bg-brand-600 hover:bg-brand-700'
                            }`}
                        >
                            {isLoading ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>
                                    <span>Sign In</span>
                                    <LogIn size={16} />
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </div>

            <ErrorPopUp
                isOpen={popupConfig.isOpen}
                title={popupConfig.title || 'Login Issue'}
                message={popupConfig.message}
                onClose={() => setPopupConfig({ ...popupConfig, isOpen: false })}
            />
        </div>
    );
}

export default LoginPage;
