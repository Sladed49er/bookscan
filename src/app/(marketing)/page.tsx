import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  BarChart3,
  Shield,
  TrendingUp,
  Users,
  Upload,
  Zap,
  PieChart,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    icon: TrendingUp,
    title: "Cross-Sell Detection",
    description:
      "AI identifies clients missing umbrella, flood, cyber, and other coverages based on their profile and existing portfolio.",
  },
  {
    icon: Shield,
    title: "Coverage Gap Analysis",
    description:
      "Spot insufficient limits, missing endorsements, and coverage holes before they become E&O claims.",
  },
  {
    icon: AlertTriangle,
    title: "Retention Risk Scoring",
    description:
      "Predict which clients are at risk of leaving based on engagement, policy count, tenure, and premium factors.",
  },
  {
    icon: PieChart,
    title: "Carrier Concentration",
    description:
      "Visualize your carrier mix and identify concentration risk. Know exactly where your book is vulnerable.",
  },
  {
    icon: Users,
    title: "Revenue-per-Client Ranking",
    description:
      "Rank your clients by profitability. Focus retention efforts on your highest-value relationships.",
  },
  {
    icon: BarChart3,
    title: "Executive Summary Reports",
    description:
      "AI-generated narrative reports with prioritized action items. Share with leadership or use for planning.",
  },
];

const integrationSteps = [
  {
    step: "1",
    title: "Upload or Connect",
    description: "Drag and drop a CSV export from any source system, or connect via REST API for continuous sync.",
  },
  {
    step: "2",
    title: "Smart Column Mapping",
    description: "Our AI auto-detects your column headers. Confirm the mapping and import in seconds.",
  },
  {
    step: "3",
    title: "AI Analysis",
    description: "Our AI engine analyzes every client and policy to find opportunities, gaps, and risks.",
  },
  {
    step: "4",
    title: "Actionable Intelligence",
    description: "Get prioritized recommendations, executive summaries, and exportable reports.",
  },
];

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="mx-auto max-w-7xl px-6 py-24 md:py-32 relative">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full border bg-background px-4 py-1.5 text-sm text-muted-foreground mb-8">
              <Zap className="h-3.5 w-3.5 text-primary" />
              AI-Powered Insurance Intelligence
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight mb-6">
              See Your Entire Book of Business in a{" "}
              <span className="text-primary">New Light</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              Upload your book of business and let AI uncover cross-sell opportunities, coverage
              gaps, retention risks, and revenue insights you never knew existed.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/sign-up">
                <Button size="lg" className="w-full sm:w-auto gap-2">
                  Start Free Analysis
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  View Pricing
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-muted/30">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Everything You Need to Grow Your Book
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Powered by AI, BookScan transforms your raw data into prioritized, actionable
              intelligence.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="bg-background border hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="mb-4 inline-flex items-center justify-center rounded-lg bg-primary/10 p-2.5">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              From Data to Intelligence in Minutes
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              No complex setup. No IT team required. Just upload and analyze.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {integrationSteps.map((step) => (
              <div key={step.step} className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-lg">
                  {step.step}
                </div>
                <h3 className="font-semibold mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Integration Section */}
      <section className="py-24 bg-muted/30">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-12 lg:grid-cols-2 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-6">
                Works With Any Source System
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                BookScan integrates with your existing workflow. Export a CSV from your current
                management system, or connect via our REST API for continuous, real-time
                analysis.
              </p>
              <div className="space-y-4">
                {[
                  "Drag-and-drop CSV upload with smart column detection",
                  "REST API for continuous data sync from any system",
                  "Automatic re-analysis on every data push",
                  "API keys for secure, authenticated integration",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span className="text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-background border rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
                <Upload className="h-4 w-4" />
                Two ways to get your data in
              </div>
              <div className="space-y-4">
                <div className="rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 p-8 text-center">
                  <Upload className="h-8 w-8 text-primary mx-auto mb-2" />
                  <p className="font-medium text-sm">Drop your CSV here</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Exported from any management system
                  </p>
                </div>
                <div className="text-center text-xs text-muted-foreground">or</div>
                <div className="rounded-lg bg-muted p-4 font-mono text-xs">
                  <div className="text-muted-foreground mb-1">
                    POST /api/v1/sync
                  </div>
                  <div className="text-foreground">
                    {`{ "clients": [{ "name": "...", "policies": [...] }] }`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Ready to Unlock Your Book&apos;s Potential?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Start with a free analysis. See what AI reveals about your book of business.
          </p>
          <Link href="/sign-up">
            <Button size="lg" className="gap-2">
              Start Free Analysis
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
