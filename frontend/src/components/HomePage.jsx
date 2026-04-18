import { useState, useRef } from "react";
import { FileText, ArrowRight, Zap, Shield, Mail } from "lucide-react";
import UploadForm from "@/components/UploadForm";
import AnalysisResults from "@/components/AnalysisResults";

const HERO_BG = "https://static.prod-images.emergentagent.com/jobs/5470276f-e501-4156-b62e-465c6480b15a/images/d89a15ac56a0c57e169dfd875ccd6154c541aea9b0da5218129b052b4037eaac.png";

export default function HomePage() {
  const [status, setStatus] = useState("idle"); // idle | analyzing | done | error
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const resultsRef = useRef(null);

  const handleAnalysisStart = () => {
    setStatus("analyzing");
    setResults(null);
    setErrorMsg("");
  };

  const handleAnalysisComplete = (data) => {
    setResults(data);
    setStatus("done");
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 200);
  };

  const handleAnalysisError = (msg) => {
    setErrorMsg(msg);
    setStatus("error");
  };

  const handleReset = () => {
    setStatus("idle");
    setResults(null);
    setErrorMsg("");
  };

  return (
    <div data-testid="home-page" className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#09090B] text-white">
        <div className="absolute inset-0 opacity-30">
          <img src={HERO_BG} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6 sm:px-12 lg:px-24 py-24 sm:py-32">
          <div className="max-w-3xl">
            <p className="text-sm uppercase tracking-[0.2em] text-[#A1A1AA] mb-6 font-body">
              AI-Powered Resume Analysis
            </p>
            <h1
              data-testid="hero-title"
              className="text-5xl sm:text-6xl tracking-tighter font-black font-heading leading-[1.05] mb-6"
            >
              Your resume,
              <br />
              <span className="text-[#0047FF]">scored & refined</span>
            </h1>
            <p className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed max-w-xl font-body mb-10">
              Upload your resume, select a target role, and get instant AI-powered
              feedback with an ATS compatibility score. Receive a detailed report
              straight to your inbox.
            </p>
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center border border-[#27272A]">
                  <Zap className="w-4 h-4 text-[#0047FF]" />
                </div>
                <span className="text-sm text-[#A1A1AA] font-body">Instant AI Analysis</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center border border-[#27272A]">
                  <Shield className="w-4 h-4 text-[#0047FF]" />
                </div>
                <span className="text-sm text-[#A1A1AA] font-body">ATS Compatibility</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 flex items-center justify-center border border-[#27272A]">
                  <Mail className="w-4 h-4 text-[#0047FF]" />
                </div>
                <span className="text-sm text-[#A1A1AA] font-body">Email Report</span>
              </div>
            </div>
          </div>
        </div>
        {/* Divider */}
        <div className="h-1 bg-[#0047FF]" />
      </section>

      {/* Upload Section */}
      <section className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-24 py-16 sm:py-24">
        <div className="max-w-2xl mx-auto">
          <div className="mb-10 text-center">
            <h2 data-testid="upload-section-title" className="text-3xl sm:text-4xl tracking-tight font-bold font-heading text-[#09090B] mb-3">
              Analyze Your Resume
            </h2>
            <p className="text-base text-[#71717A] font-body">
              Upload a PDF, choose your target role, and let AI do the rest.
            </p>
          </div>

          <UploadForm
            status={status}
            onStart={handleAnalysisStart}
            onComplete={handleAnalysisComplete}
            onError={handleAnalysisError}
            onReset={handleReset}
            errorMsg={errorMsg}
          />
        </div>
      </section>

      {/* Results Section */}
      {status === "done" && results && (
        <section ref={resultsRef} className="bg-[#FAFAFA] border-t-2 border-[#E4E4E7]">
          <div className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-24 py-16 sm:py-24">
            <AnalysisResults results={results} onReset={handleReset} />
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="bg-[#09090B] py-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-24 text-center">
          <p className="text-sm text-[#71717A] font-body">
            IntervifyAI &mdash; AI-Powered Resume Analysis
          </p>
        </div>
      </footer>
    </div>
  );
}
