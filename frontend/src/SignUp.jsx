import React, { useState, useEffect } from 'react';
import { Mail, Lock, UserPlus, ArrowLeft, School, User, ShieldCheck } from 'lucide-react';
import FetchData from './DAL/FetchData';
import PopUp from './PopUps/popUpSignUp';
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'

const INPUT_CONTAINER = "relative w-full";
const ICON_STYLE = "absolute left-3.5 top-1/2 -translate-y-1/2 text-text-500";
const INPUT_STYLE = `
  w-full pl-10 pr-4 py-2.5 bg-surface-0 border border-border-200 hover:border-border-300
  rounded-lg focus:border-brand-500
  outline-none transition-all text-sm placeholder:text-text-500
  text-text-900 caret-brand-600
`;

function SignUp() {
    const [loading, setLoading] = useState(true);
    const [Departments, setDepartments] = useState([]);
    const [Deptloading, setDeptLoading] = useState(false);
    const [selectedDepartment, setSelectedDepartment] = useState('');

    const [firstname, setFirstname] = useState('');
    const [surname, setSurname] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const [popupConfig, setPopupConfig] = useState({
        isOpen: false,
        type: 'success',
        title: '',
        message: ''
    });
    
    const navigate = useNavigate();
    const isStrong = password.length >= 6 && /[A-Z]/.test(password) && /[^A-Za-z0-9]/.test(password);

    useEffect(() => {
        const setupUser = async (session) => {
            setEmail(session?.user?.email);
            
            // Extract the secure org ID set during the invite to load departments
            const orgId = session?.user?.app_metadata?.organisation_id;
            console.log("Extracted Org ID from Token: ", orgId); // Check your console to verify this!
            
            if (orgId) {
                await getALlDepartments(orgId);
            }
            
            setLoading(false);
        };

        const initPage = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            
            if (session) {
                await setupUser(session);
                return;
            }

            const urlParams = new URLSearchParams(window.location.search);
            const tokenHash = urlParams.get('token_hash') || urlParams.get('token');
            
            if (tokenHash) {
                // VERIFY OTP IMMEDIATELY ON PAGE LOAD
                const { data: verifyData, error } = await supabase.auth.verifyOtp({
                    token_hash: tokenHash,
                    type: 'invite',
                });
                
                if (error) {
                    console.error("Invite token error: ", error);
                    setPopupConfig({ isOpen: true, type: 'error', title: 'Invalid Link', message: 'This invite link has expired or is invalid.' });
                    return;
                }
                
                if (verifyData?.session) {
                    await setupUser(verifyData.session);
                }
                return; 
            }

            navigate('/LoginPage');
        };

        initPage();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
                if (session) {
                    await setupUser(session);
                }
            }
        });

        return () => subscription.unsubscribe();
    }, [navigate]);

    const getALlDepartments = async (organisationID) => {
        try {
            setDeptLoading(true);
            const data = await FetchData.GetDepartments(organisationID);
            setDepartments(data);
            setDeptLoading(false);
        } catch (error) {
            console.error('Failed to load departments for Org ID: ', organisationID, error);
            setDeptLoading(false);
        }
    }

    const handleSignUp = async (e) => {
        if (e) e.preventDefault();
        setIsSubmitting(true);

        if (password !== passwordConfirm) {
            setPopupConfig({ isOpen: true, type: 'error', title: 'Mismatch', message: 'Passwords must match.' });
            setIsSubmitting(false);
            return;
        }
        if (!isStrong) {
            setPopupConfig({ isOpen: true, type: 'error', title: 'Weak Password', message: 'Requirements not met.' });
            setIsSubmitting(false);
            return;
        }

        try {
            // Token is already verified on page load, so we just set the password!
            const { error: authError } = await supabase.auth.updateUser({
                password: password,
                data: {
                    Firstname: firstname,
                    Surname: surname,
                }
            });
            if (authError) throw authError;

            // Resolve the Department ID
            const deptID = await FetchData.GetDepartmentID(selectedDepartment);

            // Securely create the user profile via our Postgres RPC
            const { error: rpcError } = await supabase.rpc('complete_signup', {
                p_firstname: firstname,
                p_surname: surname,
                p_department_id: deptID
            });
            
            if (rpcError) throw rpcError;

            setPopupConfig({
                isOpen: true,
                type: 'success',
                title: 'Account Created!',
                message: "Welcome to the system!"
            });

        } catch (error) {
            console.error("Signup error: ", error);
            setPopupConfig({
                isOpen: true,
                type: 'error',
                title: 'Registration Failed',
                message: error.message
            });
        } finally {
            setIsSubmitting(false);
        }
    }
    
    return (
        <div className="min-h-screen flex items-center justify-center bg-surface-50 p-4 sm:p-6">
            <div className="w-full max-w-2xl bg-surface-0 p-8 sm:p-10 rounded-2xl border border-border-200 animate-slide-up">

                <div className="text-center mb-8">
                    <div className="inline-flex p-3 bg-brand-600 rounded-xl text-white mb-4">
                        <UserPlus size={26} />
                    </div>
                    <h2 className="text-2xl font-bold text-text-900 tracking-tight">Complete Your Account</h2>
                    <p className="text-sm text-text-500 mt-1">Enter your details to join the room booking workspace.</p>
                </div>

                <form onSubmit={handleSignUp} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-brand-500 border-b border-border-200 pb-1.5">Personal Details</h3>
                            <div>
                                <label className="block text-xs font-semibold text-text-700 mb-1.5">First Name</label>
                                <div className={INPUT_CONTAINER}>
                                    <User size={16} className={ICON_STYLE} />
                                    <input type="text" placeholder="Jane" required className={INPUT_STYLE} onChange={(e) => setFirstname(e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-text-700 mb-1.5">Surname</label>
                                <div className={INPUT_CONTAINER}>
                                    <User size={16} className={ICON_STYLE} />
                                    <input type="text" placeholder="Doe" required className={INPUT_STYLE} onChange={(e) => setSurname(e.target.value)} />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-brand-500 border-b border-border-200 pb-1.5">Department & Security</h3>
                            
                            <div>
                                <label className="block text-xs font-semibold text-text-700 mb-1.5">Department</label>
                                <div className={INPUT_CONTAINER}>
                                    <School size={16} className={ICON_STYLE} />
                                    <select
                                        value={selectedDepartment}
                                        onChange={(e) => setSelectedDepartment(e.target.value)}
                                        className={INPUT_STYLE}
                                        disabled={Deptloading || loading}
                                        required
                                    >
                                        <option value="" disabled>{Deptloading ? "Loading..." : "Select department"}</option>
                                        {Departments.map((dept) => (
                                            <option key={dept.DepartmentID} value={dept.Name}>{dept.Name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-text-700 mb-1.5">Password</label>
                                    <div className={INPUT_CONTAINER}>
                                        <Lock size={16} className={ICON_STYLE} />
                                        <input type="password" placeholder="••••••••" required className={INPUT_STYLE} onChange={(e) => setPassword(e.target.value)} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-text-700 mb-1.5">Confirm</label>
                                    <div className={INPUT_CONTAINER}>
                                        <Lock size={16} className={ICON_STYLE} />
                                        <input type="password" placeholder="••••••••" required className={INPUT_STYLE} onChange={(e) => setPasswordConfirm(e.target.value)} />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <div className="h-1.5 w-full bg-surface-100 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all duration-300 rounded-full ${
                                            isStrong ? 'w-full bg-success-text' : password.length > 0 ? 'w-1/3 bg-danger-text' : 'w-0'
                                        }`}
                                    />
                                </div>
                                <p className={`text-[11px] mt-1 font-medium ${isStrong ? 'text-success-text' : 'text-text-500'}`}>
                                    {isStrong
                                        ? "✓ Password meets requirements"
                                        : "Requires 6+ characters, 1 capital letter, and 1 special character"}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className={`
                                w-full flex items-center justify-center gap-2 py-2.5 px-6 rounded-lg
                                text-sm font-semibold text-white transition-all duration-150 
                                ${isSubmitting
                                    ? 'bg-border-300 cursor-not-allowed'
                                    : 'bg-brand-600 hover:bg-brand-700'
                                }
                           `}
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Processing...
                                </>
                            ) : (
                               "Create Account"
                            )}
                        </button>
                    </div>
                </form>
            </div>

            <PopUp
                isOpen={popupConfig.isOpen}
                type={popupConfig.type}
                title={popupConfig.title}
                message={popupConfig.message}
                onClose={() => {
                    setPopupConfig({ ...popupConfig, isOpen: false });
                    if (popupConfig.type === 'success') navigate('/MainScreen');
                }}
            />
        </div>
    );
}

export default SignUp;