import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2 } from "lucide-react";

const plans = [
  {
    name: "Starter",
    price: "Free",
    period: "",
    description: "Perfect for trying BookScan with a single upload.",
    features: [
      "1 CSV upload",
      "Up to 500 clients",
      "Full AI analysis",
      "Cross-sell detection",
      "Coverage gap analysis",
      "Executive summary report",
      "CSV export",
    ],
    cta: "Start Free",
    href: "/sign-up",
    highlighted: false,
  },
  {
    name: "Professional",
    price: "$149",
    period: "/month",
    description: "For growing agencies that need ongoing intelligence.",
    features: [
      "Unlimited CSV uploads",
      "Up to 5,000 clients",
      "API integration (continuous sync)",
      "Unlimited analyses",
      "Retention risk scoring",
      "Carrier concentration alerts",
      "PDF & CSV export",
      "Priority support",
    ],
    cta: "Start 14-Day Trial",
    href: "/sign-up",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "$399",
    period: "/month",
    description: "For large agencies and agency groups.",
    features: [
      "Everything in Professional",
      "Unlimited clients",
      "Multiple API connections",
      "Scheduled auto-analysis",
      "Custom AI prompts",
      "White-label reports",
      "Dedicated account manager",
      "SSO & advanced security",
    ],
    cta: "Contact Sales",
    href: "/sign-up",
    highlighted: false,
  },
];

export default function PricingPage() {
  return (
    <div className="py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Simple, Transparent Pricing
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Start free. Upgrade when you&apos;re ready for continuous intelligence.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3 max-w-5xl mx-auto">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={`relative ${
                plan.highlighted
                  ? "border-primary shadow-lg scale-[1.02]"
                  : "border"
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
                </div>
              )}
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-lg">{plan.name}</CardTitle>
                <div className="mt-2">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">{plan.description}</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <ul className="space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link href={plan.href} className="block">
                  <Button
                    className="w-full"
                    variant={plan.highlighted ? "default" : "outline"}
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-16 text-center">
          <p className="text-sm text-muted-foreground">
            All plans include SSL encryption, data isolation, and SOC 2 compliant infrastructure.
          </p>
        </div>
      </div>
    </div>
  );
}
