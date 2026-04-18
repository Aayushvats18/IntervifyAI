import { useState, useRef, useCallback } from "react";
import axios from "axios";
import { Upload, FileText, X, Loader2, ArrowRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ROLES = [
  { value: "backend_developer", label: "Backend Developer" },
  { value: "frontend_developer", label: "Frontend Developer" },
  { value: "hr", label: "HR / Human Resources" },
  { value: "other", label: "Other" },
];

const LOADING_MESSAGES = [
  "Extracting resume content...",
  "Analyzing your experience and skills...",
  "Scoring your resume for the selected role...",
  "Checking ATS compatibility...",
  "Generating improvement suggestions...",
  "Preparing your detailed report...",
];

export default function UploadForm({ status, onStart, onComplete, onError, onReset, errorMsg }) {
  const [file, setFile] = useState(null);
  const [role, setRole] = useState("");
  const [customRole, setCustomRole] = useState("");
  const [email, setEmail] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);
  const fileInputRef = useRef(null);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && droppedFile.type === "application/pdf") {
      setFile(droppedFile);
    }
  }, []);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) setFile(selectedFile);
  };

  const handleSubmit = async () => {
    if (!file) return;

    onStart();

    // Start progress simulation
    let currentProgress = 0;
    let msgIndex = 0;
    const interval = setInterval(() => {
      currentProgress = Math.min(currentProgress + Math.random() * 8 + 2, 90);
      setProgress(currentProgress);
      const newMsgIndex = Math.min(Math.floor(currentProgress / 16), LOADING_MESSAGES.length - 1);
      if (newMsgIndex !== msgIndex) {
        msgIndex = newMsgIndex;
        setLoadingMsg(LOADING_MESSAGES[msgIndex]);
      }
    }, 800);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("role", role === "other" ? customRole : (ROLES.find(r => r.value === role)?.label || ""));
    formData.append("email", email);

    try {
      const res = await axios.post(`${API}/analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      clearInterval(interval);
      setProgress(100);
      setLoadingMsg("Analysis complete!");
      setTimeout(() => onComplete(res.data), 500);
    } catch (err) {
      clearInterval(interval);
      setProgress(0);
      const msg = err.response?.data?.detail || "Something went wrong. Please try again.";
      onError(msg);
    }
  };

  // Loading State
  if (status === "analyzing") {
    return (
      <div data-testid="analyzing-state" className="fade-in-up">
        <div className="bg-white border-2 border-[#E4E4E7] p-12 rounded-xl text-center">
          <div className="relative w-20 h-20 mx-auto mb-8">
            <div className="absolute inset-0 border-2 border-[#0047FF] rounded-full animate-pulse-ring" />
            <div className="w-20 h-20 flex items-center justify-center border-2 border-[#09090B] bg-white">
              <Loader2 className="w-8 h-8 text-[#0047FF] animate-spin" />
            </div>
          </div>
          <p className="font-mono text-lg font-semibold text-[#09090B] mb-2">
            {Math.round(progress)}%
          </p>
          <p className="text-sm text-[#71717A] font-body mb-6">{loadingMsg}</p>
          <div className="max-w-md mx-auto">
            <Progress value={progress} className="h-2 bg-[#F4F4F5]" />
          </div>
        </div>
      </div>
    );
  }

  // Error State
  if (status === "error") {
    return (
      <div data-testid="error-state" className="fade-in-up">
        <div className="bg-white border-2 border-red-200 p-10 rounded-xl text-center">
          <div className="w-14 h-14 mx-auto mb-6 flex items-center justify-center bg-red-50 rounded-full">
            <X className="w-6 h-6 text-red-500" />
          </div>
          <p className="text-lg font-semibold text-[#09090B] font-heading mb-2">Analysis Failed</p>
          <p className="text-sm text-[#71717A] font-body mb-6">{errorMsg}</p>
          <button
            data-testid="try-again-button"
            onClick={onReset}
            className="bg-[#09090B] text-white px-8 py-3 rounded-none font-medium font-body transition-all duration-300 hover:bg-[#27272A]"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Upload Form
  return (
    <div data-testid="upload-form" className="space-y-6 fade-in-up">
      {/* File Upload Zone */}
      <div
        data-testid="file-upload-zone"
        className={`border-2 border-dashed p-12 rounded-xl text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center gap-4 group ${
          dragActive
            ? "border-[#0047FF] bg-[#F8FAFC]"
            : file
            ? "border-[#10B981] bg-[#F0FDF4]"
            : "border-[#A1A1AA] hover:border-[#0047FF] hover:bg-[#F8FAFC]"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          className="hidden"
          onChange={handleFileSelect}
          data-testid="file-input"
        />
        {file ? (
          <>
            <div className="w-14 h-14 flex items-center justify-center bg-[#10B981]/10 rounded-lg">
              <FileText className="w-7 h-7 text-[#10B981]" />
            </div>
            <div>
              <p className="text-base font-semibold text-[#09090B] font-heading">{file.name}</p>
              <p className="text-sm text-[#71717A] font-body mt-1">
                {(file.size / 1024).toFixed(1)} KB &middot; Click to change
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="w-14 h-14 flex items-center justify-center bg-[#F4F4F5] rounded-lg group-hover:bg-[#0047FF]/10 transition-colors duration-300">
              <Upload className="w-7 h-7 text-[#71717A] group-hover:text-[#0047FF] transition-colors duration-300" />
            </div>
            <div>
              <p className="text-base font-semibold text-[#09090B] font-heading">
                Drop your resume here
              </p>
              <p className="text-sm text-[#71717A] font-body mt-1">
                or click to browse &middot; PDF only
              </p>
            </div>
          </>
        )}
      </div>

      {/* Role Select */}
      <div>
        <label className="block text-sm font-medium text-[#09090B] font-body mb-2">
          Target Role
        </label>
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger
            data-testid="role-select-trigger"
            className="border-2 border-[#E4E4E7] bg-white h-12 rounded-md focus:border-[#0047FF] focus:ring-1 focus:ring-[#0047FF] font-body"
          >
            <SelectValue placeholder="Select a role (optional)" />
          </SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => (
              <SelectItem key={r.value} value={r.value} data-testid={`role-option-${r.value}`}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Custom Role Input */}
      {role === "other" && (
        <div className="fade-in-up">
          <label className="block text-sm font-medium text-[#09090B] font-body mb-2">
            Specify Role
          </label>
          <input
            data-testid="custom-role-input"
            type="text"
            value={customRole}
            onChange={(e) => setCustomRole(e.target.value)}
            placeholder="e.g., Data Scientist, Product Manager"
            className="border-2 border-[#E4E4E7] bg-white px-4 py-3 rounded-md focus:border-[#0047FF] focus:ring-1 focus:ring-[#0047FF] outline-none transition-all w-full text-base font-body"
          />
        </div>
      )}

      {/* Email Input */}
      <div>
        <label className="block text-sm font-medium text-[#09090B] font-body mb-2">
          Email Address
        </label>
        <input
          data-testid="email-input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="your@email.com (optional - for detailed report)"
          className="border-2 border-[#E4E4E7] bg-white px-4 py-3 rounded-md focus:border-[#0047FF] focus:ring-1 focus:ring-[#0047FF] outline-none transition-all w-full text-base font-body"
        />
      </div>

      {/* Submit Button */}
      <button
        data-testid="analyze-button"
        onClick={handleSubmit}
        disabled={!file}
        className={`w-full flex items-center justify-center gap-3 px-8 py-4 rounded-none font-medium font-body text-base transition-all duration-300 ${
          file
            ? "bg-[#0047FF] text-white hover:bg-[#003BE6] transform hover:-translate-y-1 shadow-[4px_4px_0px_#09090B]"
            : "bg-[#E4E4E7] text-[#A1A1AA] cursor-not-allowed"
        }`}
      >
        Analyze Resume
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
}
