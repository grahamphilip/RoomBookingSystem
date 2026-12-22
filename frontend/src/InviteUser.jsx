import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, X } from 'lucide-react';
import ErrorPopup from './PopUps/ErrorPopUp';
import { validateEmail } from './lib/validation';

export default function InviteUser({ isOpen, onClose, onInviteUser }) {
    const [manualEmail, setManualEmail] = useState('');
    const [csvEmails, setCsvEmails] = useState([]);
    const [fileName, setFileName] = useState('');
    const [isInviting, setIsInviting] = useState(false);
    
    // Error Popup State
    const [isErrorOpen, setIsErrorOpen] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    
    const fileInputRef = useRef(null);

    // If the modal is not open, don't render anything
    if (!isOpen) return null;

    const showError = (message) => {
        setErrorMessage(message);
        setIsErrorOpen(true);
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        // Security: Check file size (max 2MB)
        if (file.size > 2 * 1024 * 1024) {
            showError("Security Alert: File size exceeds the 2MB limit.");
            handleRemoveFile();
            return;
        }

        // Security: Check MIME type and extension
        const isValidMimeType = file.type === 'text/csv' || file.type === 'application/vnd.ms-excel';
        const isValidExtension = file.name.toLowerCase().endsWith('.csv');

        if (!isValidMimeType && !isValidExtension) {
            showError("Security Alert: Only valid .csv files are permitted.");
            handleRemoveFile(); 
            return;
        }

        setFileName(file.name);

        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target.result;
            // Parse CSV text and enforce strict email validation
            const extracted = text
                .split(/[\s,]+/)
                .map(e => e.trim())
                .filter(email => validateEmail(email).isValid)
                .map(email => validateEmail(email).value);
            
            if (extracted.length === 0) {
                showError("No valid email addresses were found in the uploaded file.");
                handleRemoveFile();
                return;
            }

            setCsvEmails(extracted);
        };
        reader.readAsText(file);
    };

    const handleRemoveFile = () => {
        setCsvEmails([]);
        setFileName('');
        if (fileInputRef.current) {
            fileInputRef.current.value = ''; 
        }
    };

    const handleSubmit = async () => {
        const allEmails = [...csvEmails];
        
        // Process manually typed emails with strict validation
        if (manualEmail.trim()) {
            const manualExtracted = manualEmail
                .split(/[\s,]+/)
                .map(e => e.trim())
                .filter(email => email !== ''); // Clear out blank spaces

            for (const rawEmail of manualExtracted) {
                const check = validateEmail(rawEmail);
                if (!check.isValid) {
                    showError(check.error);
                    return; // Stop the entire submission if malicious/invalid code is detected
                }
                allEmails.push(check.value);
            }
        }

        const uniqueEmails = [...new Set(allEmails)];

        if (uniqueEmails.length === 0) {
            showError("Please enter a valid email address or upload a CSV containing emails.");
            return;
        }

        setIsInviting(true);

        const successes = [];
        const failures = [];

        for (const email of uniqueEmails) {
            try {
                const res = await onInviteUser(email);
                if (res && res.success) {
                    successes.push(email);
                } else {
                    const errMsg = res?.error || `Failed to send invitation to ${email}.`;
                    failures.push({ email, error: errMsg });
                }
            } catch (err) {
                failures.push({ email, error: err.message || `Failed to send invitation to ${email}.` });
            }
        }

        setIsInviting(false);

        if (failures.length > 0) {
            const failureMessages = failures.map(f => f.error).join('\n\n');
            showError(failureMessages);

            if (successes.length > 0) {
                setManualEmail('');
                handleRemoveFile();
            }
            return;
        }

        setManualEmail('');
        handleRemoveFile();
        onClose(true);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-text-900/50 p-4">
            <div className="w-full max-w-lg bg-surface-0 border border-border-200 rounded-2xl overflow-hidden transform transition-all">
                
                <div className="p-6 border-b border-brand-700 bg-brand-600 text-white">
                    <h3 className="text-xl font-bold text-white">Invite to Workspace</h3>
                    <p className="text-sm text-brand-200 mt-1">
                        Type an email address or upload a CSV file for mass invitations.
                    </p>
                </div>

                <div className="p-6 space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-text-700 mb-2">
                            Email Address
                        </label>
                        <input
                            type="email"
                            className="w-full px-4 py-3 bg-surface-50 border border-border-200 rounded-xl text-sm text-text-900 placeholder:text-text-500 focus:bg-surface-0 focus:border-brand-500 outline-none transition-all"
                            placeholder="e.g. philip@example.com"
                            maxLength={254}
                            value={manualEmail}
                            onChange={(e) => setManualEmail(e.target.value)}
                        />
                    </div>

                    <div className="relative flex items-center py-2">
                        <div className="flex-grow border-t border-border-200"></div>
                        <span className="flex-shrink-0 mx-4 text-text-500 text-xs font-bold uppercase tracking-wider">OR</span>
                        <div className="flex-grow border-t border-border-200"></div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-text-700 mb-2">
                            Upload CSV File
                        </label>
                        
                        <input 
                            type="file" 
                            accept=".csv" 
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            className="hidden" 
                            id="csv-upload"
                        />

                        {fileName ? (
                            <div className="flex items-center justify-between p-4 bg-brand-50 border border-brand-200 rounded-xl">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <FileText className="text-brand-600 flex-shrink-0" size={24} />
                                    <div className="flex flex-col truncate">
                                        <span className="text-sm font-bold text-brand-700 truncate">{fileName}</span>
                                        <span className="text-xs text-brand-500 font-medium">{csvEmails.length} valid emails found</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={handleRemoveFile}
                                    className="p-2 text-brand-500 hover:text-danger-text hover:bg-danger-bg rounded-lg transition-colors flex-shrink-0"
                                    title="Remove file"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        ) : (
                            <label 
                                htmlFor="csv-upload"
                                className="flex flex-col items-center justify-center w-full h-32 px-4 transition bg-surface-0 border-2 border-border-300 border-dashed rounded-xl appearance-none cursor-pointer hover:border-brand-500 hover:bg-brand-50 focus:outline-none"
                            >
                                <span className="flex items-center space-x-2">
                                    <UploadCloud className="text-text-500" size={24} />
                                    <span className="font-medium text-text-700">
                                        Click to browse files
                                    </span>
                                </span>
                                <span className="mt-1 text-xs text-text-500">CSV files only</span>
                            </label>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3 p-6 bg-surface-50 border-t border-border-200">
                    <button
                        onClick={() => {
                            setManualEmail('');
                            handleRemoveFile();
                            onClose();
                        }}
                        disabled={isInviting}
                        className="px-5 py-2.5 text-sm font-semibold text-text-700 hover:bg-surface-100 rounded-xl transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={isInviting || (!manualEmail && csvEmails.length === 0)}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                        {isInviting ? 'Sending Invites...' : 'Send Invites'}
                    </button>
                </div>
                
                <ErrorPopup 
                    isOpen={isErrorOpen} 
                    message={errorMessage} 
                    onClose={() => setIsErrorOpen(false)} 
                />
            </div>
        </div>
    );
}