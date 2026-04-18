import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ShieldCheck,
  ArrowUpRight,
  RotateCcw,
  Mail,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function ScoreRing({ score }) {
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (score / 100) * circumference;

  const getScoreColor = () => {
    if (score >= 80) return "#10B981";
    if (score >= 60) return "#F59E0B";
    return "#EF4444";
  };

  const getScoreLabel = () => {
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Fair";
    return "Needs Work";
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-40 h-40">
        <svg className="w-40 h-40 -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50" cy="50" r="45"
            fill="none"
            stroke="#F4F4F5"
            strokeWidth="6"
          />
          <circle
            cx="50" cy="50" r="45"
            fill="none"
            stroke={getScoreColor()}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="score-circle-animated"
            style={{ "--target-offset": offset }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            data-testid="resume-score-value"
            className="font-mono text-4xl font-bold text-[#09090B]"
          >
            {score}
          </span>
          <span className="text-sm text-[#71717A] font-body">/100</span>
        </div>
      </div>
      <Badge
        data-testid="score-label"
        className="mt-4 px-4 py-1 text-sm font-mono"
        style={{ backgroundColor: getScoreColor(), color: "#fff", border: "none" }}
      >
        {getScoreLabel()}
      </Badge>
    </div>
  );
}

function SectionCard({ icon: Icon, title, color, items, type = "list" }) {
  return (
    <div className="bg-white border-2 border-[#E4E4E7] p-6 rounded-xl hover:border-[#09090B] transition-colors duration-300">
      <div className="flex items-center gap-3 mb-4">
        <div
          className="w-9 h-9 flex items-center justify-center rounded-md"
          style={{ backgroundColor: `${color}14` }}
        >
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
        <h3 className="text-base font-bold font-heading text-[#09090B]">{title}</h3>
      </div>
      {type === "list" ? (
        <ul className="space-y-2.5">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <div className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0" style={{ backgroundColor: color }} />
              <span className="text-sm text-[#374151] font-body leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[#374151] font-body leading-relaxed">{items}</p>
      )}
    </div>
  );
}

export default function AnalysisResults({ results, onReset }) {
  const [showEmail, setShowEmail] = useState(false);

  useEffect(() => {
    if (results?.email_sent) {
      setTimeout(() => {
        setShowEmail(true);
        toast.success("Your detailed resume report has been sent to your email successfully.", {
          duration: 6000,
          icon: <Mail className="w-5 h-5 text-[#10B981]" />,
        });
      }, 800);
    }
  }, [results]);

  if (!results) return null;

  return (
    <div data-testid="analysis-results" className="fade-in-up">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 gap-4">
        <div>
          <h2 className="text-3xl sm:text-4xl tracking-tight font-bold font-heading text-[#09090B]">
            Analysis Report
          </h2>
          <p className="text-base text-[#71717A] font-body mt-1">
            Here is your detailed resume evaluation
          </p>
        </div>
        <button
          data-testid="analyze-another-button"
          onClick={onReset}
          className="flex items-center gap-2 bg-white text-[#09090B] border-2 border-[#09090B] hover:bg-[#F4F4F5] px-6 py-3 rounded-none font-medium font-body transition-all duration-300"
        >
          <RotateCcw className="w-4 h-4" />
          Analyze Another
        </button>
      </div>

      {/* Score + Email Notification */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
        {/* Score Card */}
        <div className="bg-white border-2 border-[#09090B] p-8 shadow-[8px_8px_0px_#09090B] flex flex-col items-center justify-center">
          <p className="text-sm uppercase tracking-[0.2em] text-[#71717A] font-body mb-4">
            Resume Score
          </p>
          <ScoreRing score={results.score} />
        </div>

        {/* Recommendation Card */}
        <div className="md:col-span-2 bg-white border-2 border-[#E4E4E7] p-8 rounded-xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 flex items-center justify-center rounded-md bg-[#0047FF]/10">
              <ArrowUpRight className="w-4 h-4 text-[#0047FF]" />
            </div>
            <h3 className="text-base font-bold font-heading text-[#09090B]">Final Recommendation</h3>
          </div>
          <p data-testid="recommendation-text" className="text-sm text-[#374151] font-body leading-relaxed">
            {results.recommendation}
          </p>
          {showEmail && results.email_sent && (
            <div data-testid="email-sent-banner" className="mt-6 flex items-center gap-3 bg-[#10B981]/10 p-4 rounded-lg">
              <Mail className="w-5 h-5 text-[#10B981] flex-shrink-0" />
              <p className="text-sm font-medium text-[#10B981] font-body">
                Detailed report sent to your email successfully.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Tabs */}
      <Tabs defaultValue="strengths" className="w-full">
        <TabsList
          data-testid="results-tabs"
          className="w-full justify-start bg-[#F4F4F5] h-12 rounded-none border-2 border-[#E4E4E7] p-1"
        >
          <TabsTrigger
            value="strengths"
            data-testid="tab-strengths"
            className="rounded-none data-[state=active]:bg-white data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#0047FF] font-body"
          >
            Strengths
          </TabsTrigger>
          <TabsTrigger
            value="missing"
            data-testid="tab-missing"
            className="rounded-none data-[state=active]:bg-white data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#FF3366] font-body"
          >
            Missing Skills
          </TabsTrigger>
          <TabsTrigger
            value="suggestions"
            data-testid="tab-suggestions"
            className="rounded-none data-[state=active]:bg-white data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#F59E0B] font-body"
          >
            Suggestions
          </TabsTrigger>
          <TabsTrigger
            value="ats"
            data-testid="tab-ats"
            className="rounded-none data-[state=active]:bg-white data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-[#10B981] font-body"
          >
            ATS Feedback
          </TabsTrigger>
        </TabsList>

        <TabsContent value="strengths" className="mt-6">
          <SectionCard
            icon={CheckCircle2}
            title="Resume Strengths"
            color="#10B981"
            items={results.strengths}
          />
        </TabsContent>

        <TabsContent value="missing" className="mt-6">
          <SectionCard
            icon={AlertTriangle}
            title="Missing Skills & Sections"
            color="#FF3366"
            items={results.missing_skills}
          />
        </TabsContent>

        <TabsContent value="suggestions" className="mt-6">
          <SectionCard
            icon={Lightbulb}
            title="Improvement Suggestions"
            color="#F59E0B"
            items={results.suggestions}
          />
        </TabsContent>

        <TabsContent value="ats" className="mt-6">
          <SectionCard
            icon={ShieldCheck}
            title="ATS Compatibility Feedback"
            color="#10B981"
            items={results.ats_feedback}
            type="text"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
